# QueryDash AI

> 🚀 Conversational AI-powered Business Intelligence Dashboard

QueryDash AI transforms natural language questions into interactive data visualizations. Simply ask questions about your business data in plain English, and get instant charts, insights, and follow-up suggestions.

![QueryDash AI](https://via.placeholder.com/800x400?text=QueryDash+AI+Dashboard)

## ✨ Features

- **Natural Language Queries** - Ask questions in plain English like "Show me sales by region"
- **AI-Powered SQL Generation** - Gemini AI converts questions to optimized SQL
- **Interactive Charts** - Bar, Line, Pie, Area, Scatter charts + Data Tables
- **Conversation Memory** - Follow-up queries understand context from previous questions
- **Smart Suggestions** - AI-generated follow-up question chips
- **CSV Upload** - Upload your own datasets and query them instantly
- **SQL Transparency** - View and copy the generated SQL for any query
- **Dark Theme** - Beautiful dark UI with smooth animations

## 🏗️ Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│                 │     │                 │     │                 │
│  React Frontend │────▶│  FastAPI Backend│────▶│   Gemini AI     │
│  (Tailwind +    │◀────│  (Python)       │◀────│   (LLM)         │
│   Recharts)     │     │                 │     │                 │
└─────────────────┘     └────────┬────────┘     └─────────────────┘
                                 │
                                 ▼
                        ┌─────────────────┐
                        │                 │
                        │     SQLite      │
                        │   (Database)    │
                        │                 │
                        └─────────────────┘
```

### Flow

1. User types a question in natural language
2. Frontend sends query + schema + conversation history to backend
3. Backend calls Gemini AI with the schema context
4. Gemini returns: `{ sql, chart_type, title, x_key, y_key, insight, follow_ups }`
5. Backend validates SQL for safety (no destructive operations)
6. Backend executes SQL on SQLite and returns data
7. Frontend renders the appropriate chart with insights

## 📦 Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18, Vite, Tailwind CSS |
| Charts | Recharts |
| Backend | Python FastAPI |
| Database | SQLite |
| AI | Google Gemini API |
| CSV Parse | PapaParse (frontend) / Pandas (backend) |

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- Python 3.10+
- Google Gemini API key ([Get one here](https://makersuite.google.com/app/apikey))

### 1. Clone & Setup

```bash
cd querydash-ai
```

### 2. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
venv\Scripts\activate  # Windows
# source venv/bin/activate  # Mac/Linux

# Install dependencies
pip install -r requirements.txt

# Create .env file
copy .env.example .env
# Edit .env and add your GEMINI_API_KEY

# Seed the database with sample data
python seed_data.py

# Start the server
uvicorn main:app --reload --port 8000
```

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start dev server
npm run dev
```

### 4. Open the App

Navigate to `http://localhost:5173` in your browser.

## 📊 Sample Database

The app comes pre-loaded with 3 tables of realistic business data:

### sales (500 rows)
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER | Primary key |
| date | TEXT | Sale date (2023-2025) |
| product | TEXT | Product name |
| category | TEXT | Product category |
| region | TEXT | Geographic region |
| units_sold | INTEGER | Units sold |
| revenue | REAL | Total revenue |
| profit | REAL | Profit amount |

### customers (200 rows)
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER | Primary key |
| name | TEXT | Customer name |
| region | TEXT | Customer region |
| segment | TEXT | Business segment |
| signup_date | TEXT | Account creation date |
| total_orders | INTEGER | Number of orders |
| lifetime_value | REAL | Customer LTV |

### inventory (100 rows)
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER | Primary key |
| product | TEXT | Product name |
| category | TEXT | Product category |
| stock_level | INTEGER | Current stock |
| reorder_point | INTEGER | Reorder threshold |
| last_restocked | TEXT | Last restock date |

## 🎯 Demo Queries

Try these queries to see QueryDash AI in action:

1. **Bar Chart**: "Show me total revenue by product category for 2024"
2. **Line Chart**: "What's the monthly sales trend over the last 12 months?"
3. **Pie Chart**: "What percentage of customers are in each segment?"
4. **Follow-up**: After query 1, ask "Now filter only categories with profit margin above 20%"

## 🔒 Security Features

- **SQL Validation**: All queries are checked for destructive operations (DROP, DELETE, INSERT, UPDATE)
- **Schema Validation**: Table and column names are verified against the actual schema
- **Read-Only Mode**: Database connections use read-only mode by default
- **No API Key Exposure**: Gemini API key stays on the backend

## 📁 Project Structure

```
querydash-ai/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── charts/
│   │   │   │   ├── BarChart.jsx
│   │   │   │   ├── LineChart.jsx
│   │   │   │   ├── PieChart.jsx
│   │   │   │   ├── AreaChart.jsx
│   │   │   │   ├── ScatterChart.jsx
│   │   │   │   ├── DataTable.jsx
│   │   │   │   └── ChartRenderer.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   ├── QueryBar.jsx
│   │   │   ├── DashboardCard.jsx
│   │   │   └── CsvUpload.jsx
│   │   ├── hooks/
│   │   │   ├── useQuery.js
│   │   │   ├── useConversation.js
│   │   │   └── useSchema.js
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── pages/
│   │   │   └── Dashboard.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
├── backend/
│   ├── main.py          # FastAPI routes
│   ├── db.py            # Database operations
│   ├── llm.py           # Gemini AI integration
│   ├── validator.py     # SQL safety validation
│   ├── seed_data.py     # Sample data generator
│   ├── requirements.txt
│   └── .env.example
└── README.md
```

## 🛠️ API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check |
| GET | `/schema` | Get database schema |
| GET | `/tables` | List all tables |
| POST | `/query` | Execute natural language query |
| POST | `/upload-csv` | Upload CSV file |

### POST /query

Request:
```json
{
  "query": "Show sales by region",
  "history": [],
  "active_table": null
}
```

Response:
```json
{
  "success": true,
  "chart_config": {
    "chart_type": "bar",
    "title": "Sales by Region",
    "x_key": "region",
    "y_key": "total_sales"
  },
  "data": [...],
  "insight": "North America leads with 40% of total sales",
  "follow_ups": ["Compare by quarter", "Show profit margins", "Filter top 3"],
  "sql_used": "SELECT region, SUM(revenue) as total_sales FROM sales GROUP BY region"
}
```

## 🎨 Customization

### Adding New Chart Types

1. Create a new component in `frontend/src/components/charts/`
2. Add the chart type to `ChartRenderer.jsx`
3. Update the LLM system prompt in `backend/llm.py` to support the new type

### Connecting to Your Database

1. Modify `backend/db.py` to use your database connection
2. Update `get_schema()` to return your schema
3. Ensure `execute_query()` works with your database

## 📝 License

MIT License - feel free to use this for your own projects!

## 🤝 Contributing

Contributions are welcome! Please open an issue or PR.

---

Built with ❤️ using React, FastAPI, and Gemini AI
