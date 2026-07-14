# Bank Deposit

A money-transfer app oriented around bank deposits: users link a bank account, deposit funds into an internal wallet, send money peer-to-peer (settling immediately into the recipient's wallet), and withdraw back out to their bank.

- `backend/` — Node.js + Express + TypeScript API, Prisma + SQLite, JWT auth.
- `frontend/` — React + TypeScript + Vite + Tailwind CSS client.

Bank linking is simulated (no real ACH/Plaid integration) — deposits and withdrawals are recorded instantly against a mock linked account.

## Features

- Register / log in (JWT-based auth)
- Link one or more mock bank accounts
- Deposit from a linked bank account into your wallet
- Withdraw from your wallet back to a linked bank account
- Send money to another user by username or email — credited straight to their wallet
- Full transaction history with running balance

## Running locally

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
npx prisma migrate dev
npm run dev
```

The API listens on `http://localhost:4000`.

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

The app runs on `http://localhost:5173` and proxies `/api/*` requests to the backend.

## Tests

```bash
cd backend
DATABASE_URL="file:./prisma/test.db" npx prisma db push
npm test
```

## Architecture notes

- Money is stored as integer cents (`Wallet.balance`, `Transaction.amount`, etc.) to avoid floating-point rounding errors; the API converts to/from decimal dollars at the boundary.
- Every balance change (deposit, withdrawal, transfer in/out) is applied atomically together with a `Transaction` ledger entry inside a single Prisma transaction, so the wallet balance and history can never drift apart.
- A P2P transfer is a single atomic operation: debit the sender, credit the receiver — there is no pending/settlement state, mirroring an instant bank deposit to the recipient.
