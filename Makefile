SHELL := /bin/sh

.PHONY: up down logs build typecheck

up:
	docker compose up --build

down:
	docker compose down

logs:
	docker compose logs -f

build:
	npm run build

typecheck:
	npm run typecheck
