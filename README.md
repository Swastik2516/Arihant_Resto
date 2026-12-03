# Arihant Resto POS

Restaurant Management and Billing System — **Arihant Resto**

---

## Tech Stack

| Layer    | Technology                                        |
|----------|---------------------------------------------------|
| Frontend | Next.js 16 (App Router), TypeScript, Tailwind CSS |
| Backend  | Node.js, Express.js, TypeScript                   |
| Database | MongoDB Atlas with Mongoose                       |
| Icons    | Lucide React                                      |
| Charts   | Recharts                                          |

---

## Project Structure

```
Ayodhya-Restaurant-POS/
├── frontend/   # Next.js App Router (port 3000)
└── backend/    # Express.js API     (port 5000)
```

---

## Installation

### Prerequisites
- Node.js v18+
- npm v8+

### Backend

```powershell
cd backend
copy .env.example .env
# Fill in MONGO_URI, JWT_SECRET, MANAGER_NAME, MANAGER_USERNAME, MANAGER_PASSWORD
npm install
npm run seed:manager
```

### Frontend

```powershell
cd frontend
copy .env.example .env.local
npm install
```

---

## Running the Application

### Development

Open two PowerShell terminals:

**Terminal 1 — Backend:**
```powershell
cd backend
npm run dev
```
API: `http://localhost:5000`
Health check: `http://localhost:5000/api/health`

**Terminal 2 — Frontend:**
```powershell
cd frontend
npm run dev
```
App: `http://localhost:3000`

---

### Production Build

**Backend:**
```powershell
cd backend
npm run build
npm start
```

**Frontend:**
```powershell
cd frontend
npm run build
npm start
```

---

## API Endpoints

| Method | Endpoint          | Description              |
|--------|-------------------|--------------------------|
| GET    | /api/health       | Server + DB health check |
| POST   | /api/auth/login   | Manager login            |
| POST   | /api/auth/logout  | Manager logout           |
| GET    | /api/auth/me      | Authenticated session    |

---

## Backend Scripts

| Script                  | Purpose                              |
|-------------------------|--------------------------------------|
| `npm run dev`           | Start development server             |
| `npm run build`         | Compile TypeScript                   |
| `npm run start`         | Start production server              |
| `npm run seed:manager`  | Create initial manager account       |
| `npm run test:db`       | Test MongoDB connectivity            |
| `npm run test:auth`     | Run authentication unit tests        |
| `npm run test:auth:live`| Run live API authentication tests    |
