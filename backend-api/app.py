# backend-api/app.py - Standardized API for Face Detection

import os
import sys
import shutil
import base64
import pickle
from datetime import datetime, timedelta
from typing import Optional, List  # noqa: F401
from fastapi import FastAPI, HTTPException, Header, Query, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
import firebase_admin
from firebase_admin import credentials, firestore

# Add backend directory to path for PostgreSQL models
BACKEND_DIR = r"d:\main_project\backend"
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

# PostgreSQL imports
try:
    from database import get_db_session
    from models import Employee as EmployeeModel

    POSTGRES_AVAILABLE = True
    print("✅ PostgreSQL connection available")
except ImportError as e:
    POSTGRES_AVAILABLE = False
    print(f"⚠️ PostgreSQL not available: {e}")

# Optional imports for face registration (may not be installed in all environments)
try:
    import cv2
    import numpy as np
    import faiss
    from insightface.app import FaceAnalysis

    FACE_REGISTRATION_AVAILABLE = True
except ImportError:
    FACE_REGISTRATION_AVAILABLE = False
    print(
        "Warning: Face registration libraries not available. Photo uploads will be stored but not processed."
    )

# Initialize FastAPI
app = FastAPI(title="Face Attendance API", version="1.1.0")

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Firebase Initialization
if not firebase_admin._apps:
    try:
        # Try to use credentials if provided, else ADC
        cred_path = os.getenv("GOOGLE_APPLICATION_CREDENTIALS")
        if cred_path and os.path.exists(cred_path):
            cred = credentials.Certificate(cred_path)
            firebase_admin.initialize_app(cred)
        else:
            firebase_admin.initialize_app()
        print("Firebase initialized successfully")
    except Exception as e:
        print(f"Firebase init failed: {e}")


def get_db():
    return firestore.client()


# Static Files
LOGS_DIR = r"d:\face_detection\logs"
if os.path.exists(LOGS_DIR):
    app.mount("/logs", StaticFiles(directory=LOGS_DIR), name="logs")

# API Key Auth
API_KEY = os.getenv("API_KEY", "your-secret-key-change-in-production")


async def verify_api_key(x_api_key: str = Header(None)):
    if x_api_key != API_KEY:
        raise HTTPException(status_code=401, detail="Invalid API Key")


# ========== ENDPOINTS ==========


@app.get("/")
def read_root():
    return {"status": "online", "service": "Face Attendance API"}


@app.get("/api/attendance/{date}")
def get_attendance(date: str):
    try:
        db = get_db()
        # Optimize: Query by date field instead of listing all
        docs = db.collection("attendance").where("date", "==", date).stream()

        records = []
        for doc in docs:
            data = doc.to_dict()
            records.append(
                {
                    "id": doc.id,
                    "employee_id": doc.id.split("_", 1)[1]
                    if "_" in doc.id
                    else data.get("employee_id"),
                    "employee_name": data.get("employee_name", "Unknown"),
                    "status": data.get("status", "absent"),
                    "first_seen": data.get("first_seen"),
                    "checkout_time": data.get("last_seen"),
                    "total_hours": data.get("total_hours", 0),
                    "is_late": data.get("is_late", False),
                    "late_by_minutes": data.get("late_by_minutes", 0),
                    "detection_count": data.get("detection_count", 0),
                    "updated_at": data.get("updated_at") or data.get("first_seen"),
                }
            )
        return {"success": True, "count": len(records), "data": records}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/attendance/range")
