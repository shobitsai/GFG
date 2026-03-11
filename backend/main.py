"""
QueryDash AI - FastAPI Backend
Conversational AI-powered Business Intelligence Dashboard
"""

from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, Any
import pandas as pd
import io
import re
import traceback

from db import (
    get_schema, 
    get_schema_description, 
    execute_query, 
    create_table_from_dataframe,
    init_database,
    table_exists
)
from validator import validate_sql
from llm import generate_query_response, format_history_for_context

# Initialize FastAPI app
app = FastAPI(
    title="QueryDash AI",
    description="Conversational AI-powered Business Intelligence Dashboard API",
    version="1.0.0"
)

# Configure CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize database on startup
@app.on_event("startup")
async def startup_event():
    init_database()


def _to_float(value: Any) -> Optional[float]:
    """Best-effort numeric coercion for chart compatibility checks."""
    if isinstance(value, bool) or value is None:
        return None
    if isinstance(value, (int, float)):
        return float(value)
    if isinstance(value, str):
        raw = value.strip().replace(',', '')
        if not raw:
            return None
        try:
            return float(raw)
        except ValueError:
            return None
    return None


def _is_numeric_column(data: list[dict], column: str, sample_size: int = 20) -> bool:
    """Treat a column as numeric when most sampled values are numeric."""
    values = [row.get(column) for row in data[:sample_size] if row.get(column) is not None]
    if not values:
        return False
    numeric_count = sum(1 for v in values if _to_float(v) is not None)
    return (numeric_count / len(values)) >= 0.7


def _looks_temporal_column(column: str) -> bool:
    return bool(re.search(r"date|time|month|year|day|week|quarter", column.lower()))


def _resolve_axis_keys(data: list[dict], llm_x_key: Optional[str], llm_y_key: Optional[str]) -> tuple[Optional[str], Optional[str]]:
    """Resolve x/y keys against actual result columns to avoid invalid placeholders."""
    if not data:
        return llm_x_key, llm_y_key

    columns = list(data[0].keys())
    numeric_cols = [c for c in columns if _is_numeric_column(data, c)]
    non_numeric_cols = [c for c in columns if c not in numeric_cols]

    x_key = llm_x_key if llm_x_key in columns else None
    y_key = llm_y_key if llm_y_key in columns else None

    # Ignore placeholder-like values from model (e.g., "x_key", "y_key").
    if isinstance(llm_x_key, str) and llm_x_key.lower() in {"x_key", "x", "label", "category"}:
        x_key = None
    if isinstance(llm_y_key, str) and llm_y_key.lower() in {"y_key", "y", "value", "metric"} and llm_y_key not in columns:
        y_key = None

    if not x_key:
        x_key = non_numeric_cols[0] if non_numeric_cols else (columns[0] if columns else None)

    if not y_key:
        if numeric_cols:
            # Prefer a numeric column different from x when possible.
            y_key = next((c for c in numeric_cols if c != x_key), numeric_cols[0])
        elif len(columns) > 1:
            y_key = columns[1]
        else:
            y_key = columns[0] if columns else None

    return x_key, y_key


def _is_chart_compatible(chart_type: str, data: list[dict], x_key: Optional[str], y_key: Optional[str], query_text: str) -> bool:
    if not data:
        return False

    rows = len(data)
    columns = list(data[0].keys())
    numeric_cols = [c for c in columns if _is_numeric_column(data, c)]
    has_temporal_x = bool(x_key and _looks_temporal_column(x_key))
    temporal_query = bool(re.search(r"trend|over time|monthly|daily|weekly|yearly|timeline", query_text))

    if chart_type in {"table", "kpi_cards", "funnel", "radar", "heatmap", "bubble", "calendar", "treemap", "sankey", "dual_axis", "waterfall", "boxplot"}:
        return True
    if chart_type == "bar":
        return rows >= 2 and bool(y_key in numeric_cols)
    if chart_type == "line":
        return rows >= 3 and bool(y_key in numeric_cols) and (has_temporal_x or temporal_query)
    if chart_type == "area":
        return rows >= 3 and bool(y_key in numeric_cols) and (has_temporal_x or temporal_query)
    if chart_type == "pie":
        return 2 <= rows <= 12 and bool(y_key in numeric_cols)
    if chart_type == "scatter":
        return rows >= 3 and len(numeric_cols) >= 2
    return False


