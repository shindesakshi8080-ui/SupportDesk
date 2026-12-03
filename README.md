# SupportDesk

SupportDesk is an internship project for exploring a support-desk application. The repository currently contains existing source code under `src/` and project notes under `docs/`, alongside the monorepo directory placeholders below.

## Repository structure

- `apps/api/` — reserved for the API application.
- `apps/web/` — reserved for the web application.
- `apps/mobile/` — reserved for the mobile application.
- `agents/` — reserved for agent-related project resources.
- `automation/n8n/` — reserved for n8n automation resources.
- `postman/` — reserved for API request collections and related files.
- `infra/` — reserved for infrastructure configuration.
- `docs/` — project documentation, including the existing prompt journal.
- `.github/workflows/` — reserved for GitHub Actions workflows.
- `src/` — existing project source; preserved as-is.

## Current setup status

The monorepo folders are organizational placeholders; no new API, web, mobile, or infrastructure implementations are included. Existing source files, package manifests, and documentation are preserved. No dependencies were installed as part of this setup. The current `package.json` still contains its existing placeholder test script.

## Docker Containerization

### Architecture
- Backend: Node.js/Express on port 3000
- Frontend: React/Vite served by Nginx on port 8080
- Database: Existing PostgreSQL container supportdesk-db

### Prerequisites
- Docker Desktop and Docker Compose
- Existing PostgreSQL container named supportdesk-db

### Environment
Copy .env.example to .env. Configure DATABASE_URL, DATABASE_URL_DOCKER and JWT_SECRET. Keep credentials and API keys private. Never commit .env.

### Build and Run
    docker compose up -d --build
    docker compose ps

### Verify
    Invoke-RestMethod http://localhost:3000/health
    (Invoke-WebRequest -UseBasicParsing http://localhost:8080).StatusCode

### Logs and Stop
    docker compose logs --tail=30 backend
    docker compose down

docker compose down does not remove the separately managed PostgreSQL container or its data.

### Docker Files
- Dockerfile: Backend multi-stage production build
- .dockerignore: Backend build exclusions
- apps/web/Dockerfile: Frontend multi-stage production build
- apps/web/nginx.conf: Nginx configuration
- apps/web/.dockerignore: Frontend build exclusions
- compose.yaml: Backend and frontend services
