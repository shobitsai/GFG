"""
SQL Validator for QueryDash AI.
Validates SQL queries for safety and schema compliance.
"""

import re
from typing import Optional


# Destructive SQL keywords that should never be executed
DESTRUCTIVE_KEYWORDS = [
    r'\bDROP\b',
    r'\bDELETE\b', 
    r'\bINSERT\b',
    r'\bUPDATE\b',
    r'\bALTER\b',
    r'\bTRUNCATE\b',
    r'\bCREATE\b',
    r'\bREPLACE\b',
    r'\bEXEC\b',
    r'\bEXECUTE\b',
    r'\bGRANT\b',
    r'\bREVOKE\b',
    r'--',  # SQL comments (potential injection)
    r'/\*',  # Block comments
    r';\s*\w',  # Multiple statements
]


def validate_sql(sql: str, schema: dict[str, list[dict[str, str]]]) -> dict:
    """
    Validate a SQL query for safety and schema compliance.
    
    Args:
        sql: The SQL query to validate
        schema: Database schema dict { table_name: [{"name": col, "type": type}] }
    
    Returns:
        {
            "valid": bool,
            "error": str | None,
            "suggestion": str | None
        }
    """
    sql_upper = sql.upper().strip()
    
    # Check 1: Must be a SELECT query
    if not sql_upper.startswith('SELECT'):
        return {
            "valid": False,
            "error": "Only SELECT queries are allowed for data retrieval.",
            "suggestion": "Please ask a question that retrieves data from the database."
        }
    
    # Check 2: No destructive keywords
    for pattern in DESTRUCTIVE_KEYWORDS:
        if re.search(pattern, sql, re.IGNORECASE):
            return {
                "valid": False,
                "error": f"Query contains forbidden operation. Data modification is not allowed.",
                "suggestion": "Please rephrase your question to only retrieve data, not modify it."
            }
    
    # Check 3: Validate table names exist
    tables_in_query = extract_table_names(sql)
    valid_tables = set(schema.keys())
    
    for table in tables_in_query:
        if table.lower() not in {t.lower() for t in valid_tables}:
            return {
                "valid": False,
                "error": f"Table '{table}' does not exist in the database.",
                "suggestion": f"Available tables are: {', '.join(valid_tables)}"
            }
    
    # Check 4: Validate column names (basic check)
    columns_in_query = extract_column_references(sql)
    all_columns = set()
    for table_cols in schema.values():
        for col in table_cols:
            all_columns.add(col['name'].lower())
    
    # Add common SQL functions and aliases that aren't columns
    sql_functions = {'count', 'sum', 'avg', 'min', 'max', 'date', 'strftime', 
                     'round', 'coalesce', 'ifnull', 'case', 'when', 'then', 
                     'else', 'end', 'as', 'like', 'between', 'and', 'or', 'not',
                     'null', 'distinct', 'asc', 'desc', 'limit', 'offset',
                     'group', 'order', 'by', 'having', 'where', 'from', 'join',
                     'left', 'right', 'inner', 'outer', 'on', 'in', 'cast', 'substr'}
    
    invalid_columns = []
    for col in columns_in_query:
        col_lower = col.lower()
        # Skip if it's a SQL keyword/function, number, or wildcard
        if (col_lower in sql_functions or 
            col_lower in all_columns or 
            col.isdigit() or 
            col == '*' or
            col.startswith("'") or
            col.startswith('"')):
            continue
        
        # Check if it might be a table.column reference
        if '.' in col:
            parts = col.split('.')
            if len(parts) == 2:
                table_part, col_part = parts
                if col_part.lower() in all_columns or col_part == '*':
                    continue
        
        # Allow aliases by checking if the column name appears after AS
        if re.search(rf'\bAS\s+{re.escape(col)}\b', sql, re.IGNORECASE):
            continue
            
        invalid_columns.append(col)
    
    # Only error if we're confident the columns are invalid
    # (be lenient to avoid false positives with complex queries)
    if len(invalid_columns) > 3:  # Only flag if many invalid
        return {
            "valid": False,
            "error": f"Some column references may not exist: {', '.join(invalid_columns[:3])}...",
            "suggestion": "Please check the column names in your query."
        }
    
    return {
        "valid": True,
        "error": None,
        "suggestion": None
    }


def extract_table_names(sql: str) -> list[str]:
    """
    Extract table names from a SQL query.
    Handles FROM and JOIN clauses.
    """
    tables = []
    
    # Match FROM table_name
    from_matches = re.findall(r'\bFROM\s+(\w+)', sql, re.IGNORECASE)
    tables.extend(from_matches)
    
    # Match JOIN table_name
    join_matches = re.findall(r'\bJOIN\s+(\w+)', sql, re.IGNORECASE)
    tables.extend(join_matches)
    
    return list(set(tables))


def extract_column_references(sql: str) -> list[str]:
    """
    Extract potential column references from a SQL query.
    This is a basic extraction for validation purposes.
    """
    # Remove string literals
    sql_clean = re.sub(r"'[^']*'", '', sql)
    sql_clean = re.sub(r'"[^"]*"', '', sql_clean)
    
    # Find word patterns that could be column names
    # Matches: word, table.word
    words = re.findall(r'\b(\w+(?:\.\w+)?)\b', sql_clean)
    
    # Filter out SQL keywords and numbers
    sql_keywords = {'select', 'from', 'where', 'and', 'or', 'not', 'in', 
                    'like', 'between', 'is', 'null', 'true', 'false',
                    'order', 'by', 'group', 'having', 'limit', 'offset',
                    'asc', 'desc', 'as', 'on', 'join', 'left', 'right',
                    'inner', 'outer', 'cross', 'natural', 'using', 'case',
                    'when', 'then', 'else', 'end', 'distinct', 'all', 'union',
                    'intersect', 'except', 'exists', 'any', 'some'}
    
    columns = []
    for word in words:
        word_lower = word.lower()
        if word_lower not in sql_keywords and not word.isdigit():
            columns.append(word)
    
    return columns


def sanitize_table_name(name: str) -> Optional[str]:
    """
    Sanitize a table name for safe use in SQL.
    Returns None if the name is invalid.
    """
    # Only allow alphanumeric and underscore
    if re.match(r'^[a-zA-Z_][a-zA-Z0-9_]*$', name):
        return name
    return None