async def get_attendance_range(
    start_date: str = Query(..., description="Start Date (YYYY-MM-DD)"),
    end_date: str = Query(..., description="End Date (YYYY-MM-DD)"),
):
    try:
        db = get_db()
        print(
            f"DEBUG: Range Query Called with start_date='{start_date}', end_date='{end_date}'"
        )
        docs = list(db.collection("attendance").stream())
        print(f"DEBUG: Scanned {len(docs)} docs total from Firestore")

        records = []
        for doc in docs:
            data = doc.to_dict()
            db_date = data.get("date")

            # Robust date string extraction
            if hasattr(db_date, "strftime"):
                # Handle datetime object
                rec_date = db_date.strftime("%Y-%m-%d")
            elif isinstance(db_date, str):
                # Handle string (might have time)
                rec_date = db_date.split(" ")[0].split("T")[0].strip()
            else:
                # Fallback to ID-based date extraction
                rec_date = doc.id.split("_")[0].strip()

            is_match = start_date <= rec_date <= end_date

            if is_match:
                emp_id = data.get("employee_id")
                if not emp_id and "_" in doc.id:
                    emp_id = doc.id.split("_", 1)[1]

                records.append(
                    {
                        "id": doc.id,
                        "employee_id": str(emp_id),
                        "employee_name": data.get("employee_name", "Unknown"),
                        "date": rec_date,
                        "status": data.get("status", "absent"),
                        "first_seen": data.get("first_seen"),
                        "checkout_time": data.get("last_seen"),
                        "total_hours": data.get("total_hours", 0),
                        "is_late": data.get("is_late", False),
                        "late_by_minutes": data.get("late_by_minutes", 0),
                        "detection_count": data.get("detection_count", 0),
                        "updated_at": data.get("updated_at") or data.get("first_seen"),
                    }
                )

        all_ids = [doc.id for doc in docs]
        project_id = firebase_admin.get_app().project_id
        print(f"DEBUG: Returning {len(records)} records. Project: {project_id}")
        return {
            "success": True,
            "count": len(records),
            "project_id": project_id,
            "scanned": len(docs),
            "all_ids": all_ids,
            "data": records,
        }
    except Exception as e:
        print(f"Error in range query: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/attendance/stats/{date}")
