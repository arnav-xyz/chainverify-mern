# ChainVerify — Tamper-Evident Certificate Ledger (MERN)

ChainVerify is a full-stack MERN application that issues certificates as SHA-256 hash-linked blocks in MongoDB, verifies individual records by Certificate ID or block hash, validates full-chain integrity, and includes a controlled demo tamper flow to prove tampering is detected.

## Features and Functionality
- **Issue Certificates (`POST /api/records`):** Validates required fields and real calendar `YYYY-MM-DD` dates, assigns sequential block indexes and `CERT-YYYY-NNNN` IDs, links `previousHash` to the prior block (or 64 zeros for genesis `#0`), and computes a deterministic SHA-256 hash.
- **Verify Lookup (`GET /api/records/verify/:query`):** Looks up records case-insensitively by `certificateId` or exact `hash`, reports whether the chain up to that record is intact (`chainIntact`), and automatically refreshes the displayed lookup result whenever the ledger changes (`ledgerRevision`).
- **Chain Validation (`GET /api/chain/validate`):** Recomputes block hashes and verifies `previousHash` linkage across all blocks, returning `brokenIndex` and a human-readable reason on failure.
- **Ledger View & Demo Tamper (`GET /api/records`, `POST /api/records/:id/tamper`):** Displays blocks chronologically with copyable hashes and lets reviewers simulate altering a record without rehashing to trigger the Tamper Alert banner.

## Technologies Used
- **Backend:** Node.js, Express.js, Mongoose, `dotenv`, `cors`, Node built-in `crypto` (SHA-256)
- **Database:** MongoDB (MongoDB Atlas or local MongoDB)
- **Frontend:** React (Vite), plain CSS
- **AI & IDE Tooling:** VS Code with Code0 (`frigga.code0`) and AI coding agents

## Application Architecture
```text
chainverify-mern/
├── backend/
│   ├── config/db.js
│   ├── controllers/recordController.js
│   ├── middleware/errorHandler.js
│   ├── models/Block.js
│   ├── routes/recordRoutes.js
│   ├── utils/chain.js
│   └── server.js
├── frontend/
│   └── src/
│       ├── components/ (TopBar, IssueForm, VerifyLookup, LedgerList)
│       ├── services/api.js
│       └── App.jsx
└── docs/screenshots/
```

## Setup and Installation Instructions
1. Clone the repository:
   ```bash
   git clone https://github.com/arnav-xyz/chainverify-mern.git
   cd chainverify-mern
   ```
2. Configure backend environment variables in `backend/.env` (see `backend/.env.example`):
   ```env
   PORT=5000
   MONGO_URI=<your-mongodb-connection-string>
   ```
3. Install dependencies:
   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   ```
4. Optional frontend env in `frontend/.env` (defaults to `http://localhost:5000/api`):
   ```env
   VITE_API_URL=http://localhost:5000/api
   ```

## Instructions to Run the Application
1. Start the Express API (from `backend/`):
   ```bash
   npm run dev
   ```
2. Start the Vite dev server (from `frontend/`):
   ```bash
   npm run dev
   ```
3. Open `http://localhost:5173` in your browser.

## Screenshots and Demonstration

### UI Walkthrough
- `docs/screenshots/ledger-verified.png` — Connected health status, issued certificate confirmation, and `chainIntact: true` lookup.
- `docs/screenshots/ledger-blocks.png` — Chronological Ledger Blocks table with truncated copyable SHA-256 hashes and **Simulate Tamper** actions.
- `docs/screenshots/demo-tamper-applied.png` — Ledger table after applying the controlled demo tamper edit to block `#0`.
- `docs/screenshots/tamper-alert.png` — Red **Tamper Alert!** banner showing `brokenIndex` (`#0`) and the hash mismatch reason after validating the chain.

![Connected dashboard and verified lookup](docs/screenshots/ledger-verified.png)
![Ledger blocks table](docs/screenshots/ledger-blocks.png)
![Demo tamper applied to block #0](docs/screenshots/demo-tamper-applied.png)
![Red tamper alert banner](docs/screenshots/tamper-alert.png)

### Code0 Activity Captures
- `docs/screenshots/code0-activity-1.png` — Backend route and concurrency trace.
- `docs/screenshots/code0-activity-2.png` — Frontend stale-state review.
- `docs/screenshots/code0-activity-3.png` — Calendar-date validation audit.

![Code0 Activity 1 — Backend trace](docs/screenshots/code0-activity-1.png)
![Code0 Activity 2 — Frontend stale-state review](docs/screenshots/code0-activity-2.png)
![Code0 Activity 3 — Calendar date validation](docs/screenshots/code0-activity-3.png)

## AI Development Experience (Code0)
Using `frigga.code0` alongside coding agents sped up scaffolding and edge-case auditing, though its output was treated as advisory rather than ground truth. Real friction points observed included an initial checkout/workspace mismatch before scoping to local files, incomplete PowerShell sub-command statuses, and untracked-file warnings during review.

## Documented Code0 Activities
1. **Backend Route & Concurrency Trace** (`docs/screenshots/code0-activity-1.png`)
   - *How it helped:* Traced `POST /api/records` and `GET /api/chain/validate` through routes, controller, `Block.js`, and `chain.js`, highlighting concurrent `index` race conditions, empty-ledger validation behavior, and shape-only date checks.
   - *Independent verification:* Inspected `recordController.js`, `Block.js`, and `utils/chain.js` in VS Code and noted sub-command `did not complete` entries in the run log.
   - *Outcome:* Confirmed unique indexes guard against duplicate forks in normal flow and logged concurrency retry handling as a known limitation.
2. **Frontend Stale-State Review (`VerifyLookup` after Tamper)** (`docs/screenshots/code0-activity-2.png`)
   - *How it helped:* Reviewed `App.jsx`, `VerifyLookup.jsx`, and `LedgerList.jsx`, explaining that `VerifyLookup` held local state and stayed stale after `Simulate Tamper`, and recommending a `ledgerRevision` prop refresh.
   - *Independent verification:* Reproduced the stale `chainIntact: true` behavior in the browser after tampering with block `#0`.
   - *Outcome:* Implemented `ledgerRevision` in `App.jsx` and `VerifyLookup.jsx` so active lookup results automatically re-query whenever records are issued, refreshed, or tampered with.
3. **Calendar Date Validation Audit (`issueDate`)** (`docs/screenshots/code0-activity-3.png`)
   - *How it helped:* Checked `recordController.js` and `Block.js`, showing regex/match checks accepted impossible dates like `2026-02-31` and providing a UTC round-trip `isValidIssueDate` helper.
   - *Independent verification:* Reviewed the validation lines in both files against the proposed predicate.
   - *Outcome:* Added a shared `isValidIssueDate` UTC round-trip validator in `backend/utils/chain.js` and wired it into both `recordController.js` and `Block.js`.

## Known Limitations
- `POST /api/records` does not automatically retry if two concurrent requests read the same `lastBlock.index`; MongoDB's unique index rejects the colliding insert with a `400` duplicate-key error.
- `POST /api/records/:id/tamper` is an unauthenticated demo endpoint strictly for proving tamper detection.
