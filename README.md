# SpendWise — Personal Expense Tracker

A modern full-stack **MERN + Capacitor Android** personal finance application to track daily expenses, analyze monthly/yearly spending, manage budgets, and export reports.

---

## Tech Stack

- **Frontend:** React (Vite), Tailwind CSS, React Router, Axios, Recharts, Lucide React
- **Backend:** Node.js, Express.js, MongoDB, Mongoose, JWT (HTTP-only cookies + native Bearer support)
- **Mobile:** Capacitor (`com.spendwise.app`) for Android

---

## Key Features

- **Authentication:** Sign up, login, logout, forgot/reset password, and strict per-user data isolation.
- **Dashboard:** Monthly, weekly, and today's spending totals, interactive Recharts graphs, and recent transactions.
- **Expense Tracking:** Add, edit, and delete expenses for any date with predefined & custom categories and payment methods.
- **History & Calendar:** Date-wise grouped history with daily totals, search/filter/sort, and an interactive spending calendar.
- **Reports & Exports:** Dynamic monthly and yearly reports with year-over-year comparisons, CSV export, and PDF reports.
- **Budgets & Themes:** Overall and category-wise monthly budgets with warnings, Light/Dark mode, and multi-currency support (default `INR ₹`).
- **Android Ready:** Mobile bottom navigation, offline draft queue, haptic feedback, back-button handling, and native file sharing.

---

## Project Structure

```text
expense-tracker/
├── backend/                 # Express.js REST API & MongoDB models
├── frontend/                # React + Vite web app
│   └── android/             # Capacitor Android native project
└── ANDROID_BUILD_GUIDE.md   # Android APK / Play Store AAB build guide
```

---

## Run Locally

### 1. Prerequisites
- Node.js 18+
- MongoDB (local instance or MongoDB Atlas URI)

### 2. Backend Setup
```bash
cd backend
npm install
cp .env.example .env   # Update MONGO_URI and JWT_SECRET if needed
npm run dev
```
Backend runs at `http://localhost:5001`.

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Frontend runs at `http://localhost:5173` (requests to `/api` are proxied to `http://localhost:5001`).

---

## Deploy to Vercel

Deploy `backend/` and `frontend/` as two separate Vercel projects using a **MongoDB Atlas** database:
1. **Backend Project:** Root Directory `backend`, set `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRE=7d`, and `CLIENT_URL` (your Vercel frontend URL).
2. **Frontend Project:** Root Directory `frontend`, Framework `Vite`, set `VITE_API_URL=https://your-backend.vercel.app/api`.

---

## Build Android App

See [ANDROID_BUILD_GUIDE.md](./ANDROID_BUILD_GUIDE.md) for complete setup, keystore signing, APK, and Google Play AAB instructions.

```bash
cd frontend
npm run build
npx cap sync android
npx cap open android
```