def _choose_chart_type(query: str, llm_chart_type: str, data: list[dict], x_key: Optional[str], y_key: Optional[str]) -> str:
    """Choose a chart type using user intent + result shape with safe fallbacks."""
    if not data:
        return "table"

    query_text = (query or "").lower()
    rows = len(data)
    columns = list(data[0].keys())
    numeric_cols = [c for c in columns if _is_numeric_column(data, c)]
    temporal_x = bool(x_key and _looks_temporal_column(x_key))

    # Single-row numeric result is usually a KPI/summary, not a chart.
    if rows == 1:
        return "kpi_cards" if len(numeric_cols) >= 1 else "table"

    # "highest/top/lowest" queries often return tiny ranked outputs; table is clearer.
    if re.search(r"\b(highest|lowest|top|best|worst|maximum|minimum|max|min)\b", query_text) and rows <= 3:
        return "table"

    requested = (llm_chart_type or "table").lower()
    if _is_chart_compatible(requested, data, x_key, y_key, query_text):
        return requested

    if re.search(r"trend|over time|monthly|daily|weekly|yearly|timeline", query_text) or temporal_x:
        if _is_chart_compatible("line", data, x_key, y_key, query_text):
            return "line"

    if re.search(r"share|percentage|composition|breakdown", query_text):
        if _is_chart_compatible("pie", data, x_key, y_key, query_text):
            return "pie"

    if _is_chart_compatible("bar", data, x_key, y_key, query_text):
        return "bar"

    return "table"


# ==================== Request/Response Models ====================

class QueryRequest(BaseModel):
    query: str
    history: list[dict] = []
    active_table: Optional[str] = None


class QueryResponse(BaseModel):
    success: bool
    chart_config: Optional[dict] = None
    data: Optional[list[dict]] = None
    insight: Optional[str] = None
    recommendation: Optional[str] = None
    follow_ups: Optional[list[str]] = None
    sql_used: Optional[str] = None
    error: Optional[str] = None
    suggestion: Optional[str] = None


class SchemaResponse(BaseModel):
    tables: dict[str, list[dict[str, str]]]
    description: str


class UploadResponse(BaseModel):
    success: bool
    table_name: Optional[str] = None
    columns: Optional[list[dict]] = None
    row_count: Optional[int] = None
    preview: Optional[list[dict]] = None
    error: Optional[str] = None


class HealthResponse(BaseModel):
    status: str


# ==================== Endpoints ====================

@app.get("/health", response_model=HealthResponse)
async def health_check():
    """Health check endpoint."""
    return {"status": "ok"}


