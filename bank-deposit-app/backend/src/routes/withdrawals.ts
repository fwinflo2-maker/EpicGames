import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/db";
import { AuthedRequest, requireAuth } from "../middleware/auth";
import { applyLedgerEntry } from "../lib/ledger";
import { toCents, toDollars } from "../lib/money";

const router = Router();
router.use(requireAuth);

const withdrawSchema = z.object({
  bankAccountId: z.string().uuid(),
  amount: z.number().positive().max(1_000_000),
});

router.post("/", async (req: AuthedRequest, res) => {
  const parsed = withdrawSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }
  const { bankAccountId, amount } = parsed.data;

  const bankAccount = await prisma.bankAccount.findUnique({ where: { id: bankAccountId } });
  if (!bankAccount || bankAccount.userId !== req.userId) {
    return res.status(404).json({ error: "Bank account not found" });
  }

  const amountCents = toCents(amount);

  try {
    const result = await prisma.$transaction(async (tx) => {
      const withdrawal = await tx.withdrawal.create({
        data: {
          userId: req.userId!,
          bankAccountId,
          amount: amountCents,
          status: "completed",
        },
      });
      const balanceAfter = await applyLedgerEntry(tx, {
        userId: req.userId!,
        delta: -amountCents,
        type: "withdrawal",
        refId: withdrawal.id,
        description: `Withdrawal to ${bankAccount.bankName} ${bankAccount.nickname ?? ""}`.trim(),
      });
      return { withdrawal, balanceAfter };
    });

    res.status(201).json({
      withdrawal: {
        id: result.withdrawal.id,
        amount: toDollars(result.withdrawal.amount),
        status: result.withdrawal.status,
        createdAt: result.withdrawal.createdAt,
      },
      balance: toDollars(result.balanceAfter),
    });
  } catch (err) {
    if (err instanceof Error && err.name === "InsufficientFundsError") {
      return res.status(422).json({ error: "Insufficient funds" });
    }
    throw err;
  }
});

router.get("/", async (req: AuthedRequest, res) => {
  const withdrawals = await prisma.withdrawal.findMany({
    where: { userId: req.userId },
    orderBy: { createdAt: "desc" },
  });
  res.json({
    withdrawals: withdrawals.map((w) => ({
      id: w.id,
      amount: toDollars(w.amount),
      status: w.status,
      bankAccountId: w.bankAccountId,
      createdAt: w.createdAt,
    })),
  });
});

export default router;
