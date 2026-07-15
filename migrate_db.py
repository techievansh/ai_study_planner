import sys
import os

backend_services = os.path.join(os.path.dirname(__file__), "Backend", "services")
sys.path.insert(0, backend_services)

try:
    from database import init_database
    init_database()
    print("[SUCCESS] Achievements and Events tables migrated successfully in study_planner.db!")
except Exception as e:
    print(f"[ERROR] Migration error: {e}")
