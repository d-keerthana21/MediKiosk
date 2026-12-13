import sqlite3
import hashlib
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
DATABASE_PATH = BASE_DIR / "medikiosk.db"

DEFAULT_PASSWORD = "123456"


def get_connection():
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def hash_password(password):
    return hashlib.sha256(
        str(password).encode("utf-8")
    ).hexdigest()


def init_database():
    connection = get_connection()

    try:
        cursor = connection.cursor()

        # USERS
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                role TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'Active',
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
        """)

        # PATIENTS
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS patients (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                age INTEGER,
                gender TEXT,
                phone TEXT,
                blood_group TEXT,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
        """)

        # HEALTH RECORDS
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS health_records (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                patient_id INTEGER NOT NULL,
                problem TEXT NOT NULL,
                symptoms TEXT,
                duration TEXT,
                severity TEXT,
                additional_details TEXT,
                diagnosis TEXT,
                treatment TEXT,
                medication TEXT,
                doctor_notes TEXT,
                status TEXT NOT NULL DEFAULT 'current',
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

                FOREIGN KEY(patient_id)
                REFERENCES patients(id)
                ON DELETE CASCADE
            )
        """)

        # DOCUMENTS
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS documents (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                health_record_id INTEGER NOT NULL,
                file_name TEXT NOT NULL,
                file_path TEXT NOT NULL,
                mime_type TEXT,
                file_size INTEGER,
                uploaded_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

                FOREIGN KEY(health_record_id)
                REFERENCES health_records(id)
                ON DELETE CASCADE
            )
        """)

        # Demo doctor
        cursor.execute("""
            SELECT id FROM users
            WHERE email = ?
        """, ("doctor@medikiosk.com",))

        if not cursor.fetchone():
            cursor.execute("""
                INSERT INTO users
                (name, email, password_hash, role, status)
                VALUES (?, ?, ?, ?, ?)
            """, (
                "Dr. Priya Sharma",
                "doctor@medikiosk.com",
                hash_password(DEFAULT_PASSWORD),
                "Doctor",
                "Active"
            ))

        # Demo administrator
        cursor.execute("""
            SELECT id FROM users
            WHERE email = ?
        """, ("admin@medikiosk.com",))

        if not cursor.fetchone():
            cursor.execute("""
                INSERT INTO users
                (name, email, password_hash, role, status)
                VALUES (?, ?, ?, ?, ?)
            """, (
                "MediKiosk Administrator",
                "admin@medikiosk.com",
                hash_password(DEFAULT_PASSWORD),
                "Administrator",
                "Active"
            ))

        connection.commit()

    finally:
        connection.close()


if __name__ == "__main__":
    init_database()

    print("MediKiosk database initialized successfully.")
    print(f"Database location: {DATABASE_PATH}")