"""
Database module for QueryDash AI.
Handles SQLite connection, schema introspection, and read-only query execution.
"""

import sqlite3
import os
from typing import Any
from contextlib import contextmanager
import pandas as pd

DATABASE_PATH = os.path.join(os.path.dirname(__file__), "querydash.db")


@contextmanager
def get_connection(readonly: bool = True):
    """Get a database connection with optional read-only mode."""
    if readonly:
        conn = sqlite3.connect(f"file:{DATABASE_PATH}?mode=ro", uri=True)
    else:
        conn = sqlite3.connect(DATABASE_PATH)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
    finally:
        conn.close()


def get_schema() -> dict[str, list[dict[str, str]]]:
    """
    Return the database schema as a dictionary.
    Format: { "table_name": [{"name": "col_name", "type": "col_type"}, ...] }
    """
    with get_connection() as conn:
        cursor = conn.cursor()
        
        # Get all table names
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")
        tables = [row[0] for row in cursor.fetchall()]
        
        schema = {}
        for table in tables:
            cursor.execute(f"PRAGMA table_info({table})")
            columns = []
            for row in cursor.fetchall():
                columns.append({
                    "name": row[1],
                    "type": row[2] or "TEXT"
                })
            schema[table] = columns
        
        return schema


def get_schema_description() -> str:
    """
    Return a human-readable schema description for LLM context.
    """
    schema = get_schema()
    description = []
    
    for table_name, columns in schema.items():
        col_list = ", ".join([f"{col['name']} ({col['type']})" for col in columns])
        description.append(f"Table: {table_name}\n  Columns: {col_list}")
    
    return "\n\n".join(description)


def execute_query(sql: str) -> list[dict[str, Any]]:
    """
    Execute a read-only SQL query and return results as a list of dictionaries.
    """
    with get_connection(readonly=True) as conn:
        cursor = conn.cursor()
        cursor.execute(sql)
        columns = [description[0] for description in cursor.description]
        rows = cursor.fetchall()
        return [dict(zip(columns, row)) for row in rows]


def create_table_from_dataframe(table_name: str, df: pd.DataFrame) -> dict[str, Any]:
    """
    Create a new table from a pandas DataFrame (for CSV uploads).
    Returns info about the created table.
    """
    with get_connection(readonly=False) as conn:
        # Drop existing table if it exists
        conn.execute(f"DROP TABLE IF EXISTS {table_name}")
        
        # Create table from DataFrame
        df.to_sql(table_name, conn, index=False, if_exists='replace')
        conn.commit()
        
        # Get column info
        cursor = conn.cursor()
        cursor.execute(f"PRAGMA table_info({table_name})")
        columns = [{"name": row[1], "type": row[2] or "TEXT"} for row in cursor.fetchall()]
        
        return {
            "table_name": table_name,
            "columns": columns,
            "row_count": len(df),
            "preview": df.head(5).to_dict(orient='records')
        }


def table_exists(table_name: str) -> bool:
    """Check if a table exists in the database."""
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT name FROM sqlite_master WHERE type='table' AND name=?",
            (table_name,)
        )
        return cursor.fetchone() is not None


def init_database():
    """Initialize the database file if it doesn't exist."""
    if not os.path.exists(DATABASE_PATH):
        conn = sqlite3.connect(DATABASE_PATH)
        conn.close()
