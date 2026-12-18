# 🎓 CampusGig —An AI powered Freelance platform for College Students

A full-stack MERN freelance marketplace that connects verified college students with clients, startups and local businesses. It covers the whole flow: gig posting, proposals, milestone-based contracts, INR payments, portfolios, reviews, and AI-powered assistance, all moderated by an admin suite.

🔗 **Live Demo:** [campus-gig-blue.vercel.app](https://campus-gig-blue.vercel.app/)

## 📌 Overview

College students struggle to find beginner-friendly, flexible freelance work that respects their exam schedules, while startups and local businesses lack a trustworthy way to find verified student talent with transparent pricing. CampusGig solves both problems with college verification, milestone-based deliverables, commission-transparent payments and an Exam Mode that protects students during exams.

## ✨ Features

### 👨‍🎓 Student Module
- Profile and portfolio builder with Cloudinary thumbnails and screenshots
- College verification via email OTP, college domain OTP and private ID upload
- Browse, search and filter gigs, and save gigs for later
- Submit structured proposals and track application status
- Deliver work through milestones and handle revision feedback
- Earnings dashboard with commission breakdown
- **Exam Mode:** pauses new gig recommendations during exams without cancelling active contracts

### 🏢 Client Module
- Post and manage gigs
- Discover verified student portfolios
- Review applications: shortlist, reject, create contracts
- Manage contracts and deliverables
- Pay through the configured provider and track spending analytics
- Leave 1–5 star reviews tied to completed contracts

### 🛠️ Admin Module
- Live platform KPIs
- Approve or reject student verifications
- Moderate users, gigs, reviews and reports
- Publish targeted announcements
- Configure platform settings
- Financial monitoring and immutable audit logs

### Gemini AI Studio
- Personalized gig recommendations
- Smart INR pricing estimates
- Scam and fraud risk analysis
- Gig description drafting for clients
- Proposal helper that never fabricates experience
- Skill improvement roadmap and role-aware AI chat

## 🧰 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite 8 |
| Styling | Tailwind CSS v4, Lucide React |
| Routing | React Router v7 |
| Charts | Recharts |
| Backend | Node.js, Express 5 |
| Database | MongoDB Atlas, Mongoose 9 |
| Auth | JWT with HTTP-only cookies, bcrypt |
| Security | Helmet, CORS, express-rate-limit, express-validator, NoSQL injection sanitization |
| Media | Cloudinary |
| Email | Nodemailer (Gmail SMTP) |
| AI | Google Gemini API |
| Payments | Mock mode and Razorpay-ready (signature and webhook verification) |
| Deployment | Vercel (frontend), Render (backend) |

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- npm
- A MongoDB Atlas cluster
- Cloudinary, Gmail App Password and Gemini API accounts

### Installation

```bash
git clone https://github.com/larasamynathan/CampusGig.git
cd CampusGig

# Backend
cd server
npm install

# Frontend
cd ../client
npm install
```

### Environment Variables

**Backend:** copy `server/.env.example` to `server/.env`:

```env
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:5173

MONGO_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_long_random_secret_min_32_chars
JWT_REFRESH_SECRET=another_long_random_secret

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_gmail_app_password

GEMINI_API_KEY=your_gemini_api_key

PAYMENT_PROVIDER=mock
PLATFORM_COMMISSION_PERCENT=10
```

**Frontend:** copy `client/.env.example` to `client/.env.local`:

```env
VITE_API_URL=http://localhost:5000/api
VITE_APP_NAME=CampusGig
```

### Run Locally

```bash
# Terminal 1: backend
cd server
npm run dev

# Terminal 2: frontend
cd client
npm run dev
```

The frontend runs at `http://localhost:5173` and the API at `http://localhost:5000`.

### Other Commands

```bash
npm run seed    # (server) seed the database
npm test        # (server) run backend test suites
npm run build   # (client) production build
```

## 📁 Project Structure

```text
CampusGig/
├── client/                  # React + Vite + TypeScript frontend
│   ├── src/
│   │   ├── components/      # Reusable UI, layout and marketplace components
│   │   ├── contexts/        # Auth, Theme and Toast contexts
│   │   ├── pages/           # Public, Student, Client and Admin pages
│   │   ├── services/        # Axios API client
│   │   └── types/           # Shared TypeScript interfaces
│   └── vercel.json          # SPA routing for Vercel
├── server/                  # Node.js + Express + Mongoose backend
│   ├── config/              # MongoDB connection
│   ├── controllers/         # Route handlers
│   ├── middleware/          # Auth, RBAC, upload, sanitize, validation
│   ├── models/              # Mongoose schemas
│   ├── routes/              # Express API routers
│   ├── services/            # AI, Cloudinary, Email, Payment and Audit services
│   └── tests/               # Automated backend tests
├── render.yaml              # Render deployment blueprint
└── README.md
```

## 🗄️ Database

CampusGig uses **MongoDB Atlas** with Mongoose schemas for users, gigs, applications, contracts, deliverables, payments, reviews, portfolios, notifications, reports, announcements and audit logs.

## 📦 Deployment

| Layer | Platform |
|---|---|
| Frontend | Vercel (root directory: `client`) |
| Backend | Render (root directory: `server`) |
| Database | MongoDB Atlas |
| Media | Cloudinary |

To deploy your own instance:

1. Fork or clone this repository.
2. Create a MongoDB Atlas cluster and allow network access from `0.0.0.0/0`.
3. Deploy `server/` on Render using `render.yaml` and add the backend environment variables.
4. Deploy `client/` on Vercel and set `VITE_API_URL` to `https://<your-render-url>/api`.
5. Set `CLIENT_URL` on Render to your exact Vercel URL, with no trailing slash.

## 👩‍💻 Author

**Lara** — B.E. Computer Science and Engineering,
V.S.B. Engineering College