def get_attendance_stats(date: str):
    try:
        db = get_db()
        emp_docs = list(db.collection("employees").stream())
        total_employees = len(emp_docs)

        att_docs = list(db.collection("attendance").stream())
        present = 0
        late = 0

        for doc in att_docs:
            if doc.id.startswith(f"{date}_"):
                data = doc.to_dict()
                status = data.get("status", "").lower()
                if status == "present":
                    present += 1
                elif status == "late":
                    late += 1
                    present += 1

        return {
            "success": True,
            "data": {
                "total_employees": total_employees,
                "present": present,
                "absent": max(0, total_employees - present),
                "late": late,
            },
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/employees")
async def get_employees():
    try:
        db = get_db()
        docs = db.collection("employees").stream()
        employees = []
        for doc in docs:
            data = doc.to_dict()
            if "face_encoding" in data:
                del data["face_encoding"]
            employees.append({"id": doc.id, **data})
        return {"success": True, "data": employees, "count": len(employees)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Employee request model
class EmployeeCreate(BaseModel):
    employee_id: str
    name: str
    department: Optional[str] = "General"
    designation: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    is_active: Optional[bool] = True


# Paths for face registration
EMPLOYEES_DIR = r"d:\main_project\employees"
MODELS_DIR = r"d:\main_project\backend\models"
FAISS_INDEX_PATH = os.path.join(MODELS_DIR, "face_embeddings.index")
NAMES_MAP_PATH = os.path.join(MODELS_DIR, "names.pkl")

# Initialize face analysis model lazily
_face_app = None


def get_face_app():
    global _face_app
    if _face_app is None and FACE_REGISTRATION_AVAILABLE:
        _face_app = FaceAnalysis(name="buffalo_l", providers=["CPUExecutionProvider"])
        _face_app.prepare(ctx_id=0, det_size=(640, 640))
    return _face_app


def add_face_to_index(image_path: str, employee_name: str):
    """Add a single face to the existing FAISS index without full retraining."""
    if not FACE_REGISTRATION_AVAILABLE:
        print("Face registration not available")
        return False

    try:
        face_app = get_face_app()
        if face_app is None:
            return False

        # Read image
        img = cv2.imread(image_path)
        if img is None:
            print(f"Failed to read image: {image_path}")
            return False

        # Get face embedding
        faces = face_app.get(img)
        if len(faces) == 0:
            print(f"No face found in image: {image_path}")
            return False

        # Take the largest face
        face = sorted(faces, key=lambda x: x.bbox[2] * x.bbox[3])[-1]
        embedding = face.normed_embedding.astype("float32")

        # Load existing index and names
        if os.path.exists(FAISS_INDEX_PATH) and os.path.exists(NAMES_MAP_PATH):
            index = faiss.read_index(FAISS_INDEX_PATH)
            with open(NAMES_MAP_PATH, "rb") as f:
                names = pickle.load(f)
        else:
            # Create new index
            index = faiss.IndexFlatL2(512)
            names = {}

        # Add new embedding
        next_id = max(names.keys()) + 1 if names else 0
        index.add(embedding.reshape(1, -1))
        names[next_id] = employee_name

        # Save updated index and names
        faiss.write_index(index, FAISS_INDEX_PATH)
        with open(NAMES_MAP_PATH, "wb") as f:
            pickle.dump(names, f)

        print(f"✅ Added {employee_name} to face index (ID: {next_id})")
        return True

    except Exception as e:
        print(f"Error adding face to index: {e}")
        return False


@app.post("/api/employees")
async def create_employee(employee: EmployeeCreate):
    """Create a new employee in both Firestore and PostgreSQL."""
    try:
        db = get_db()

        # Check if employee_id already exists in Firestore
        existing = db.collection("employees").document(employee.employee_id).get()
        if existing.exists:
            raise HTTPException(status_code=400, detail="Employee ID already exists")

        # Create employee document for Firestore
        employee_data = {
            "employee_id": employee.employee_id,
            "name": employee.name,
            "department": employee.department,
            "designation": employee.designation,
            "phone": employee.phone,
            "email": employee.email,
            "is_active": employee.is_active,
            "created_at": datetime.now().isoformat(),
            "updated_at": datetime.now().isoformat(),
        }

        # Save to Firestore
        db.collection("employees").document(employee.employee_id).set(employee_data)
        print(f"✅ Employee {employee.employee_id} saved to Firestore")

        # Save to PostgreSQL (for backend detection system)
        postgres_saved = False
        if POSTGRES_AVAILABLE:
            try:
                with get_db_session() as session:
                    # Check if already exists in PostgreSQL
                    existing_pg = (
                        session.query(EmployeeModel)
                        .filter(EmployeeModel.employee_id == employee.employee_id)
                        .first()
                    )

                    if not existing_pg:
                        emp_folder = os.path.join(
                            EMPLOYEES_DIR, f"{employee.employee_id}_{employee.name}"
                        )
                        new_employee = EmployeeModel(
                            employee_id=employee.employee_id,
                            name=employee.name,
                            department=employee.department or "General",
                            designation=employee.designation,
                            phone=employee.phone,
                            email=employee.email,
                            photo_folder=emp_folder,
                            is_active=employee.is_active
                            if employee.is_active is not None
                            else True,
                        )
                        session.add(new_employee)
                        postgres_saved = True
                        print(f"✅ Employee {employee.employee_id} saved to PostgreSQL")
                    else:
                        print(
                            f"ℹ️ Employee {employee.employee_id} already exists in PostgreSQL"
                        )
                        postgres_saved = True
            except Exception as pg_error:
                print(
                    f"⚠️ PostgreSQL save failed (Firestore save succeeded): {pg_error}"
                )

        # Create employee folder for photos
        emp_folder = os.path.join(
            EMPLOYEES_DIR, f"{employee.employee_id}_{employee.name}"
        )
        os.makedirs(emp_folder, exist_ok=True)

        return {
            "success": True,
            "message": "Employee created",
            "data": employee_data,
            "postgres_synced": postgres_saved,
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.put("/api/employees/{employee_id}")
async def update_employee(employee_id: str, employee: EmployeeCreate):
    """Update an existing employee in both Firestore and PostgreSQL."""
    try:
        db = get_db()

        # Check if employee exists in Firestore
        doc_ref = db.collection("employees").document(employee_id)
        if not doc_ref.get().exists:
            raise HTTPException(status_code=404, detail="Employee not found")

        # Update employee document in Firestore
        update_data = {
            "name": employee.name,
            "department": employee.department,
            "designation": employee.designation,
            "phone": employee.phone,
            "email": employee.email,
            "is_active": employee.is_active,
            "updated_at": datetime.now().isoformat(),
        }

        doc_ref.update(update_data)
        print(f"✅ Employee {employee_id} updated in Firestore")

        # Update in PostgreSQL
        postgres_updated = False
        if POSTGRES_AVAILABLE:
            try:
                with get_db_session() as session:
                    existing_pg = (
                        session.query(EmployeeModel)
                        .filter(EmployeeModel.employee_id == employee_id)
                        .first()
                    )

                    if existing_pg:
                        existing_pg.name = employee.name
                        existing_pg.department = employee.department or "General"
                        existing_pg.designation = employee.designation
                        existing_pg.phone = employee.phone
                        existing_pg.email = employee.email
                        existing_pg.is_active = (
                            employee.is_active
                            if employee.is_active is not None
                            else True
                        )
                        postgres_updated = True
                        print(f"✅ Employee {employee_id} updated in PostgreSQL")
                    else:
                        # Employee doesn't exist in PostgreSQL, create it
                        emp_folder = os.path.join(
                            EMPLOYEES_DIR, f"{employee_id}_{employee.name}"
                        )
                        new_employee = EmployeeModel(
                            employee_id=employee_id,
                            name=employee.name,
                            department=employee.department or "General",
                            designation=employee.designation,
                            phone=employee.phone,
                            email=employee.email,
                            photo_folder=emp_folder,
                            is_active=employee.is_active
                            if employee.is_active is not None
                            else True,
                        )
                        session.add(new_employee)
                        postgres_updated = True
                        print(
                            f"✅ Employee {employee_id} created in PostgreSQL (was missing)"
                        )
            except Exception as pg_error:
                print(f"⚠️ PostgreSQL update failed: {pg_error}")

        return {
            "success": True,
            "message": "Employee updated",
            "postgres_synced": postgres_updated,
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.delete("/api/employees/{employee_id}")
async def delete_employee(employee_id: str):
    """Delete an employee from both Firestore and PostgreSQL, including their photos."""
    try:
        db = get_db()

        # Check if employee exists in Firestore
        doc_ref = db.collection("employees").document(employee_id)
        doc = doc_ref.get()
        if not doc.exists:
            raise HTTPException(status_code=404, detail="Employee not found")

        employee_data = doc.to_dict()

        # Delete employee folder if exists
        emp_folder = os.path.join(
            EMPLOYEES_DIR, f"{employee_id}_{employee_data.get('name', '')}"
        )
        if os.path.exists(emp_folder):
            shutil.rmtree(emp_folder)

        # Also try without name (in case folder name format is different)
        if os.path.exists(EMPLOYEES_DIR):
            for folder in os.listdir(EMPLOYEES_DIR):
                if folder.startswith(f"{employee_id}_"):
                    shutil.rmtree(os.path.join(EMPLOYEES_DIR, folder))
                    break

        # Delete from Firestore
        doc_ref.delete()
        print(f"✅ Employee {employee_id} deleted from Firestore")

        # Delete from PostgreSQL
        postgres_deleted = False
        if POSTGRES_AVAILABLE:
            try:
                with get_db_session() as session:
                    existing_pg = (
                        session.query(EmployeeModel)
                        .filter(EmployeeModel.employee_id == employee_id)
                        .first()
                    )

                    if existing_pg:
                        session.delete(existing_pg)
                        postgres_deleted = True
                        print(f"✅ Employee {employee_id} deleted from PostgreSQL")
            except Exception as pg_error:
                print(f"⚠️ PostgreSQL delete failed: {pg_error}")

        # Note: We don't remove from FAISS index as it would require rebuilding
        # The system will simply not match this person anymore once photos are gone

        return {
            "success": True,
            "message": "Employee deleted",
            "postgres_synced": postgres_deleted,
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/employees/{employee_id}/photos")
async def upload_employee_photo(employee_id: str, file: UploadFile = File(...)):
    """Upload a photo for an employee and register their face."""
    try:
        db = get_db()

        # Check if employee exists
        doc = db.collection("employees").document(employee_id).get()
        if not doc.exists:
            raise HTTPException(status_code=404, detail="Employee not found")

        employee_data = doc.to_dict()
        employee_name = employee_data.get("name", "Unknown")

        # Create employee folder if not exists
        emp_folder = os.path.join(EMPLOYEES_DIR, f"{employee_id}_{employee_name}")
        os.makedirs(emp_folder, exist_ok=True)

        # Save the uploaded file
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        file_ext = os.path.splitext(file.filename)[1] or ".jpg"
        filename = f"{timestamp}{file_ext}"
        file_path = os.path.join(emp_folder, filename)

        contents = await file.read()
        with open(file_path, "wb") as f:
            f.write(contents)

        # Add face to FAISS index for immediate recognition
        face_registered = add_face_to_index(file_path, employee_name)

        return {
            "success": True,
            "message": "Photo uploaded"
            + (" and face registered" if face_registered else ""),
            "file_path": file_path,
            "face_registered": face_registered,
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/trends/week")
def get_trends_week():
    try:
        db = get_db()
        today = datetime.now().date()
        emp_count = len(list(db.collection("employees").stream()))

        result = []
        for i in range(6, -1, -1):
            d = today - timedelta(days=i)
            d_str = d.strftime("%Y-%m-%d")

            present = 0
            late = 0
            for doc in db.collection("attendance").stream():
                if doc.id.startswith(f"{d_str}_"):
                    data = doc.to_dict()
                    status = data.get("status", "").lower()
                    if status == "late":
                        late += 1
                    elif status == "present":
                        present += 1

            result.append(
                {
                    "date": d.strftime("%b %d"),
                    "present": present,
                    "late": late,
                    "absent": max(0, emp_count - (present + late)),
                }
            )
        return {"success": True, "data": result}
    except Exception as e:  # noqa: F841
        return {"success": True, "data": []}


@app.get("/api/employees/{employee_id}/attendance")
async def get_employee_attendance(employee_id: str):
    try:
        db = get_db()
        # Fetch directly from attendance collection
        # Note: In Firestore layout, attendance records are flat "YYYY-MM-DD_EMP001" or similar
        # We need to query where employee_id == employee_id
        docs = (
            db.collection("attendance").where("employee_id", "==", employee_id).stream()
        )
        records = [doc.to_dict() for doc in docs]
        # Sort by date desc
        records.sort(key=lambda x: x.get("date", ""), reverse=True)
        return records
    except Exception as e:
        print(f"Error fetching employee attendance: {e}")
        return []


@app.get("/api/cameras")
def get_cameras():
    try:
        db = get_db()
        # Try to get from system/cameras or camera_status collection
        # Based on backend/app.py it reads system/cameras or camera_status
        # Let's try camera_status collection which is more likely in this cloud setup
        docs = db.collection("camera_status").stream()
        # Frontend EXPECTS AN ARRAY, not a Dict
        cameras_list = [doc.to_dict() for doc in docs]

        # If empty, return default mock for UI testing if needed, or structured empty
        if not cameras_list:
            # Fallback to system/cameras if camera_status is empty
            doc = db.collection("system").document("cameras").get()
            if doc.exists:
                # If system/cameras returns a dict of cameras, we need to convert values to list
                data = doc.to_dict()
                if isinstance(data, dict):
                    # Likely mapping id -> camera_obj
                    return list(data.values())

        return cameras_list
    except Exception as e:
        print(f"Error fetching cameras: {e}")
        return []


@app.get("/api/unknown")
def get_unknowns(limit: int = 50):
    try:
        db = get_db()
        docs = (
            db.collection("unknown_faces")
            .order_by("timestamp", direction=firestore.Query.DESCENDING)
            .limit(limit)
            .stream()
        )
        # Inject ID so frontend doesn't crash
        return [{"id": doc.id, **doc.to_dict()} for doc in docs]
    except Exception as e:
        print(f"Error fetching unknowns: {e}")
        return []


@app.put("/api/unknown/{id}/ignore")
def ignore_unknown_face(id: str):
    try:
        db = get_db()
        db.collection("unknown_faces").document(id).update({"ignored": True})
        return {"success": True, "message": "Face ignored"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.put("/api/unknown/{id}/processed")
async def mark_unknown_processed(id: str, request: dict):
    try:
        db = get_db()
        employee_id = request.get("employee_id")
        db.collection("unknown_faces").document(id).update(
            {"processed": True, "assigned_to": employee_id}
        )
        return {"success": True, "message": "Marked as processed"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/alerts")
def get_alerts(limit: int = 50):
    try:
        db = get_db()
        docs = (
            db.collection("alerts")
            .order_by("created_at", direction=firestore.Query.DESCENDING)
            .limit(limit)
            .stream()
        )
        # Inject ID
        return [{"id": doc.id, **doc.to_dict()} for doc in docs]
    except Exception as e:
        print(f"Error fetching alerts: {e}")
        return []


@app.put("/api/alerts/{id}/resolve")
def resolve_alert(id: str):
    try:
        db = get_db()
        db.collection("alerts").document(id).update({"status": "resolved"})
        return {"success": True, "message": "Alert resolved"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.delete("/api/alerts/{id}")
def delete_alert(id: str):
    try:
        db = get_db()
        db.collection("alerts").document(id).delete()
        return {"success": True, "message": "Alert deleted"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/settings")
def get_settings():
    try:
        db = get_db()
        doc = db.collection("system").document("settings").get()
        if doc.exists:
            return doc.to_dict()
        return {
            "cull_distance": 0.6,
            "min_face_size": 20,
            "detection_interval": 0.5,
            "snapshot_quality": 80,
        }
    except Exception as e:
        print(f"Error fetching settings: {e}")
        return {}


@app.get("/health")
def health():
    return {"status": "healthy", "timestamp": datetime.now().isoformat()}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8001)
