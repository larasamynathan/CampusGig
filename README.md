# CampusGig — Verified Student Freelance Marketplace

CampusGig is a full-stack MERN freelance marketplace built for verified college students and clients in India, featuring college verification, project workspaces, INR payment & commission tracking, student portfolios, Gemini AI assistants, Exam Mode, and comprehensive admin moderation.

## Problem Statement
College students often struggle to find beginner-friendly, flexible freelance work that respects academic exam schedules, while startups and local businesses lack a trustworthy way to discover verified student talent with transparent pricing and milestone-based deliverables.

## Key Features
- **Authentication & Verification:** JWT + HTTP-only cookie sessions, email OTP verification, college domain OTP verification, and private Cloudinary college ID upload with admin review.
- **Marketplace & Applications:** Searchable, filterable, paginated gig listings; saved gigs; structured proposals; shortlisting, rejecting, and contract creation.
- **Project Workspace & Deliverables:** Milestone/deliverable submissions via Cloudinary, revision limits & feedback history, completion tracking, and real-time notifications.
- **Payments & Analytics:** Modular payment provider (`mock` test mode and `razorpay`-ready signature/webhook verification), backend commission calculation (`PLATFORM_COMMISSION_PERCENT`), student earnings dashboard, and client spending analytics.
- **Portfolios & Reviews:** Student portfolio projects with Cloudinary thumbnails/screenshots, verified public student profiles, 1–5 star contract-tied reviews, and admin review moderation.
- **Gemini AI Studio:** Personalized gig recommendations, INR smart pricing estimates, scam/fraud risk analysis, client gig description drafting, non-fabricating proposal helper, skill improvement roadmap, and role-aware AI chat.
- **Exam Mode & Admin Suite:** Academic exam schedule protection (pauses new gig recommendations without cancelling active contracts, auto-expires after end date), user/gig/report moderation, platform announcements, configurable settings, financial monitoring, and immutable admin audit logs.

## User Roles
- **Student:** Build profile & portfolio, verify college identity, browse/apply for gigs, deliver projects, track earnings, use AI tools, and toggle Exam Mode.
- **Client:** Post & manage gigs, discover verified student portfolios, review applications, manage contracts & deliverables, pay via configured provider, and submit reviews.
- **Admin:** Monitor live platform KPIs, approve/reject student verifications, moderate users/gigs/reviews/reports, publish targeted announcements, configure platform settings, and inspect audit logs.

## Technology Stack
- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router v7, Recharts, Lucide React
- **Backend:** Node.js, Express 5, Mongoose 9, Helmet, Express Rate Limit, Express Validator
- **Database:** MongoDB Atlas
- **Cloud & Integrations:** Cloudinary (media & private docs), Nodemailer (Gmail SMTP), Google Gemini API (`@google/generative-ai`), Razorpay SDK (modular test/live-ready)

## System Architecture
- `client/` — Single Page Application (SPA) with lazy-loaded routes, `ErrorBoundary`, light/dark theme switcher, and Axios JWT interceptor.
- `server/` — RESTful Express API with centralized error handling, NoSQL injection sanitization, role-based middleware, and modular service layer (`authService`, `cloudinaryService`, `emailService`, `paymentService`, `aiService`, `auditService`).

## Project Folder Structure
```text
CampusGig/
├── client/                  # React + Vite + TypeScript frontend
│   ├── src/
│   │   ├── components/      # Reusable UI, layout, and marketplace components
│   │   ├── contexts/        # Auth, Theme, and Toast contexts
│   │   ├── pages/           # Public, Student, Client, and Admin pages
│   │   ├── services/        # Axios API client
│   │   └── types/           # Shared TypeScript interfaces
│   └── vercel.json          # SPA routing configuration for Vercel
├── server/                  # Node.js + Express + Mongoose backend
│   ├── config/              # MongoDB connection & graceful disconnect
│   ├── controllers/         # Route handlers across all phases
│   ├── middleware/          # Auth, RBAC, Multer upload, Sanitize, Validation
│   ├── models/              # Mongoose schemas & indexes
│   ├── routes/              # Express API routers
│   ├── services/            # AI, Cloudinary, Email, Payment & Audit services
│   └── tests/               # Automated backend test suites (Phases 3–10)
├── render.yaml              # Render deployment blueprint for backend
└── README.md
```

## Installation & Environment Setup

### 1. Clone and install dependencies
```bash
# Backend
cd server
npm install

# Frontend
cd ../client
npm install
```

### 2. Configure Environment Variables
Copy `server/.env.example` to `server/.env` and `client/.env.example` to `client/.env.local`, then fill in real values (never commit `.env` files):

**Backend (`server/.env`)**:
- `NODE_ENV`, `PORT`, `CLIENT_URL`
- `MONGO_URI`
- `JWT_SECRET`, `JWT_EXPIRES_IN`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `FROM_EMAIL`, `FROM_NAME`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- `GEMINI_API_KEY`
- `PAYMENT_PROVIDER` (`mock` or `razorpay`), `PLATFORM_COMMISSION_PERCENT`
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` (when `PAYMENT_PROVIDER=razorpay`)

**Frontend (`client/.env.local`)**:
- `VITE_API_URL` (e.g. `http://localhost:5000/api` locally, or your deployed Render URL + `/api`)

## Local Development Commands
```powershell
# Terminal 1 — Backend API (http://localhost:5000)
Set-Location server; npm run dev

# Terminal 2 — Frontend App (http://localhost:5173)
Set-Location client; npm run dev
```

### Testing & Build Verification
```powershell
# Run all backend test suites
Set-Location server; npm test

# Lint and build frontend
Set-Location client; npm run lint; npm run build
```

## API Overview
- `/api/health` — Service & database health check
- `/api/auth` — Register, OTP verification, login, logout, password reset
- `/api/profiles`, `/api/verification`, `/api/availability` — Profiles, college ID/email verification, Exam Mode
- `/api/gigs`, `/api/saved-gigs`, `/api/applications` — Gig marketplace & applications
- `/api/contracts`, `/api/deliverables`, `/api/notifications` — Workspaces, deliverables & notifications
- `/api/payments` — Mock/Razorpay orders, verification, webhooks, earnings & client analytics
- `/api/portfolio`, `/api/reviews` — Student portfolios, client reviews & moderation
- `/api/ai`, `/api/reports`, `/api/admin` — Gemini AI tools, safety reports, admin moderation, settings & audit logs

## Deployment
- **Frontend (Vercel):** Set root directory to `client`, build command `npm run build`, output `dist`, and configure `VITE_API_URL`. `client/vercel.json` handles SPA route rewrites.
- **Backend (Render):** Use `render.yaml` (`rootDir: server`, `healthCheckPath: /api/health`) and configure all secret environment variables in the Render dashboard. Set `CLIENT_URL` to your deployed Vercel URL.
- **Database (MongoDB Atlas):** Configure network access and a least-privilege database user.

## Future Enhancements
- Real-time WebSocket messaging/chat inside project workspaces.
- Live Razorpay Route/Marketplace settlement integration once merchant onboarding is completed.
- Automated Playwright/Vitest browser E2E suite in CI.
