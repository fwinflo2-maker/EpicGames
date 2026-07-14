import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../app";

const app = createApp();

async function registerUser(username: string) {
  const res = await request(app)
    .post("/api/auth/register")
    .send({ email: `${username}@example.com`, username, password: "supersecret123" });
  expect(res.status).toBe(201);
  return res.body as { token: string; user: { id: string; username: string } };
}

async function linkBankAccount(token: string) {
  const res = await request(app)
    .post("/api/bank-accounts")
    .set("Authorization", `Bearer ${token}`)
    .send({ bankName: "First National", accountNumber: "123456789", routingNumber: "021000021" });
  expect(res.status).toBe(201);
  return res.body.account as { id: string };
}

describe("auth", () => {
  it("registers and logs in a user", async () => {
    await registerUser("alice");
    const res = await request(app)
      .post("/api/auth/login")
      .send({ identifier: "alice", password: "supersecret123" });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeTruthy();
  });

  it("rejects duplicate registration", async () => {
    await registerUser("bob");
    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: "bob@example.com", username: "bob2", password: "supersecret123" });
    expect(res.status).toBe(409);
  });

  it("rejects wrong password", async () => {
    await registerUser("carol");
    const res = await request(app)
      .post("/api/auth/login")
      .send({ identifier: "carol", password: "wrongpassword" });
    expect(res.status).toBe(401);
  });
});

describe("bank accounts", () => {
  it("links a bank account and masks the account number", async () => {
    const { token } = await registerUser("dave");
    const account = await linkBankAccount(token);
    expect(account).toBeTruthy();

    const res = await request(app)
      .get("/api/bank-accounts")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.accounts[0].accountNumber).toBe("****6789");
    expect(res.body.accounts[0].isPrimary).toBe(true);
  });
});

describe("deposits and withdrawals", () => {
  it("deposits into the wallet and updates balance", async () => {
    const { token } = await registerUser("erin");
    const account = await linkBankAccount(token);

    const res = await request(app)
      .post("/api/deposits")
      .set("Authorization", `Bearer ${token}`)
      .send({ bankAccountId: account.id, amount: 100 });

    expect(res.status).toBe(201);
    expect(res.body.balance).toBe(100);

    const wallet = await request(app).get("/api/wallet").set("Authorization", `Bearer ${token}`);
    expect(wallet.body.balance).toBe(100);
  });

  it("rejects a withdrawal that exceeds the balance", async () => {
    const { token } = await registerUser("frank");
    const account = await linkBankAccount(token);

    const res = await request(app)
      .post("/api/withdrawals")
      .set("Authorization", `Bearer ${token}`)
      .send({ bankAccountId: account.id, amount: 50 });

    expect(res.status).toBe(422);
  });

  it("withdraws from the wallet after a deposit", async () => {
    const { token } = await registerUser("grace");
    const account = await linkBankAccount(token);

    await request(app)
      .post("/api/deposits")
      .set("Authorization", `Bearer ${token}`)
      .send({ bankAccountId: account.id, amount: 200 });

    const res = await request(app)
      .post("/api/withdrawals")
      .set("Authorization", `Bearer ${token}`)
      .send({ bankAccountId: account.id, amount: 75 });

    expect(res.status).toBe(201);
    expect(res.body.balance).toBe(125);
  });
});

describe("transfers", () => {
  it("moves funds between two wallets", async () => {
    const sender = await registerUser("heidi");
    const receiver = await registerUser("ivan");
    const account = await linkBankAccount(sender.token);

    await request(app)
      .post("/api/deposits")
      .set("Authorization", `Bearer ${sender.token}`)
      .send({ bankAccountId: account.id, amount: 100 });

    const transferRes = await request(app)
      .post("/api/transfers")
      .set("Authorization", `Bearer ${sender.token}`)
      .send({ recipient: "ivan", amount: 40, note: "rent" });

    expect(transferRes.status).toBe(201);
    expect(transferRes.body.balance).toBe(60);

    const receiverWallet = await request(app)
      .get("/api/wallet")
      .set("Authorization", `Bearer ${receiver.token}`);
    expect(receiverWallet.body.balance).toBe(40);
  });

  it("rejects a transfer that exceeds the sender's balance", async () => {
    const sender = await registerUser("judy");
    await registerUser("mallory");

    const res = await request(app)
      .post("/api/transfers")
      .set("Authorization", `Bearer ${sender.token}`)
      .send({ recipient: "mallory", amount: 10 });

    expect(res.status).toBe(422);
  });

  it("rejects transferring to yourself", async () => {
    const sender = await registerUser("oscar");
    const res = await request(app)
      .post("/api/transfers")
      .set("Authorization", `Bearer ${sender.token}`)
      .send({ recipient: "oscar", amount: 10 });

    expect(res.status).toBe(400);
  });

  it("rejects an unknown recipient", async () => {
    const sender = await registerUser("peggy");
    const res = await request(app)
      .post("/api/transfers")
      .set("Authorization", `Bearer ${sender.token}`)
      .send({ recipient: "nobody", amount: 10 });

    expect(res.status).toBe(404);
  });
});

describe("transaction history", () => {
  it("lists transactions most-recent first", async () => {
    const { token } = await registerUser("trent");
    const account = await linkBankAccount(token);

    await request(app)
      .post("/api/deposits")
      .set("Authorization", `Bearer ${token}`)
      .send({ bankAccountId: account.id, amount: 30 });
    await request(app)
      .post("/api/deposits")
      .set("Authorization", `Bearer ${token}`)
      .send({ bankAccountId: account.id, amount: 20 });

    const res = await request(app)
      .get("/api/wallet/transactions")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.transactions).toHaveLength(2);
    expect(res.body.transactions[0].amount).toBe(20);
    expect(res.body.transactions[0].balanceAfter).toBe(50);
    expect(res.body.transactions[1].amount).toBe(30);
  });
});

describe("auth guard", () => {
  it("rejects requests without a token", async () => {
    const res = await request(app).get("/api/wallet");
    expect(res.status).toBe(401);
  });
});
