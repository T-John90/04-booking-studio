# Booking Studio

A full-stack appointment booking app. A React front end runs on a documented Node.js REST API, with tests on both sides and CI on every push.

**Level 4 of 4** in my portfolio series. It combines the earlier levels: a responsive UI (level 1), clear documentation (level 2), and the Booking API (level 3), and adds a React client, a single-process production server and GitHub Actions CI.

## Features

**Customer side**
- Three-step booking flow: choose a service, pick a free time slot, enter your details.
- Live availability from the API. If someone takes your slot first, the app explains this and reloads the free times.
- Validation in the browser first, then the server's per-field errors are shown next to the right inputs.

**Admin side**
- Bookings table with date and status filters and pagination.
- Confirm, cancel or delete a booking. Delete asks for confirmation first.
- Write actions use an API key held in `sessionStorage`, so it is cleared when the tab closes.

**Engineering**
- `server/`: the Booking API from level 3 (zero dependencies, OpenAPI 3.1 spec in `server/openapi.yaml`).
- `client/`: React 19 with Vite, tested with Vitest and Testing Library against a mocked `fetch`.
- In production one Node process serves both the API and the built client, with a single-page-app fallback, path traversal protection and long-lived caching for hashed assets.
- In development, `npm run dev` starts both servers, and Vite proxies `/api` to the Node server.
- CI runs the API tests, the client tests and a production build on every push and pull request.

## Quick start

Requires Node.js 20 or later.

```bash
npm run install:all   # install client dependencies (the server has none)
npm run dev           # API on :3000, app on http://localhost:5173
npm test              # server and client test suites
npm run build && npm start   # production: everything on http://localhost:3000
```

Set `API_KEY` before `npm start` to require a key for bookings and changes. Enter the same key in the bar at the top of the app.

## Project structure

```
booking-studio/
├── server/                 # Node.js REST API (see server/openapi.yaml)
│   ├── src/app.js          # Routes, validation, error mapping
│   ├── src/server.js       # Serves the API and client/dist
│   └── test/               # HTTP integration tests
├── client/                 # React app
│   ├── src/api.js          # Typed errors around fetch
│   ├── src/components/     # BookingForm, BookingsTable, ApiKeyBar
│   └── src/test/           # Component and helper tests
├── scripts/dev.js          # Runs both dev servers together
└── .github/workflows/ci.yml
```

## API

See the [level 3 README](https://github.com/T-John90/03-booking-api#readme) or `server/openapi.yaml` for every endpoint, field and error code.

## License

MIT
