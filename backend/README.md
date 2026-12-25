# LH Management Backend

NestJS + PostgreSQL API for the LH Management System (lecture-hall booking
with a multi-role approval workflow).

## Setup

You need Node.js 20 or newer and a running PostgreSQL database.

1. Install packages: `npm install`
2. Copy `.env.example` to `.env` and set `DATABASE_URL` and `JWT_SECRET`
3. Start in development: `npm run dev`

For production, run `npm run build` and then `npm start`.

The server listens on `http://localhost:9000` and creates its tables on
startup.

## Structure

| Folder | What it does |
|---|---|
| `src/database` | Shared `pg` pool and table creation |
| `src/users` | Reads and creates users |
| `src/auth` | Signup, login, logout, JWT guard and roles guard |
| `src/bookings` | Booking requests, reviews, lists and daily cleanup |

## API

| Method | URL | Who |
|---|---|---|
| POST | `/auth/signup` | Anyone (creates a `gsec`) |
| POST | `/auth/login` | Anyone |
| GET | `/auth/logout` | Anyone |
| GET | `/api/user` | Logged in |
| POST | `/gsec/makerequest` | gsec |
| GET | `/gsec/myapprovedrequests` | gsec |
| GET | `/facultyMentor/allrequests` | facultyMentor |
| PUT | `/facultyMentor/reviewed` | facultyMentor (own bookings only) |
| GET | `/assistantRegistrar/allrequests` | assistantRegistrar |
| PUT | `/assistantRegistrar/reviewed` | assistantRegistrar |
| GET | `/systemAdministrator/allrequests` | systemAdministrator |
| PUT | `/systemAdministrator/reviewed` | systemAdministrator |
| GET | `/guard/approvedrequests` | All roles |
| GET | `/deleteUnwanted` | systemAdministrator |

## Notes

- Login uses an httpOnly cookie, and CORS allows only `http://localhost:3000`.
- Booking times are stored and read in UTC.
- Expired bookings are deleted every day at 21:22, while the server is running.
