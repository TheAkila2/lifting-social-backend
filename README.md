# Lifting Social — Backend (Express + TypeScript)

This is a small backend scaffold intended to serve the Next.js frontend. It uses Express + TypeScript + Mongoose and is written so it can be adapted to Firebase Functions or run as a standalone Express server.

Quick start (local):

1. Copy environment variables from `.env.example` into a local `.env` and fill values (MongoDB Atlas, JWT secret).
2. Install dependencies:

```bash
cd "./lifting-social-backend"
npm install
```

3. Run in dev mode:

```bash
npm run dev
```

The API will start on `http://localhost:5000` by default and expose routes under `/api`.

Notes:
- Auth uses JWT (see `.env.example` for JWT_SECRET).
- Cloudinary and PayHere integration are provided as stubs and examples — add credentials and adapt to production flows.
