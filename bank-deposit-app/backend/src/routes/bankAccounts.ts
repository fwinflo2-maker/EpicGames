import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/db";
import { AuthedRequest, requireAuth } from "../middleware/auth";

const router = Router();
router.use(requireAuth);

function mask(accountNumber: string): string {
  return `****${accountNumber.slice(-4)}`;
}

router.get("/", async (req: AuthedRequest, res) => {
  const accounts = await prisma.bankAccount.findMany({
    where: { userId: req.userId },
    orderBy: { createdAt: "asc" },
  });
  res.json({
    accounts: accounts.map((a) => ({
      id: a.id,
      bankName: a.bankName,
      accountNumber: mask(a.accountNumber),
      routingNumber: a.routingNumber,
      nickname: a.nickname,
      isPrimary: a.isPrimary,
      createdAt: a.createdAt,
    })),
  });
});

const linkSchema = z.object({
  bankName: z.string().min(1).max(80),
  accountNumber: z.string().regex(/^\d{4,17}$/, "Account number must be 4-17 digits"),
  routingNumber: z.string().regex(/^\d{9}$/, "Routing number must be 9 digits"),
  nickname: z.string().max(40).optional(),
});

router.post("/", async (req: AuthedRequest, res) => {
  const parsed = linkSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }
  const { bankName, accountNumber, routingNumber, nickname } = parsed.data;

  const existingCount = await prisma.bankAccount.count({ where: { userId: req.userId } });
  const account = await prisma.bankAccount.create({
    data: {
      userId: req.userId!,
      bankName,
      accountNumber,
      routingNumber,
      nickname,
      isPrimary: existingCount === 0,
    },
  });

  res.status(201).json({
    account: {
      id: account.id,
      bankName: account.bankName,
      accountNumber: mask(account.accountNumber),
      routingNumber: account.routingNumber,
      nickname: account.nickname,
      isPrimary: account.isPrimary,
      createdAt: account.createdAt,
    },
  });
});

router.delete("/:id", async (req: AuthedRequest, res) => {
  const account = await prisma.bankAccount.findUnique({ where: { id: req.params.id } });
  if (!account || account.userId !== req.userId) {
    return res.status(404).json({ error: "Bank account not found" });
  }
  await prisma.bankAccount.delete({ where: { id: account.id } });
  res.status(204).send();
});

export default router;
