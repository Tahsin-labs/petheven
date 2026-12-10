# PetHaven Frontend

Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui + TanStack Query + Zustand frontend for the PetHaven marketplace.

## Warning
**Never commit `.env.local` or any `.env*` file.** Only `.env.example` should be committed. The frontend holds **no secrets**.

## Installation
```bash
cd frontend
npm install
```

## Environment Setup
1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. Set `API_PROXY_TARGET=http://localhost:5000` (server-side only).

## How the Same-Origin Proxy Works
`next.config.ts` rewrites `/api/v1/:path*` to `${API_PROXY_TARGET}/api/v1/:path*`. The browser always calls `/api/v1`, so the backend's `httpOnly` refresh-token cookie works on the same origin without CORS cookie issues.

## Scripts
- `npm run dev` — Start development server on port 3000
- `npm run build` — Build for production
- `npm start` — Start production server
- `npm run lint` — Run ESLint

## Folder Structure
```text
frontend/src/
├── app/            # App Router pages & route groups ((public), (auth), (user), (provider), (admin))
├── components/     # ui/, common/, layout/, providers/
├── hooks/          # Custom hooks (useAuth)
├── lib/            # api.ts (axios + single-flight refresh), format.ts, utils.ts
├── services/       # Typed API service modules (one per backend module)
├── store/          # Zustand auth store (in-memory accessToken)
└── types/          # TypeScript interfaces matching backend API_DOCUMENTATION.md
```

## Deployment Notes (Vercel)
1. Set `API_PROXY_TARGET` in Vercel environment variables to your deployed backend URL (e.g. `https://api.yourdomain.com`).
2. On the backend host, set `FRONTEND_URL` to your deployed Vercel URL and `BACKEND_URL` to your deployed backend URL so CORS and SSLCommerz callbacks work.
3. Keep the same-origin `/api/v1` proxy enabled in `next.config.ts` so the backend's `httpOnly` refresh-token cookie works seamlessly.
