import cors from "cors";
import express from "express";
import authRouter from "./routes/auth";
import bankAccountsRouter from "./routes/bankAccounts";
import depositsRouter from "./routes/deposits";
import withdrawalsRouter from "./routes/withdrawals";
import transfersRouter from "./routes/transfers";
import walletRouter from "./routes/wallet";

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get("/health", (_req, res) => res.json({ status: "ok" }));

  app.use("/api/auth", authRouter);
  app.use("/api/bank-accounts", bankAccountsRouter);
  app.use("/api/deposits", depositsRouter);
  app.use("/api/withdrawals", withdrawalsRouter);
  app.use("/api/transfers", transfersRouter);
  app.use("/api/wallet", walletRouter);

  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  });

  return app;
}
