# LH Management

A lecture hall booking system with a multi-stage approval workflow, built
with NestJS, TypeScript, PostgreSQL and React.

## How it works

1. A **GSec** (club representative) requests a lecture hall.
2. The **Faculty Mentor** and **Assistant Registrar** approve or reject it.
   The **System Administrator** also reviews it if AV support is needed.
3. Once everyone needed has approved, the booking shows on the home page for
   all users, including the **Guard**.

## Main features

- Login with a JWT stored in an httpOnly cookie
- Role-based access using NestJS guards
- Double-booking protection using a PostgreSQL transaction, row locks and an
  EXCLUDE constraint
- Daily cleanup of expired bookings

## Folders

| Folder | What it is |
|---|---|
| [`backend`](backend) | NestJS API, runs on port 9000 |
| [`frontend`](frontend) | React (Vite) app, runs on port 3000 |

## Run it locally

You need Node.js 20 or newer and a running PostgreSQL database.

**Backend**

```
cd backend
npm install
cp .env.example .env
npm run dev
```

Set `DATABASE_URL` and `JWT_SECRET` in `.env` before starting. The tables are
created automatically.

**Frontend** (in a second terminal)

```
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:3000.

Signup (`POST /auth/signup`) creates only `gsec` users. Add users with other
roles directly in the `users` table, with a bcrypt-hashed password. Or set
`DEMO_PASSWORD` in `.env` to create one demo user per role on startup (the
emails are in `backend/src/users/demo-users.service.ts`).

The API routes are listed in the [backend README](backend/README.md).

The first version of this backend used Express:
[LH_management](https://github.com/DhruvG-oyal/LH_management).
