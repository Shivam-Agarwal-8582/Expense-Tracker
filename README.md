# SpendWise — Personal Expense Tracker (Spring Boot + React + H2)

A complete full-stack Personal Expense Tracker built with **Java 21 / Spring Boot 3**, **H2 File-Based Persistent Database**, **Spring Security + JWT (HTTP-only Cookies + CSRF)**, and **React + Vite + Tailwind CSS**.

---

## Technology Stack

- **Frontend:** React.js, Vite, Tailwind CSS, React Router DOM, Axios, Recharts, Lucide React, React Hot Toast
- **Backend:** Java 21, Spring Boot 3.4.5, Spring Web, Spring Data JPA (Hibernate), Spring Security, Jakarta Validation, JJWT, OpenPDF, Apache Commons CSV
- **Database:** Embedded H2 Database (`jdbc:h2:file:./data/spendwise;AUTO_SERVER=TRUE`)

---

## Folder Structure

```text
expense-tracker/
├── backend/
│   ├── pom.xml
│   ├── .env.example
│   └── src/
│       ├── main/
│       │   ├── java/com/spendwise/
│       │   │   ├── config/          # SecurityConfig, MigrationRunner
│       │   │   ├── controller/      # Auth, Expense, Analytics, Budget, Category, Export, Health
│       │   │   ├── dto/             # Request/Response DTOs & ApiResponse wrapper
│       │   │   ├── entity/          # User, Expense, Budget, CategoryBudget, Category
│       │   │   ├── exception/       # ApiException & @RestControllerAdvice handler
│       │   │   ├── repository/      # Spring Data JPA repositories & JPQL aggregations
│       │   │   ├── security/        # JwtService, JwtAuthenticationFilter, CookieUtil, CSRF
│       │   │   ├── service/         # Business logic, analytics, OpenPDF/CSV exports, migration
│       │   │   └── SpendWiseApplication.java
│       │   └── resources/
│       │       ├── application.properties
│       │       ├── application-dev.properties
│       │       └── application-prod.properties
│       └── test/
│           └── java/com/spendwise/SpendWiseIntegrationTest.java
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── services/
│   │   └── utils/
│   ├── package.json
│   └── vite.config.js               # Proxies /api -> http://localhost:8080
├── migration/
│   ├── export-mongo.mjs             # Non-destructive MongoDB -> JSON/CSV exporter
│   └── README.md
└── README.md
```

---

## Database Configuration (H2 Persistent Storage)

- **Development (`application-dev.properties`):**
  - File-based H2 stored at `./data/spendwise` (`jdbc:h2:file:./data/spendwise;AUTO_SERVER=TRUE`)
  - Records persist across Spring Boot restarts
  - H2 Web Console enabled at `http://localhost:8080/h2-console`
- **Production (`application-prod.properties`):**
  - H2 Console disabled (`spring.h2.console.enabled=false`)
  - Secrets (`JWT_SECRET`) and `CLIENT_URL` injected via environment variables
  - Requires a persistent disk/volume if running file-based H2 in production

---

## Local Development Commands

### 1. Start Spring Boot Backend (`http://localhost:8080`)
```bash
cd backend
mvn spring-boot:run
```
*(If multiple JDKs are installed on macOS, ensure `JAVA_HOME` points to JDK 21+ — e.g. `JAVA_HOME=/opt/homebrew/opt/openjdk mvn spring-boot:run`.)*

- Health check: `http://localhost:8080/api/health`
- H2 Console (dev only): `http://localhost:8080/h2-console` (JDBC URL: `jdbc:h2:file:./data/spendwise;AUTO_SERVER=TRUE`, User: `sa`, Password: empty)

### 2. Start React Frontend (`http://localhost:5173`)
```bash
cd frontend
npm install
npm run dev
```
Vite automatically proxies all `/api` requests to `http://localhost:8080`.

### 3. Run Tests & Production Build
```bash
# Backend JUnit 5 + MockMvc integration tests
cd backend
mvn test

# Frontend production build (outputs to frontend/dist/)
cd frontend
npm run build
```

---

## REST API Endpoints

### Authentication (`/api/auth`)
- `GET /api/auth/csrf` — Initialize CSRF token cookie (`XSRF-TOKEN`)
- `POST /api/auth/register` — Register user & issue HTTP-only JWT cookie
- `POST /api/auth/login` — Authenticate user & issue HTTP-only JWT cookie
- `POST /api/auth/logout` — Clear authentication cookie
- `GET /api/auth/me` — Get currently authenticated user
- `POST /api/auth/forgot-password` — Generate time-limited password reset token
- `POST /api/auth/reset-password` — Reset password using token
- `PUT /api/auth/profile` — Update name, email, currency, theme
- `PUT /api/auth/change-password` — Change current password

### Expenses (`/api/expenses`)
- `POST /api/expenses` — Create expense (`BigDecimal`, `LocalDate`)
- `GET /api/expenses` — List/filter (`search`, `category`, `paymentMethod`, `startDate`, `endDate`, `month`, `year`, `sort`, `page`, `size`)
- `GET /api/expenses/{id}` — Get single expense (owner only)
- `PUT /api/expenses/{id}` — Update expense (owner only)
- `DELETE /api/expenses/{id}` — Delete expense (owner only)

### Analytics (`/api/analytics`)
- `GET /api/analytics/dashboard` — Today, week, month totals, highest expense, 4 chart datasets, recent transactions
- `GET /api/analytics/daily` — Daily totals for date range or month
- `GET /api/analytics/weekly` — Current week Mon–Sun breakdown
- `GET /api/analytics/monthly` — Monthly summary, category breakdown, daily chart, date groups
- `GET /api/analytics/yearly` — Annual summary, month-wise comparison with previous year, category analysis
- `GET /api/analytics/category` — Category breakdown for range/month/year

### Budgets (`/api/budgets`) & Categories (`/api/categories`)
- `POST /api/budgets`, `GET /api/budgets`, `PUT /api/budgets/{id}`, `DELETE /api/budgets/{id}`
- `POST /api/categories`, `GET /api/categories`, `PUT /api/categories/{id}`, `DELETE /api/categories/{id}`

### Exports (`/api/exports`)
- `GET /api/exports/expenses/csv` — Download filtered expenses CSV
- `GET /api/exports/monthly/pdf` — Download Monthly Report PDF
- `GET /api/exports/yearly/pdf` — Download Yearly Report PDF

---

## Optional MongoDB → H2 Migration
See [migration/README.md](./migration/README.md) to export existing MongoDB records non-destructively into JSON/CSV and import them into H2.
