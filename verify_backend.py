import sys
import os

# Ensure the current directory is in the python path
sys.path.append(os.getcwd())

print("Attempting to import backend.app.main...")

try:
    from backend.app.main import app
    print("SUCCESS: backend.app.main imported successfully.")
except Exception as e:
    print(f"ERROR: Failed to import backend.app.main.\nException: {e}")
    import traceback
    traceback.print_exc()
