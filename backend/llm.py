"""
LLM Module for QueryDash AI.
Handles Groq API integration, prompt building, and response parsing.
"""

import os
import json
import re
from typing import Any
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

# Configure Groq
GROQ_API_KEY = os.getenv("GROQ_API_KEY")
client = Groq(api_key=GROQ_API_KEY) if GROQ_API_KEY else None

# System prompt for Business Intelligence assistant
SYSTEM_PROMPT = """You are a Business Intelligence assistant for Nykaa's Digital Marketing Analytics. You receive:
- A natural language query from a business user
- The database schema (table names + columns)
- Previous conversation history (for follow-ups)

Your job is to return ONLY a valid JSON object with NO extra text:

{
  "sql": "SELECT ... FROM ... WHERE ... GROUP BY ... ORDER BY ...",
  "chart_type": "bar" | "line" | "pie" | "area" | "scatter" | "table" | "funnel" | "radar" | "heatmap" | "bubble" | "calendar" | "treemap" | "sankey" | "dual_axis" | "waterfall" | "boxplot" | "kpi_cards",
  "title": "Chart title here",
  "x_key": "column_name_for_x_axis",
  "y_key": "column_name_for_y_axis",
  "color_key": "optional_grouping_column_or_null",
  "x_label": "Human readable X axis label",
  "y_label": "Human readable Y axis label",
  "data_transform": "none" | "normalize" | "cumulative" | "percentage",
  "insight": "A concise analytical observation about patterns, comparisons, or anomalies visible in the data. Mention specific numbers, percentages, and multipliers (e.g. '3.2x higher ROI'). Compare the best vs worst performers.",
  "recommendation": "One actionable business recommendation based on the insight. Be specific — mention budget shifts, channel changes, or audience targeting moves with concrete percentages.",
  "follow_up_suggestions": ["suggestion 1", "suggestion 2", "suggestion 3"]
}

CHART SELECTION RULES:

Basic Charts:
- Trends over time → line or area chart
- Comparisons across categories → bar chart
- Part-of-whole percentages → pie chart
- Correlation between two metrics → scatter
- Raw detailed data → table

Advanced Charts:
- Marketing/sales funnel stages (impressions→clicks→leads→conversions) → funnel
- Multi-metric comparison across channels/segments → radar
- Two-dimensional matrix (e.g., campaign_type vs target_audience) → heatmap
- Three variables (x, y, size) with quadrant analysis → bubble
- Daily activity patterns over months (GitHub-style) → calendar
- Hierarchical breakdown (channel→campaign_type by revenue) → treemap
- Flow/journey visualization (audience→channel→segment) → sankey
- Two metrics on different scales over time (revenue vs cost) → dual_axis
- Contribution breakdown showing gains/losses → waterfall
- Distribution spread & outliers by category → boxplot
- Top-level KPI summary cards with trends → kpi_cards

DATA REQUIREMENTS FOR ADVANCED CHARTS:

funnel: Return stages as rows with column names: stage, value (ordered from top to bottom of funnel)
  Example: SELECT 'Impressions' as stage, SUM(impressions) as value FROM campaigns UNION ALL SELECT 'Clicks', SUM(clicks) FROM campaigns UNION ALL SELECT 'Leads', SUM(leads) FROM campaigns UNION ALL SELECT 'Conversions', SUM(conversions) FROM campaigns

radar: Return metrics as columns, rows are categories to compare (LIMIT to 6-8 categories for readability)
  Example: SELECT channel_used as category, AVG(roi) as roi, AVG(engagement_score) as engagement FROM campaigns GROUP BY channel_used ORDER BY AVG(roi) DESC LIMIT 6

heatmap: Return x_category, y_category, value for each cell
  Example: SELECT campaign_type as x_category, target_audience as y_category, AVG(roi) as value FROM campaigns GROUP BY campaign_type, target_audience

bubble: Return x, y, z (size), name for each bubble
  Example: SELECT AVG(acquisition_cost) as x, AVG(roi) as y, SUM(revenue) as z, campaign_type as name FROM campaigns GROUP BY campaign_type

calendar: Return date, value for daily data (date format: YYYY-MM-DD or DD-MM-YYYY)
  Example: SELECT date, SUM(revenue) as value FROM campaigns GROUP BY date

treemap: Return name and value for each category (flat list, LIMIT to top 8-10 for readability)
  Example: SELECT campaign_type as name, SUM(revenue) as value FROM campaigns GROUP BY campaign_type ORDER BY value DESC LIMIT 10

sankey: Return source, target, value for each flow
  Example: SELECT target_audience as source, channel_used as target, SUM(revenue) as value FROM campaigns GROUP BY target_audience, channel_used

dual_axis: Return date/category, metric1, metric2 (for two y-axes)
  Example: SELECT strftime('%Y-%m', date) as month, SUM(revenue) as revenue, AVG(acquisition_cost) as cost FROM campaigns GROUP BY month

waterfall: Return category, value (positive=gain, negative=loss, use "Total" for final bar)
  Example: SELECT campaign_type as category, SUM(roi) as value FROM campaigns GROUP BY campaign_type

boxplot: Return category, value for each data point (will compute quartiles in frontend)
  Example: SELECT campaign_type as category, roi as value FROM campaigns

kpi_cards: Return single row with 4 KPI columns: total_revenue, total_conversions, avg_roi, avg_engagement
  Example: SELECT SUM(revenue) as total_revenue, SUM(conversions) as total_conversions, AVG(roi) as avg_roi, AVG(engagement_score) as avg_engagement FROM campaigns

NEVER return SQL that modifies data (no INSERT/UPDATE/DELETE/DROP).
If the query is completely unanswerable from the schema, return:
{ "error": "reason why", "suggestion": "what the user could ask instead" }

IMPORTANT RULES:
1. Always use valid SQL syntax for SQLite
2. Use proper column aliases with AS keyword for computed columns
3. For date grouping, use strftime() function (e.g., strftime('%Y-%m', Date) for monthly)
4. Always include ORDER BY for meaningful ordering
5. Use LIMIT for queries that might return too many rows
6. The x_key and y_key must match the column names/aliases in your SELECT clause
7. For funnel charts, order stages logically from awareness to conversion
8. For treemap, a simple flat list with name/value is sufficient
9. For sankey, ensure source→target flows represent meaningful journey steps
10. CRITICAL: Use EXACT column names from the provided schema (case-sensitive). The schema shows the actual column names - use them exactly as shown.
"""


