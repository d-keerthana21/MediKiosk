from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from werkzeug.utils import secure_filename

from pathlib import Path
from uuid import uuid4
import sqlite3

from database import (
    init_database,
    get_connection,
    hash_password,
    DEFAULT_PASSWORD,
)

app = Flask(__name__)
CORS(app)

app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024

BASE_DIR = Path(__file__).resolve().parent
UPLOAD_DIR = BASE_DIR / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_EXTENSIONS = {
    "png",
    "jpg",
    "jpeg",
    "gif",
    "webp",
    "pdf",
}

ROLE_MAP = {
    "patient": "Patient",
    "doctor": "Doctor",
    "admin": "Administrator",
}

init_database()


def ok(data=None, status=200):
    result = {"success": True}

    if data:
        result.update(data)

    return jsonify(result), status


def fail(message, status=400):
    return jsonify({
        "success": False,
        "message": message
    }), status


def normalize_email(email):
    return str(email or "").strip().lower()


def get_patient_by_email(cursor, email):
    cursor.execute("""
        SELECT
            id,
            name,
            email,
            age,
            gender,
            phone,
            blood_group,
            created_at
        FROM patients
        WHERE email = ?
    """, (normalize_email(email),))

    return cursor.fetchone()


def record_dict(cursor, record_id):
    cursor.execute("""
        SELECT
            id,
            patient_id,
            problem,
            symptoms,
            duration,
            severity,
            additional_details,
            diagnosis,
            treatment,
            medication,
            doctor_notes,
            status,
            created_at
        FROM health_records
        WHERE id = ?
    """, (record_id,))

    row = cursor.fetchone()

    if not row:
        return None

    record = dict(row)

    cursor.execute("""
        SELECT
            id,
            health_record_id,
            file_name,
            file_path,
            mime_type,
            file_size,
            uploaded_at
        FROM documents
        WHERE health_record_id = ?
        ORDER BY uploaded_at DESC
    """, (record_id,))

    record["documents"] = []

    for document in cursor.fetchall():
        item = dict(document)

        item["url"] = (
            f"/api/documents/{item['id']}/file"
        )

        record["documents"].append(item)

    return record


def patient_records(cursor, patient_id):
    cursor.execute("""
        SELECT
            id,
            patient_id,
            problem,
            symptoms,
            duration,
            severity,
            additional_details,
            diagnosis,
            treatment,
            medication,
            doctor_notes,
            status,
            created_at
        FROM health_records
        WHERE patient_id = ?
        ORDER BY created_at DESC, id DESC
    """, (patient_id,))

    records = []

    for row in cursor.fetchall():
        record = dict(row)

        cursor.execute("""
            SELECT
                id,
                health_record_id,
                file_name,
                file_path,
                mime_type,
                file_size,
                uploaded_at
            FROM documents
            WHERE health_record_id = ?
            ORDER BY uploaded_at DESC
        """, (record["id"],))

        record["documents"] = []

        for document in cursor.fetchall():
            item = dict(document)
            item["url"] = (
                f"/api/documents/{item['id']}/file"
            )
            record["documents"].append(item)

        records.append(record)

    return records


# ---------------------------------------------------------
# BASIC
# ---------------------------------------------------------

@app.route("/")
def home():
    return ok({
        "message": "MediKiosk backend is running"
    })


@app.route("/api/health")
def health():
    return ok({
        "message": "MediKiosk API is healthy"
    })


# ---------------------------------------------------------
# LOGIN
# ---------------------------------------------------------

@app.route("/api/login", methods=["POST"])
def login():

    data = request.get_json(silent=True) or {}

    email = normalize_email(data.get("email"))
    password = str(data.get("password") or "")
    requested_role = str(
        data.get("role") or ""
    ).strip().lower()

    role = ROLE_MAP.get(requested_role)

    if not email or not password or not role:
        return fail(
            "Email, password and valid role are required."
        )

    connection = get_connection()

    try:
        cursor = connection.cursor()

        cursor.execute("""
            SELECT
                id,
                name,
                email,
                password_hash,
                role,
                status
            FROM users
            WHERE email = ?
            AND role = ?
        """, (email, role))

        user = cursor.fetchone()

        # -------------------------------------------------
        # PATIENT:
        # New email automatically creates account.
        # -------------------------------------------------
        if not user and role == "Patient":

            name = str(
                data.get("name") or ""
            ).strip()

            if not name:
                return fail(
                    "Please enter your name to create a new patient account."
                )

            cursor.execute("""
                INSERT INTO patients
                (
                    name,
                    email
                )
                VALUES (?, ?)
            """, (
                name,
                email
            ))

            patient_id = cursor.lastrowid

            cursor.execute("""
                INSERT INTO users
                (
                    name,
                    email,
                    password_hash,
                    role,
                    status
                )
                VALUES (?, ?, ?, 'Patient', 'Active')
            """, (
                name,
                email,
                hash_password(password)
            ))

            connection.commit()

            return ok({
                "message": "New patient account created.",
                "new_account": True,
                "user": {
                    "id": cursor.lastrowid,
                    "name": name,
                    "email": email,
                    "role": "Patient",
                    "status": "Active",
                    "patient_id": patient_id
                }
            }, 201)

        if not user:
            return fail(
                "Account not found. Use the demo account or create the account first.",
                404
            )

        if user["status"] != "Active":
            return fail(
                "This account is not active.",
                403
            )

        supplied_hash = hash_password(password)

        if supplied_hash != user["password_hash"]:
            return fail(
                "Invalid password.",
                401
            )

        return ok({
            "message": "Login successful.",
            "new_account": False,
            "user": {
                "id": user["id"],
                "name": user["name"],
                "email": user["email"],
                "role": user["role"],
                "status": user["status"]
            }
        })

    finally:
        connection.close()


