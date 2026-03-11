"""
Seed data for QueryDash AI - Nykaa Digital Marketing Campaigns.
Loads marketing campaign data from CSV into SQLite database.
"""

import sqlite3
import pandas as pd
import os

DATABASE_PATH = os.path.join(os.path.dirname(__file__), "querydash.db")
CSV_PATH = os.path.join(os.path.dirname(__file__), "..", "nykaa_marketing.csv")


def seed_database():
    """Create campaigns table and load data from CSV."""
    print("🌱 Seeding database with Nykaa Digital Marketing data...")
    
    # Read CSV
    df = pd.read_csv(CSV_PATH)
    print(f"  📊 Loaded {len(df)} campaign records from CSV")
    
    # Clean column names (remove any whitespace)
    df.columns = df.columns.str.strip()
    
    # Drop rows with missing critical values
    initial_count = len(df)
    df = df.dropna()
    dropped = initial_count - len(df)
    if dropped > 0:
        print(f"  ⚠️  Dropped {dropped} rows with missing values")
    
    conn = sqlite3.connect(DATABASE_PATH)
    cursor = conn.cursor()
    
    # Drop existing tables
    cursor.execute("DROP TABLE IF EXISTS campaigns")
    cursor.execute("DROP TABLE IF EXISTS sales")
    cursor.execute("DROP TABLE IF EXISTS customers")
    cursor.execute("DROP TABLE IF EXISTS inventory")
    
    # Create campaigns table
    # Columns based on Nykaa Digital Marketing data dictionary:
    # - Campaign_ID: Unique identifier for each campaign
    # - Campaign_Type: Type of campaign (Social Media, Paid Ads, Influencer, etc.)
    # - Target_Audience: Target demographic (College Students, Youth, etc.)
    # - Duration: Campaign duration in days
    # - Channel_Used: Marketing channels (YouTube, WhatsApp, Google, etc.)
    # - Impressions: Number of times ad was displayed
    # - Clicks: Number of clicks on the ad
    # - Leads: Number of leads generated
    # - Conversions: Number of successful conversions
    # - Revenue: Revenue generated (INR)
    # - Acquisition_Cost: Cost per acquisition (INR)
    # - ROI: Return on Investment
    # - Language: Campaign language (Hindi, English, etc.)
    # - Engagement_Score: Customer engagement score
    # - Customer_Segment: Target customer segment
    # - Date: Campaign date (DD-MM-YYYY format)
    
    cursor.execute("""
        CREATE TABLE campaigns (
            campaign_id TEXT PRIMARY KEY,
            campaign_type TEXT NOT NULL,
            target_audience TEXT NOT NULL,
            duration INTEGER NOT NULL,
            channel_used TEXT NOT NULL,
            impressions INTEGER NOT NULL,
            clicks INTEGER NOT NULL,
            leads INTEGER NOT NULL,
            conversions INTEGER NOT NULL,
            revenue REAL NOT NULL,
            acquisition_cost REAL NOT NULL,
            roi REAL NOT NULL,
            language TEXT NOT NULL,
            engagement_score REAL NOT NULL,
            customer_segment TEXT NOT NULL,
            date TEXT NOT NULL
        )
    """)
    
    # Insert data
    for _, row in df.iterrows():
        cursor.execute("""
            INSERT INTO campaigns VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            row['Campaign_ID'],
            row['Campaign_Type'],
            row['Target_Audience'],
            int(row['Duration']),
            row['Channel_Used'],
            int(row['Impressions']),
            int(row['Clicks']),
            int(row['Leads']),
            int(row['Conversions']),
            float(row['Revenue']),
            float(row['Acquisition_Cost']),
            float(row['ROI']),
            row['Language'],
            float(row['Engagement_Score']),
            row['Customer_Segment'],
            row['Date']
        ))
    
    conn.commit()
    
    # Verify
    cursor.execute("SELECT COUNT(*) FROM campaigns")
    count = cursor.fetchone()[0]
    print(f"  ✓ Inserted {count} campaign records")
    
    # Show sample stats
    cursor.execute("SELECT DISTINCT campaign_type FROM campaigns")
    types = [r[0] for r in cursor.fetchall()]
    print(f"  📈 Campaign types: {', '.join(types)}")
    
    cursor.execute("SELECT SUM(revenue), AVG(roi) FROM campaigns")
    total_rev, avg_roi = cursor.fetchone()
    print(f"  💰 Total Revenue: ₹{total_rev:,.2f}")
    print(f"  📊 Average ROI: {avg_roi:.2f}")
    
    conn.close()
    
    print("✅ Database seeded successfully!")
    print(f"   Database location: {DATABASE_PATH}")


if __name__ == "__main__":
    seed_database()
