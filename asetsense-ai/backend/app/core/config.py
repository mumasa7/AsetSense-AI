import os

APP_NAME = "AsetSense AI — Manajemen Aset & BMN"
APP_VERSION = "1.0.0"

# Database configuration (zero-setup SQLite default; override with PostgreSQL URL in production)
BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SQLITE_DB_PATH = os.environ.get("SQLITE_DB_PATH", os.path.join(BASE_DIR, "labsense_bmn.db"))
DATABASE_URL = os.environ.get("DATABASE_URL", f"sqlite:///{SQLITE_DB_PATH}")

# Operational thresholds matching the paper (Eq. 1 & Eq. 2)
OPERATIONAL_HOURS_PER_WEEK = 40.0
IDLE_THRESHOLD = 55.0          # U_{k,t} < 55%  -> Idle
OPTIMAL_TARGET = 80.0          # Target optimal & Jalur B safety margin
OVERLOAD_THRESHOLD = 85.0      # U_{k,t} > 85%  -> Overload
PRIORITY_TRIGGER = 65.0        # P_{k,t} >= 65  -> Orchestrator intervention

# Priority Score weights: sum(w_i) = 1.00
W1_UNMET_DEMAND = 0.45         # D_{k,t}
W2_CONFLICT_RATE = 0.30        # K_{k,t}
W3_UNAVAILABILITY = 0.25       # (100 - A_{k,t})

CORS_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "*",
]
