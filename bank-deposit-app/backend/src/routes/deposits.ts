import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/db";
import { AuthedRequest, requireAuth } from "../middleware/auth";
import { applyLedgerEntry } from "../lib/ledger";
import { toCents, toDollars } from "../lib/money";

const router = Router();
router.use(requireAuth);

const depositSchema = z.object({
  bankAccountId: z.string().uuid(),
  amount: z.number().positive().max(1_000_000),
});

router.post("/", async (req: AuthedRequest, res) => {
  const parsed = depositSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }
  const { bankAccountId, amount } = parsed.data;

  const bankAccount = await prisma.bankAccount.findUnique({ where: { id: bankAccountId } });
  if (!bankAccount || bankAccount.userId !== req.userId) {
    return res.status(404).json({ error: "Bank account not found" });
  }

  const amountCents = toCents(amount);

  const result = await prisma.$transaction(async (tx) => {
    const deposit = await tx.deposit.create({
      data: {
        userId: req.userId!,
        bankAccountId,
        amount: amountCents,
        status: "completed",
      },
    });
    const balanceAfter = await applyLedgerEntry(tx, {
      userId: req.userId!,
      delta: amountCents,
      type: "deposit",
      refId: deposit.id,
      description: `Deposit from ${bankAccount.bankName} ${bankAccount.nickname ?? ""}`.trim(),
    });
    return { deposit, balanceAfter };
  });

  res.status(201).json({
    deposit: {
      id: result.deposit.id,
      amount: toDollars(result.deposit.amount),
      status: result.deposit.status,
      createdAt: result.deposit.createdAt,
    },
    balance: toDollars(result.balanceAfter),
  });
});

router.get("/", async (req: AuthedRequest, res) => {
  const deposits = await prisma.deposit.findMany({
    where: { userId: req.userId },
    orderBy: { createdAt: "desc" },
  });
  res.json({
    deposits: deposits.map((d) => ({
      id: d.id,
      amount: toDollars(d.amount),
      status: d.status,
      bankAccountId: d.bankAccountId,
      createdAt: d.createdAt,
    })),
  });
});

export default router;
