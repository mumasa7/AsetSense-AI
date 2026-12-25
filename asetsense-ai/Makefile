.PHONY: help setup setup-backend setup-frontend dev backend frontend build clean

SHELL := /bin/bash
BACKEND_DIR := backend
FRONTEND_DIR := frontend
BACKEND_PORT := 8000
FRONTEND_PORT := 3000

help:
	@echo "Perintah AsetSense AI (macOS native, tanpa Docker):"
	@echo "  make setup     - Siapkan dependency backend (uv) & frontend (npm)"
	@echo "  make dev       - Jalankan backend + frontend paralel (Ctrl+C stop semua)"
	@echo "  make backend   - Jalankan hanya FastAPI backend (port $(BACKEND_PORT))"
	@echo "  make frontend  - Jalankan hanya Next.js frontend (port $(FRONTEND_PORT))"
	@echo "  make build     - Build produksi frontend Next.js"
	@echo "  make clean     - Hapus cache build frontend & DB SQLite lokal"

setup: setup-backend setup-frontend

setup-backend:
	@echo ">> Menyiapkan Python venv & dependency dengan uv..."
	cd $(BACKEND_DIR) && uv venv --allow-existing .venv && uv pip install --python .venv/bin/python -r requirements.txt

setup-frontend:
	@echo ">> Menyiapkan dependency Next.js dengan npm..."
	cd $(FRONTEND_DIR) && npm install --no-audit --no-fund

dev:
	@echo ">> Menjalankan AsetSense AI (Backend :$(BACKEND_PORT) + Frontend :$(FRONTEND_PORT))..."
	@echo ">> Tekan Ctrl+C untuk menghentikan seluruh service."
	@( \
		trap 'kill 0' SIGINT; \
		(cd $(BACKEND_DIR) && .venv/bin/uvicorn app.main:app --reload --port $(BACKEND_PORT)) & \
		(cd $(FRONTEND_DIR) && npm run dev -- -p $(FRONTEND_PORT)) & \
		wait \
	)

backend:
	cd $(BACKEND_DIR) && .venv/bin/uvicorn app.main:app --reload --port $(BACKEND_PORT)

frontend:
	cd $(FRONTEND_DIR) && npm run dev -- -p $(FRONTEND_PORT)

build:
	cd $(FRONTEND_DIR) && npm run build

clean:
	rm -rf $(FRONTEND_DIR)/.next $(BACKEND_DIR)/labsense_bmn.db