@app.get("/schema", response_model=SchemaResponse)
async def get_database_schema():
    """
    Return all table names and their column names + types.
    Used to give LLM context about available data.
    """
    try:
        schema = get_schema()
        description = get_schema_description()
        return {
            "tables": schema,
            "description": description
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to retrieve schema: {str(e)}")


@app.post("/query", response_model=QueryResponse)
async def process_query(request: QueryRequest):
    """
    Process a natural language query.
    
    1. Send query + schema + history to LLM
    2. Parse JSON response
    3. Validate SQL for safety
    4. Execute SQL on database
    5. Return chart config, data, insight, and follow-ups
    """
    try:
        # Get schema for LLM context
        schema = get_schema()
        schema_description = get_schema_description()
        
        # Format conversation history
        history = format_history_for_context(request.history) if request.history else []
        
        # Generate response from LLM
        llm_response = await generate_query_response(
            user_query=request.query,
            schema_description=schema_description,
            history=history,
            active_table=request.active_table
        )
        
        # Check for LLM errors
        if "error" in llm_response and "sql" not in llm_response:
            return QueryResponse(
                success=False,
                error=llm_response.get("error", "Unknown error from AI"),
                suggestion=llm_response.get("suggestion", "Please try rephrasing your question.")
            )
        
        # Extract SQL and validate
        sql = llm_response.get("sql", "")
        if not sql:
            return QueryResponse(
                success=False,
                error="AI did not generate a SQL query",
                suggestion="Please try asking a more specific question about the data."
            )
        
        # Validate SQL for safety
        validation = validate_sql(sql, schema)
        if not validation["valid"]:
            return QueryResponse(
                success=False,
                error=validation["error"],
                suggestion=validation["suggestion"]
            )
        
        # Execute the SQL query
        try:
            data = execute_query(sql)
        except Exception as e:
            error_msg = str(e)
            return QueryResponse(
                success=False,
                error=f"Query execution failed: {error_msg}",
                suggestion="The AI-generated query had an error. Please try rephrasing.",
                sql_used=sql
            )
        
        # Build chart configuration with sanity filters based on query intent + result shape.
        resolved_x_key, resolved_y_key = _resolve_axis_keys(
            data=data,
            llm_x_key=llm_response.get("x_key"),
            llm_y_key=llm_response.get("y_key"),
        )
        requested_chart_type = (llm_response.get("chart_type") or "table").lower()
        resolved_chart_type = _choose_chart_type(
            query=request.query,
            llm_chart_type=requested_chart_type,
            data=data,
            x_key=resolved_x_key,
            y_key=resolved_y_key,
        )

        # Build chart configuration
        chart_config = {
            "chart_type": resolved_chart_type,
            "title": llm_response.get("title", "Query Results"),
            "x_key": resolved_x_key,
            "y_key": resolved_y_key,
            "color_key": llm_response.get("color_key"),
        }
        
        return QueryResponse(
            success=True,
            chart_config=chart_config,
            data=data,
            insight=llm_response.get("insight"),
            recommendation=llm_response.get("recommendation"),
            follow_ups=llm_response.get("follow_up_suggestions", []),
            sql_used=sql
        )
        
    except Exception as e:
        traceback.print_exc()
        return QueryResponse(
            success=False,
            error="An unexpected error occurred",
            suggestion="Please try again or rephrase your question."
        )


@app.post("/upload-csv", response_model=UploadResponse)
async def upload_csv(file: UploadFile = File(...)):
    """
    Upload and process a CSV file.
    
    1. Parse CSV with Pandas
    2. Load into a temp SQLite table named "uploaded_data"
    3. Return column info and preview
    """
    try:
        # Validate file type
        if not file.filename.endswith('.csv'):
            return UploadResponse(
                success=False,
                error="Invalid file type. Please upload a CSV file."
            )
        
        # Read file content
        content = await file.read()
        
        # Parse CSV with Pandas
        try:
            df = pd.read_csv(io.BytesIO(content))
        except Exception as e:
            return UploadResponse(
                success=False,
                error=f"Failed to parse CSV: {str(e)}"
            )
        
        # Clean column names (remove spaces, special chars)
        df.columns = [
            col.strip().replace(' ', '_').replace('-', '_').lower() 
            for col in df.columns
        ]
        
        # Load into database
        table_name = "uploaded_data"
        result = create_table_from_dataframe(table_name, df)
        
        return UploadResponse(
            success=True,
            table_name=table_name,
            columns=result["columns"],
            row_count=result["row_count"],
            preview=result["preview"]
        )
        
    except Exception as e:
        traceback.print_exc()
        return UploadResponse(
            success=False,
            error=f"Upload failed: {str(e)}"
        )


@app.get("/tables")
async def list_tables():
    """List all available tables in the database."""
    try:
        schema = get_schema()
        return {
            "tables": list(schema.keys()),
            "details": {
                name: {
                    "columns": len(cols),
                    "column_names": [c["name"] for c in cols]
                }
                for name, cols in schema.items()
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/auto-analyze/{table_name}")
async def auto_analyze(table_name: str):
    """
    Inspect the table's columns and return 3-4 natural language
    starter queries that will produce useful visualisations.
    """
    schema = get_schema()
    if table_name not in schema:
        raise HTTPException(status_code=404, detail=f"Table '{table_name}' not found")

    cols = schema[table_name]
    col_names = [c["name"] for c in cols]
    col_types = {c["name"]: c["type"].upper() for c in cols}

    # Sample a few rows so we can detect numeric columns even when
    # SQLite schema says TEXT (common after CSV import via Pandas).
    try:
        sample = execute_query(f"SELECT * FROM {table_name} LIMIT 20")
    except Exception:
        sample = []

    def is_numeric(col: str) -> bool:
        # Check schema type first
        if any(t in col_types.get(col, "") for t in ("INT", "REAL", "FLOAT", "NUM", "DOUBLE")):
            return True
        # Fallback: check actual values
        if sample:
            return _is_numeric_column(sample, col)
        return False

    numeric_cols = [c for c in col_names if is_numeric(c)]
    text_cols = [
        c for c in col_names
        if c not in numeric_cols
        and not re.search(r"date|time|day|month|year", c, re.I)
    ]
    date_cols = [
        c for c in col_names
        if re.search(r"date|time|day|month|year", c, re.I)
    ]

    queries = []

    # 1. KPI overview — always useful
    if numeric_cols:
        metrics = numeric_cols[:4]
        agg_parts = ", ".join(f"ROUND(AVG({m}), 2) AS avg_{m}" for m in metrics)
        queries.append(
            f"Show me KPI summary cards for {', '.join(metrics)} from {table_name}"
        )

    # 2. Breakdown by a categorical column
    if text_cols and numeric_cols:
        cat = text_cols[0]
        met = numeric_cols[0]
        queries.append(
            f"Compare total {met} by each {cat} in {table_name}"
        )

    # 3. Trend over time
    if date_cols and numeric_cols:
        d = date_cols[0]
        met = numeric_cols[0]
        queries.append(
            f"Show the trend of {met} over {d} in {table_name}"
        )

    # 4. Distribution / top-N
    if text_cols and numeric_cols and len(numeric_cols) >= 2:
        cat = text_cols[0]
        met = numeric_cols[1]
        queries.append(
            f"Show top 10 {cat} by {met} in {table_name}"
        )
    elif text_cols and numeric_cols:
        cat = text_cols[0]
        met = numeric_cols[0]
        queries.append(
            f"Show top 10 {cat} by {met} in {table_name}"
        )

    return {"queries": queries[:4]}


# Run with: uvicorn main:app --reload --port 8000
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
