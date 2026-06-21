# Flight Booking

A simple flight ticket booking website with a user-facing frontend and an admin backend.
Built with **Node.js + Express** on the backend, **vanilla HTML/CSS/JS** on the frontend,
and a **JSON file** (`data/db.json`) as the data store.

## Features

### Regular users
- Register / login (JWT auth)
- Search flights by origin, destination, and date
- View flight details
- Book tickets (choose passenger name + quantity)
- View their own orders and cancel them (seats are released)

### Admin
- Login to the admin panel
- Manage flights — create, read, update, delete (CRUD)
- View all orders across all users

## Tech stack
- Backend: Node.js, Express, jsonwebtoken, bcryptjs
- Frontend: static HTML/CSS/JS served by Express
- Storage: `data/db.json` (read on boot, written on change)

## Getting started

```bash
npm install        # install dependencies
node src/seed.js   # create/refresh the admin account (optional, see below)
npm start          # start the server (default port 3000)
```

Then open http://localhost:3000

> Set a custom port with `PORT=4000 npm start`.

### Admin account
The repo ships with a seeded admin:

- **username:** `admin`
- **password:** `admin123`

To (re)create or reset it, run:

```bash
node src/seed.js
# or with custom credentials:
ADMIN_USERNAME=admin ADMIN_PASSWORD=mypass node src/seed.js
```

## Project structure

```
src/
  server.js              Express app entry point
  store.js               JSON file data store
  seed.js                Admin account seeder
  middleware/auth.js     JWT auth + admin guard
  routes/
    auth.js              register / login / me
    flights.js           search, detail, admin CRUD
    orders.js            create, list, cancel, admin all-orders
public/
  index.html             flight search
  flight.html            flight detail + booking
  login.html             user/admin login
  register.html          user registration
  orders.html            current user's orders
  admin/
    index.html           flight management (CRUD)
    orders.html          all orders
  css/style.css
  js/common.js           shared auth + API helpers
data/
  db.json                data store (users, flights, orders)
```

## API overview

| Method | Path                      | Auth        | Description                |
|--------|---------------------------|-------------|----------------------------|
| POST   | /api/auth/register        | -           | Register a user            |
| POST   | /api/auth/login           | -           | Login                      |
| GET    | /api/auth/me              | user        | Current profile            |
| GET    | /api/flights              | -           | Search/list flights        |
| GET    | /api/flights/:id          | -           | Flight detail              |
| POST   | /api/flights              | admin       | Create flight              |
| PUT    | /api/flights/:id          | admin       | Update flight              |
| DELETE | /api/flights/:id          | admin       | Delete flight              |
| POST   | /api/orders               | user        | Place an order             |
| GET    | /api/orders               | user/admin  | List own orders            |
| GET    | /api/orders/all           | admin       | List all orders            |
| GET    | /api/orders/:id           | owner/admin | Order detail               |
| POST   | /api/orders/:id/cancel    | owner/admin | Cancel an order            |

## Notes
- Auth uses JWT stored in `localStorage`. Set `JWT_SECRET` in the environment for production.
- The JSON store is fine for development/demo; for production swap in a real database.
