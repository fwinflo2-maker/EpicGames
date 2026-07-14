import { Router } from "express";
import { prisma } from "../lib/db";
import { AuthedRequest, requireAuth } from "../middleware/auth";
import { toDollars } from "../lib/money";

const router = Router();
router.use(requireAuth);

router.get("/", async (req: AuthedRequest, res) => {
  const wallet = await prisma.wallet.findUnique({ where: { userId: req.userId } });
  res.json({ balance: toDollars(wallet?.balance ?? 0) });
});

router.get("/transactions", async (req: AuthedRequest, res) => {
  const limit = Math.min(Number(req.query.limit) || 50, 200);
  const transactions = await prisma.transaction.findMany({
    where: { userId: req.userId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });

  res.json({
    transactions: transactions.map((t) => ({
      id: t.id,
      type: t.type,
      amount: toDollars(t.amount),
      balanceAfter: toDollars(t.balanceAfter),
      description: t.description,
      createdAt: t.createdAt,
    })),
  });
});

export default router;