# ---------------------------------------------------------
# PATIENT REGISTER
# ---------------------------------------------------------

@app.route("/api/patients/register", methods=["POST"])
def register_patient():

    data = request.get_json(silent=True) or {}

    name = str(data.get("name") or "").strip()
    email = normalize_email(data.get("email"))
    password = str(
        data.get("password") or DEFAULT_PASSWORD
    )

    if not name or not email:
        return fail("Name and email are required.")

    connection = get_connection()

    try:
        cursor = connection.cursor()

        existing = get_patient_by_email(
            cursor,
            email
        )

        if existing:
            return ok({
                "message": "Existing patient found.",
                "patient_id": existing["id"]
            })

        cursor.execute("""
            SELECT id
            FROM users
            WHERE email = ?
        """, (email,))

        if cursor.fetchone():
            return fail(
                "An account with this email already exists.",
                409
            )

        cursor.execute("""
            INSERT INTO patients
            (
                name,
                email,
                age,
                gender,
                phone,
                blood_group
            )
            VALUES (?, ?, ?, ?, ?, ?)
        """, (
            name,
            email,
            data.get("age"),
            data.get("gender"),
            data.get("phone"),
            data.get("blood_group")
        ))

        patient_id = cursor.lastrowid

        cursor.execute("""
            INSERT INTO users
            (
                name,
                email,
                password_hash,
                role,
                status
            )
            VALUES (?, ?, ?, 'Patient', 'Active')
        """, (
            name,
            email,
            hash_password(password)
        ))

        connection.commit()

        return ok({
            "message": "Patient created successfully.",
            "patient_id": patient_id
        }, 201)

    finally:
        connection.close()


# ---------------------------------------------------------
# PATIENT RECORDS
# ---------------------------------------------------------

@app.route(
    "/api/patients/<path:email>/records",
    methods=["GET"]
)
def get_patient_records(email):

    email = normalize_email(email)

    connection = get_connection()

    try:
        cursor = connection.cursor()

        patient = get_patient_by_email(
            cursor,
            email
        )

        if not patient:
            return fail(
                "Patient not found.",
                404
            )

        records = patient_records(
            cursor,
            patient["id"]
        )

        return ok({
            "patient": dict(patient),
            "records": records
        })

    finally:
        connection.close()


# ---------------------------------------------------------
# PATIENT PROFILE
# ---------------------------------------------------------

@app.route(
    "/api/patients/<path:email>",
    methods=["GET"]
)
def get_patient(email):

    connection = get_connection()

    try:
        cursor = connection.cursor()

        patient = get_patient_by_email(
            cursor,
            email
        )

        if not patient:
            return fail(
                "Patient not found.",
                404
            )

        return ok({
            "patient": dict(patient)
        })

    finally:
        connection.close()


# ---------------------------------------------------------
# CREATE HEALTH RECORD
# ---------------------------------------------------------

