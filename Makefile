.PHONY: help setup dev backend frontend build clean

APP_DIR := asetsense-ai

help:
	@$(MAKE) -C $(APP_DIR) help

setup:
	@$(MAKE) -C $(APP_DIR) setup

dev:
	@$(MAKE) -C $(APP_DIR) dev

backend:
	@$(MAKE) -C $(APP_DIR) backend

frontend:
	@$(MAKE) -C $(APP_DIR) frontend

build:
	@$(MAKE) -C $(APP_DIR) build

clean:
	@$(MAKE) -C $(APP_DIR) clean
