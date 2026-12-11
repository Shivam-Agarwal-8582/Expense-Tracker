# SpendWise — Personal Expense Tracker

Full-stack expense tracker built with **Spring Boot 3 (Java 21)** + **React + Vite + Tailwind CSS**, using **H2 file-based database** and **JWT authentication (HTTP-only cookies)**.

---

## Quick Start

### Backend (port 8080)
```bash
cd backend
mvn spring-boot:run
```
- Health check: `http://localhost:8080/api/health`
- H2 Console (dev): `http://localhost:8080/h2-console` — JDBC: `jdbc:h2:file:./data/spendwise;AUTO_SERVER=TRUE`, user: `sa`, password: *(empty)*

### Frontend (port 5173)
```bash
cd frontend
npm install
npm run dev
```

Vite proxies `/api` requests to the backend automatically.

> **Note:** Mutating endpoints (`POST`/`PUT`/`DELETE`) require a CSRF token. Call `GET /api/auth/csrf` first, then send the `XSRF-TOKEN` cookie and `X-XSRF-TOKEN` header.

---

## Tech Stack

| Layer | Technologies |
|-------|--------------|
| **Frontend** | React, Vite, Tailwind CSS, React Router, Axios, Recharts |
| **Backend** | Java 21, Spring Boot 3, Spring Security, JPA/Hibernate, JJWT |
| **Database** | H2 (file-based, persists at `./data/spendwise`) |
| **Auth** | JWT in HTTP-only cookies + CSRF protection |

---

## Key Features

- 🔐 **Secure auth** — Register, login, logout, password reset, profile management
- 💰 **Expense tracking** — CRUD with categories, payment methods, date filtering, pagination
- 📊 **Analytics** — Dashboard, daily/weekly/monthly/yearly summaries, category breakdowns
- 🎯 **Budgets** — Set category budgets with alerts
- 📤 **Exports** — CSV (expenses), PDF (monthly/yearly reports)
- 🔄 **Migration** — Optional MongoDB → H2 import (see `migration/`)

---

## API Endpoints

| Area | Base Path | Key Endpoints |
|------|-----------|---------------|
| Auth | `/api/auth` | `POST /register`, `POST /login`, `POST /logout`, `GET /me`, `PUT /profile`, `PUT /change-password`, `POST /forgot-password`, `POST /reset-password` |
| Expenses | `/api/expenses` | `POST /`, `GET /`, `GET /{id}`, `PUT /{id}`, `DELETE /{id}` |
| Analytics | `/api/analytics` | `GET /dashboard`, `GET /daily`, `GET /weekly`, `GET /monthly`, `GET /yearly`, `GET /category` |
| Budgets | `/api/budgets` | `POST /`, `GET /`, `PUT /{id}`, `DELETE /{id}` |
| Categories | `/api/categories` | `POST /`, `GET /`, `PUT /{id}`, `DELETE /{id}` |
| Exports | `/api/exports` | `GET /expenses/csv`, `GET /monthly/pdf`, `GET /yearly/pdf` |
| Health | `/api/health` | `GET /` |

---

## Configuration

| Profile | File | Key Settings |
|---------|------|--------------|
| **Dev** | `backend/src/main/resources/application-dev.properties` | H2 console enabled, `CLIENT_URL=http://localhost:5173`, dev JWT secret |
| **Prod** | `backend/src/main/resources/application-prod.properties` | H2 console disabled, requires `JWT_SECRET`, `CLIENT_URL`, `SPRING_DATASOURCE_URL` env vars |

Copy `backend/.env.example` → `backend/.env` and `frontend/.env.example` → `frontend/.env` for local overrides.

---

## Testing & Build

```bash
# Backend tests
cd backend && mvn test

# Frontend production build (outputs to frontend/dist/)
cd frontend && npm run build
```