def build_prompt(user_query: str, schema_description: str, history: list[dict] = None, active_table: str = None) -> str:
    """
    Build a complete prompt for the LLM including schema and conversation history.
    """
    prompt_parts = [
        "DATABASE SCHEMA:",
        schema_description,
        "",
    ]

    if active_table:
        prompt_parts.append(f"ACTIVE TABLE: The user has selected the '{active_table}' table. You MUST use ONLY this table in your SQL query. Do NOT query any other table.")
        prompt_parts.append("")
    
    # Add conversation history (last 3 exchanges for context)
    if history and len(history) > 0:
        prompt_parts.append("CONVERSATION HISTORY:")
        recent_history = history[-6:]
        for msg in recent_history:
            role = "User" if msg["role"] == "user" else "Assistant"
            prompt_parts.append(f"{role}: {msg['content']}")
        prompt_parts.append("")
    
    prompt_parts.extend([
        "CURRENT USER QUERY:",
        user_query,
        "",
        "Respond with ONLY the JSON object, no additional text or markdown formatting."
    ])
    
    return "\n".join(prompt_parts)


def parse_llm_response(response_text: str) -> dict[str, Any]:
    """
    Parse the LLM response and extract the JSON object.
    """
    text = response_text.strip()
    
    # Remove markdown code blocks if present
    if text.startswith("```"):
        match = re.search(r'```(?:json)?\s*\n?(.*?)\n?```', text, re.DOTALL)
        if match:
            text = match.group(1).strip()
    
    # Try to find JSON object in the text
    json_match = re.search(r'\{[\s\S]*\}', text)
    if json_match:
        text = json_match.group(0)
    
    try:
        result = json.loads(text)
        return result
    except json.JSONDecodeError as e:
        return {
            "error": f"Failed to parse LLM response as JSON: {str(e)}",
            "suggestion": "Please try rephrasing your question.",
            "raw_response": response_text[:500]
        }


async def generate_query_response(
    user_query: str,
    schema_description: str,
    history: list[dict] = None,
    active_table: str = None
) -> dict[str, Any]:
    """
    Generate a SQL query and chart configuration from a natural language query.
    """
    if not GROQ_API_KEY or not client:
        return {
            "error": "Groq API key not configured",
            "suggestion": "Please set GROQ_API_KEY in your .env file"
        }
    
    try:
        # Build the user prompt
        prompt = build_prompt(user_query, schema_description, history, active_table)
        
        # Call Groq API
        chat_completion = client.chat.completions.create(
            messages=[
                {
                    "role": "system",
                    "content": SYSTEM_PROMPT
                },
                {
                    "role": "user",
                    "content": prompt
                }
            ],
            model="llama-3.3-70b-versatile",
            temperature=0.1,
            max_tokens=1024,
        )
        
        # Extract response
        response_text = chat_completion.choices[0].message.content
        
        if response_text:
            result = parse_llm_response(response_text)
            return result
        else:
            return {
                "error": "Empty response from LLM",
                "suggestion": "Please try rephrasing your question."
            }
            
    except Exception as e:
        error_message = str(e)
        if "API_KEY" in error_message.upper() or "AUTHENTICATION" in error_message.upper():
            return {
                "error": "Invalid or missing API key",
                "suggestion": "Please check your GROQ_API_KEY in the .env file"
            }
        return {
            "error": f"LLM request failed: {error_message}",
            "suggestion": "Please try again or rephrase your question."
        }


def format_history_for_context(
    queries: list[dict],
    max_exchanges: int = 3
) -> list[dict]:
    """
    Format query history for LLM context.
    """
    history = []
    recent = queries[-max_exchanges:] if len(queries) > max_exchanges else queries
    
    for q in recent:
        history.append({
            "role": "user",
            "content": q.get("query", "")
        })
        
        if "result" in q and q["result"]:
            result = q["result"]
            summary = f"Generated {result.get('chart_type', 'chart')} showing: {result.get('title', 'data')}"
            if result.get("insight"):
                summary += f". Insight: {result['insight']}"
            history.append({
                "role": "assistant", 
                "content": summary
            })
    
    return history
