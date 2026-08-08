# FreightTrack — Interview Prep Notes (GoComet · Full-Stack)

A logistics & shipment-tracking full-stack app built to show **React + REST APIs + SQL + auth**
in one project. Think "mini GoComet" — GoComet literally does freight/shipment tracking, so
this project maps 1:1 to what they build.

## 30-second pitch (memorize this)

> "I built a shipment-tracking platform called FreightTrack. It's a REST API in Node + Express
> backed by SQLite with real SQL — joins, group-bys, aggregates — and a React dashboard on top.
> Users sign up with JWT auth, register shipments, update status, log tracking scans, and see
> live analytics like on-time delivery percentage and top customers. So it covers the four things
> you asked for — React, REST APIs, SQL, and DSA foundations."

---

## 1. Architecture (2-layer)

```
React (Vite)  ──HTTP/JSON──►  Express (Node)  ──SQL──►  SQLite
 /login /dashboard /shipments        /api/*                 3 tables
```

- **Frontend**: React + React Router. Pages: Login, Dashboard, Shipments (list/filter), New Shipment, Shipment Detail (tracking timeline).
- **Backend**: Express REST API on `/api`. JWT auth middleware protects all routes.
- **DB**: SQLite via Node's built-in `node:sqlite` (zero native deps — easy to deploy). Tables: `users`, `shipments`, `tracking_events`.

Why SQLite? "Zero-config, file-based DB — good for a demo/startup MVP; would swap to Postgres at scale. I picked it so the project runs anywhere with zero setup."

---

## 2. REST API — concepts to be ready on

| Concept | Where in FreightTrack |
|---|---|
| **CRUD** | `POST/GET/PUT/DELETE /api/shipments` |
| **Statelessness** | Each request carries its own JWT, no server session |
| **Status codes** | 200 ok, 201 created, 400 bad input, 401 unauthorized, 404 not found, 409 duplicate |
| **Idempotency** | `PUT /shipments/:id` is idempotent (safe to retry) |
| **Query params for filtering** | `GET /api/shipments?search=&status=&mode=&sort=` |
| **Resource nesting** | `POST /api/tracking/:shipmentId` — sub-resource of a shipment |

**Design decision to mention:** when you `PUT` a shipment's status, the API *automatically* writes a
`tracking_events` row — the business rule lives in the API, not the client. That's "API design that
encodes business logic."

Typical interview Q: *"Why REST and not GraphQL?"* → "REST is simpler, cacheable, and the 
request/response model matches tracking reads/writes well. GraphQL shines for client-driven 
over-fetching; here the views are fixed."

---

## 3. SQL — the queries you can walk them through

These are real queries in the code. Be able to explain each:

```sql
-- JOIN: shipment + its full timeline
SELECT status, location, note FROM tracking_events
WHERE shipment_id = ? ORDER BY id ASC;

-- GROUP BY + aggregate: shipments by transport mode
SELECT mode, COUNT(*) AS count, ROUND(AVG(weight_kg),1) AS avg_weight
FROM shipments GROUP BY mode ORDER BY count DESC;

-- GROUP BY + SUM: top customers by total weight shipped
SELECT customer, COUNT(*) AS shipments, ROUND(SUM(weight_kg),0) AS total_kg
FROM shipments GROUP BY customer ORDER BY shipments DESC LIMIT 5;

-- Subquery: latest location per shipment (correlated)
SELECT s.tracking_no, s.status,
  (SELECT location FROM tracking_events e
   WHERE e.shipment_id = s.id ORDER BY e.id DESC LIMIT 1) AS last_location
FROM shipments s;

-- LIKE search across fields
SELECT ... FROM shipments s
WHERE s.tracking_no LIKE ? OR s.customer LIKE ? OR s.origin LIKE ? OR s.destination LIKE ?;
```

**Interview Qs to expect:**
- "Explain GROUP BY / HAVING / aggregate functions" → COUNT, SUM, AVG, ROUND; HAVING filters groups (WHERE filters rows).
- "JOIN types?" → INNER vs LEFT — INNER returns only matching rows, LEFT keeps all left rows (here, a shipment with no events).
- "Indexes?" → `tracking_no` is UNIQUE (auto-indexed); I'd index `shipments(customer)` and `tracking_events(shipment_id)` for scale.
- "Transactions?" → I wrap the seed in BEGIN/COMMIT/ROLLBACK so a partial insert can't corrupt data — atomicity.

---

## 4. React — concepts you implemented

- **Functional components + hooks**: `useState` (form state), `useEffect` (fetch on mount), `useNavigate`/`useParams` (routing).
- **Controlled inputs**: form fields bound to state, validated client-side.
- **Conditional rendering**: loading skeleton vs data vs error states.
- **Props + reusability**: `<Stat/>`, `<Donut/>` components take props.
- **Client-side routing**: React Router, protected routes (redirect to /login if no token).
- **State/UX**: JWT stored in localStorage, `Authorization: Bearer` header on every request.

*"I keep API calls in a single `api.js` module — so the UI never talks to `fetch` directly. Swap the backend URL in one place."*

---

## 5. DSA — what they might ask + quick answers

GoComet said "intermediate DSA." Logistics-adjacent problems are likely:

1. **Two-pointer** — "find pair whose sum equals target" (sort + two pointers, O(n)).
2. **Hash map for duplicates / frequency** — same idea as my `GROUP BY customer` count.
3. **Sliding window** — longest substring without repeating chars.
4. **Sorting** — my API supports `sort=tracking_no|status|eta`; know comparator functions in JS.
5. **Recursion / binary search** — binary search on a sorted array, O(log n).
6. **Graph/DP** — GoComet does route optimization; know Dijkstra concept + a classic DP like knapsack or LCS.

**DSA note to say:** *"For tracking data, efficiency matters — a `GROUP BY` on an indexed column uses a hash-aggregation in the DB, similar to using a frequency map in code: O(n) instead of O(n²) nested loops."* That sentence shows you connect DSA to real systems.

Practice: 2–3 problems/day on LeetCode **Easy**, on the topics above. Skip hard ones.

---

## 6. What to fix/extend if asked "what would you improve?"

- Add **Postgres** + an ORM layer (Prisma) for production.
- **Redis** cache for hot shipment lookups.
- **WebSockets** for live tracking updates (GoComet does real-time).
- **Rate limiting** + refresh tokens.
- **Tests**: I'd add Jest + Supertest for the API, Vitest + RTL for components.
- **Docker** + CI for the build.

---

## 7. How to run it (demonstrate live in the interview)

```bash
cd backend && npm install && npm start   # API on :5200 (serves built frontend too)
cd frontend && npm install && npm run build
# then open http://localhost:5200
```

Demo flow (practice this once): login/signup → see dashboard stats → open FT1001 → update status → see the timeline get a new event → search by "Tata".

**Real test accounts in the DB:** sign up fresh, or the seed only runs once (restart keeps data).

---

## 8. Auth & security talking points

- Passwords hashed with **bcrypt** (10 rounds), never stored in plaintext.
- **JWT** signed server-side; client sends it as a Bearer token; middleware verifies on every protected route.
- Validation on input (min password length, required fields, duplicate tracking_no rejected with 409).
- Never build SQL by string-concatenating user input — **parameterized queries** (`?` placeholders) prevent SQL injection. *This is a guaranteed interview question — have it on your tongue.*
