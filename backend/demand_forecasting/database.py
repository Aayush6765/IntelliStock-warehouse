
from pathlib import Path
import os
import psycopg2
from dotenv import load_dotenv

ROOT_DIR = Path(__file__).resolve().parents[2]

load_dotenv(ROOT_DIR / ".env.local")

DATABASE_URL = os.getenv("DATABASE_URL")


def get_connection():
    if not DATABASE_URL:
        raise ValueError("DATABASE_URL not found in .env.local")

    return psycopg2.connect(DATABASE_URL)


if __name__ == "__main__":
    conn = get_connection()

    try:
        with conn.cursor() as cursor:

            print("Database connected successfully!")

            cursor.execute("SELECT COUNT(*) FROM products")
            print("Total products:", cursor.fetchone()[0])

            cursor.execute("SELECT COUNT(*) FROM warehouses")
            print("Total warehouses:", cursor.fetchone()[0])

            cursor.execute("SELECT COUNT(*) FROM stock_transactions")
            print("Total transactions:", cursor.fetchone()[0])

            cursor.execute("""
                SELECT COUNT(*), COALESCE(SUM(quantity), 0)
                FROM stock_transactions
                WHERE transaction_type = 'ISSUE'
            """)

            count, quantity = cursor.fetchone()

            print("Demand transactions:", count)
            print("Total outgoing quantity:", quantity)

    finally:
        conn.close()
        print("Database connection closed successfully.")
