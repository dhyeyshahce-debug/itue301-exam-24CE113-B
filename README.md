# MediSlot — Clinic Appointment Booking System

MediSlot is a React and Express clinic appointment application with patient booking, doctor scheduling, JWT authentication, cached doctor listings, and asynchronous booking reminders.

## Requirements and setup

- Node.js 20.19+ and npm
- MongoDB running locally on `127.0.0.1:27017`

### MongoDB Compass

Connect MongoDB Compass to:

```text
mongodb://127.0.0.1:27017/medislot
```

From the repository root, seed or reset the demo data with:

```powershell
cd backend
npm install
npm run seed
```

The seed command creates 3 doctors, 2 demo users, and an appointment for tomorrow at 10:00 UTC. It can be rerun safely to restore that sample dataset.

### Backend

```powershell
cd backend
npm install
npm start
```

The API listens on `http://localhost:5000/api/v1`. Local configuration is in `backend/.env`; `backend/.env.example` documents the variables without a real secret.

### Frontend

In another terminal:

```powershell
cd frontend
npm install
npm run dev
```

The Vite development server prints its local URL. Set `VITE_API_URL` in `frontend/.env` to `http://localhost:5000/api/v1` if it differs from the default.

### Demo accounts

| Role | Email | Password |
|---|---|---|
| Patient | `patient@medislot.com` | `Patient@123` |
| Doctor | `doctor@medislot.com` | `Doctor@123` |

Public registration always creates a patient account.

## Richardson Maturity Model

**Level 2 — HTTP Verbs & Status Codes.** The API exposes resources at distinct URIs and uses HTTP methods such as `GET`, `POST`, and `PATCH` for their operations.
It communicates outcomes with HTTP status codes, but does not provide HATEOAS links or other hypermedia controls required for Level 3.

## Task 2 — Main JavaScript bundle comparison

Measured with `npm run build` in the frontend. The before build used a static `DoctorPanel` import; the final build uses `React.lazy` and a `Suspense` fallback.

| Build | Main JavaScript bundle | Doctor panel chunk |
|---|---:|---|
| Before `React.lazy` (static import) | 331.61 kB (`main.static-B_LpnNh6.js`) | Included in main bundle |
| After `React.lazy` | 330.871 kB (`index-YNdQ7a_R.js`) | 3.466 kB (`DoctorPanel-CoKPI1Jz.js`) |

## Task 5 — Doctor cache response-time benchmark

Three local Node `performance.now()` measurements per cache state were taken for `GET /api/v1/doctors`. The cache was invalidated via the protected doctor availability endpoint before each MISS sample; each response body was read before recording its duration.

| Cache state | Run 1 (ms) | Run 2 (ms) | Run 3 (ms) | Average (ms) |
|---|---:|---:|---:|---:|
| MISS | 6.818 | 4.932 | 6.937 | **6.229** |
| HIT | 2.979 | 2.071 | 3.877 | **2.976** |

In this local sample, cached responses averaged about 52% faster than cache misses; these timings are environment-specific and are not a production performance guarantee. A live appointment booking returned HTTP 201, and the request logger recorded that response before the reminder listener's `[REMINDER] done` message.

## Task 5 — Multi-instance scaling analysis

- Each of three service instances would hold a separate `node-cache`; a write invalidating one process leaves the others serving stale doctor data. Use shared Redis caching and invalidation.
- The in-process `EventEmitter` has no durable queue: a crash/restart can lose pending reminders, while replay or retries can duplicate work without idempotency. Use a distributed queue such as BullMQ or RabbitMQ with durable jobs.
- A `findOne` clash check followed by a separate `save` is not atomic; concurrent requests can both see an open slot and create a double booking.
- Enforce active-slot uniqueness with a MongoDB partial unique compound index on `{ doctorId, date, timeSlot }` for non-cancelled statuses, alongside Redis and a durable queue, to support stateless service instances.

## Submission screenshots and PDF

Automated browser/build/backend evidence is saved in the ignored `screenshots/` directory. `04a` and `06` are terminal-style renders of the actual build stdout and backend logs; `04b` records Chromium CDP Slow 3G emulation and the actual lazy-chunk network request. Import the ignored `thunder-collection_MediSlot.json` into Thunder Client, capture the 201, 409, and cache-header responses, and save them as `02_postman_201.png`, `03_postman_409.png`, and `05_cache_miss_hit.png`. Its prefilled patient bearer token expires after one hour; rerun `Login Patient` and replace the Authorization value if it expires. Save an optional Compass view as `07_mongodb_compass.png`.

Once the required seven screenshots are present, run `node generate-report.js` to create `24CE113_SetB_Report.pdf` using Microsoft Edge headless printing. The generator lists any missing required images rather than silently producing an incomplete report.