@app.route(
    "/api/health-records",
    methods=["POST"]
)
def create_health_record():

    data = request.get_json(silent=True) or {}

    email = normalize_email(
        data.get("patient_email")
    )

    problem = str(
        data.get("problem") or ""
    ).strip()

    if not email or not problem:
        return fail(
            "Patient email and problem are required."
        )

    status = str(
        data.get("status") or "current"
    ).lower().strip()

    if status not in ["current", "past"]:
        return fail(
            "Status must be current or past."
        )

    connection = get_connection()

    try:
        cursor = connection.cursor()

        patient = get_patient_by_email(
            cursor,
            email
        )

        if not patient:
            return fail(
                "Patient not found.",
                404
            )

        cursor.execute("""
            INSERT INTO health_records
            (
                patient_id,
                problem,
                symptoms,
                duration,
                severity,
                additional_details,
                diagnosis,
                treatment,
                medication,
                doctor_notes,
                status
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            patient["id"],
            problem,
            data.get("symptoms"),
            data.get("duration"),
            data.get("severity"),
            data.get("additional_details"),
            data.get("diagnosis"),
            data.get("treatment"),
            data.get("medication"),
            data.get("doctor_notes"),
            status
        ))

        record_id = cursor.lastrowid

        connection.commit()

        return ok({
            "message": "Health record created.",
            "record": record_dict(
                cursor,
                record_id
            )
        }, 201)

    finally:
        connection.close()


# ---------------------------------------------------------
# UPDATE CURRENT HEALTH RECORD
# ---------------------------------------------------------

@app.route(
    "/api/health-records/<int:record_id>",
    methods=["PUT"]
)
def update_health_record(record_id):

    data = request.get_json(silent=True) or {}

    allowed = [
        "problem",
        "symptoms",
        "duration",
        "severity",
        "additional_details",
        "diagnosis",
        "treatment",
        "medication",
        "doctor_notes",
        "status"
    ]

    connection = get_connection()

    try:
        cursor = connection.cursor()

        cursor.execute("""
            SELECT status
            FROM health_records
            WHERE id = ?
        """, (record_id,))

        record = cursor.fetchone()

        if not record:
            return fail(
                "Health record not found.",
                404
            )

        # Only CURRENT records can be edited
        if record["status"] != "current":
            return fail(
                "Only the current health issue can be edited.",
                403
            )

        updates = {}

        for field in allowed:

            if field not in data:
                continue

            value = data[field]

            if field == "status":
                value = str(
                    value or ""
                ).strip().lower()

                if value not in [
                    "current",
                    "past"
                ]:
                    return fail(
                        "Invalid record status."
                    )
            else:
                value = str(
                    value or ""
                ).strip()

            updates[field] = value

        if not updates:
            return fail(
                "No changes were provided."
            )

        set_clause = ", ".join(
            f"{field} = ?"
            for field in updates
        )

        cursor.execute(
            f"""
            UPDATE health_records
            SET {set_clause}
            WHERE id = ?
            """,
            (
                *updates.values(),
                record_id
            )
        )

        connection.commit()

        return ok({
            "message": "Health record updated.",
            "record": record_dict(
                cursor,
                record_id
            )
        })

    finally:
        connection.close()


# ---------------------------------------------------------
# DOCTOR NOTES
# ---------------------------------------------------------

@app.route(
    "/api/health-records/<int:record_id>/doctor-note",
    methods=["PUT"]
)
def doctor_note(record_id):

    data = request.get_json(silent=True) or {}

    connection = get_connection()

    try:
        cursor = connection.cursor()

        cursor.execute("""
            SELECT status
            FROM health_records
            WHERE id = ?
        """, (record_id,))

        record = cursor.fetchone()

        if not record:
            return fail(
                "Health record not found.",
                404
            )

        if record["status"] != "current":
            return fail(
                "Doctor notes can only be added to the current health issue.",
                403
            )

        cursor.execute("""
            UPDATE health_records
            SET
                diagnosis = ?,
                treatment = ?,
                medication = ?,
                doctor_notes = ?
            WHERE id = ?
        """, (
            str(data.get("diagnosis") or "").strip(),
            str(data.get("treatment") or "").strip(),
            str(data.get("medication") or "").strip(),
            str(data.get("doctor_notes") or "").strip(),
            record_id
        ))

        connection.commit()

        return ok({
            "message": "Doctor notes saved successfully.",
            "record": record_dict(
                cursor,
                record_id
            )
        })

    finally:
        connection.close()


# ---------------------------------------------------------
# ADMIN SEARCH
# ---------------------------------------------------------

@app.route(
    "/api/admin/patients/<path:email>",
    methods=["GET"]
)
def admin_search_patient(email):

    return get_patient_records(email)


# ---------------------------------------------------------
# ADMIN EDIT
# ---------------------------------------------------------

@app.route(
    "/api/admin/health-records/<int:record_id>",
    methods=["PUT"]
)
def admin_edit_record(record_id):

    return update_health_record(record_id)


# ---------------------------------------------------------
# ADMIN UPLOAD
# ---------------------------------------------------------

@app.route(
    "/api/admin/health-records/<int:record_id>/upload",
    methods=["POST"]
)
def upload_document(record_id):

    file = request.files.get("file")

    if not file or not file.filename:
        return fail(
            "Please select a file."
        )

    filename = secure_filename(
        file.filename
    )

    if not filename:
        return fail(
            "Invalid filename."
        )

    extension = ""

    if "." in filename:
        extension = filename.rsplit(
            ".",
            1
        )[1].lower()

    if extension not in ALLOWED_EXTENSIONS:
        return fail(
            "Only JPG, PNG, GIF, WEBP and PDF files are allowed."
        )

    connection = get_connection()

    try:
        cursor = connection.cursor()

        cursor.execute("""
            SELECT id, status
            FROM health_records
            WHERE id = ?
        """, (record_id,))

        record = cursor.fetchone()

        if not record:
            return fail(
                "Health record not found.",
                404
            )

        if record["status"] != "current":
            return fail(
                "Documents can only be uploaded to the current health issue.",
                403
            )

        stored_name = (
            f"{uuid4().hex}_{filename}"
        )

        destination = UPLOAD_DIR / stored_name

        file.save(destination)

        cursor.execute("""
            INSERT INTO documents
            (
                health_record_id,
                file_name,
                file_path,
                mime_type,
                file_size
            )
            VALUES (?, ?, ?, ?, ?)
        """, (
            record_id,
            filename,
            stored_name,
            file.mimetype or "application/octet-stream",
            destination.stat().st_size
        ))

        document_id = cursor.lastrowid

        connection.commit()

        return ok({
            "message": "Document uploaded successfully.",
            "document": {
                "id": document_id,
                "health_record_id": record_id,
                "file_name": filename,
                "url":
                    f"/api/documents/{document_id}/file"
            }
        }, 201)

    finally:
        connection.close()


# ---------------------------------------------------------
# SERVE DOCUMENT
# ---------------------------------------------------------

@app.route(
    "/api/documents/<int:document_id>/file",
    methods=["GET"]
)
def serve_document(document_id):

    connection = get_connection()

    try:
        cursor = connection.cursor()

        cursor.execute("""
            SELECT
                file_name,
                file_path
            FROM documents
            WHERE id = ?
        """, (document_id,))

        document = cursor.fetchone()

        if not document:
            return fail(
                "Document not found.",
                404
            )

        return send_from_directory(
            UPLOAD_DIR,
            document["file_path"],
            as_attachment=False,
            download_name=document["file_name"]
        )

    finally:
        connection.close()


# ---------------------------------------------------------
# ADMIN USERS
# ---------------------------------------------------------

@app.route("/api/admin/users")
def admin_users():

    connection = get_connection()

    try:
        cursor = connection.cursor()

        cursor.execute("""
            SELECT
                id,
                name,
                email,
                role,
                status,
                created_at
            FROM users
            ORDER BY created_at DESC
        """)

        return ok({
            "users": [
                dict(row)
                for row in cursor.fetchall()
            ]
        })

    finally:
        connection.close()


@app.route(
    "/api/admin/users/<int:user_id>/status",
    methods=["PUT"]
)
def admin_user_status(user_id):

    data = request.get_json(silent=True) or {}

    status = str(
        data.get("status") or ""
    ).strip().title()

    if status not in [
        "Active",
        "Inactive",
        "Pending"
    ]:
        return fail(
            "Invalid status."
        )

    connection = get_connection()

    try:
        cursor = connection.cursor()

        cursor.execute("""
            UPDATE users
            SET status = ?
            WHERE id = ?
        """, (
            status,
            user_id
        ))

        if cursor.rowcount == 0:
            return fail(
                "User not found.",
                404
            )

        connection.commit()

        return ok({
            "message": "User status updated."
        })

    finally:
        connection.close()


# ---------------------------------------------------------
# ADMIN STATS
# ---------------------------------------------------------

@app.route("/api/admin/stats")
def admin_stats():

    connection = get_connection()

    try:
        cursor = connection.cursor()

        def count(sql):
            cursor.execute(sql)
            return cursor.fetchone()["count"]

        return ok({
            "stats": {
                "total_users": count(
                    "SELECT COUNT(*) AS count FROM users"
                ),
                "patients": count(
                    """
                    SELECT COUNT(*) AS count
                    FROM users
                    WHERE role = 'Patient'
                    """
                ),
                "doctors": count(
                    """
                    SELECT COUNT(*) AS count
                    FROM users
                    WHERE role = 'Doctor'
                    """
                ),
                "active_users": count(
                    """
                    SELECT COUNT(*) AS count
                    FROM users
                    WHERE status = 'Active'
                    """
                ),
                "pending_users": count(
                    """
                    SELECT COUNT(*) AS count
                    FROM users
                    WHERE status = 'Pending'
                    """
                )
            }
        })

    finally:
        connection.close()


@app.errorhandler(413)
def too_large(_error):
    return fail(
        "Maximum file size is 10 MB.",
        413
    )


if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )