import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/db";
import { AuthedRequest, requireAuth } from "../middleware/auth";
import { applyLedgerEntry } from "../lib/ledger";
import { toCents, toDollars } from "../lib/money";

const router = Router();
router.use(requireAuth);

const transferSchema = z.object({
  recipient: z.string().min(1), // username or email
  amount: z.number().positive().max(1_000_000),
  note: z.string().max(200).optional(),
});

router.post("/", async (req: AuthedRequest, res) => {
  const parsed = transferSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }
  const { recipient, amount, note } = parsed.data;

  const receiver = await prisma.user.findFirst({
    where: { OR: [{ username: recipient }, { email: recipient }] },
  });
  if (!receiver) {
    return res.status(404).json({ error: "Recipient not found" });
  }
  if (receiver.id === req.userId) {
    return res.status(400).json({ error: "Cannot transfer to yourself" });
  }

  const amountCents = toCents(amount);

  try {
    const result = await prisma.$transaction(async (tx) => {
      const transfer = await tx.transfer.create({
        data: {
          senderId: req.userId!,
          receiverId: receiver.id,
          amount: amountCents,
          note,
          status: "completed",
        },
      });

      const senderBalanceAfter = await applyLedgerEntry(tx, {
        userId: req.userId!,
        delta: -amountCents,
        type: "transfer_out",
        refId: transfer.id,
        description: `Transfer to @${receiver.username}${note ? `: ${note}` : ""}`,
      });

      // Settles as an immediate deposit into the recipient's wallet balance,
      // mirroring how the linked bank account would be credited downstream.
      await applyLedgerEntry(tx, {
        userId: receiver.id,
        delta: amountCents,
        type: "transfer_in",
        refId: transfer.id,
        description: `Transfer from @${req.username}${note ? `: ${note}` : ""}`,
      });

      return { transfer, senderBalanceAfter };
    });

    res.status(201).json({
      transfer: {
        id: result.transfer.id,
        recipient: receiver.username,
        amount: toDollars(result.transfer.amount),
        note: result.transfer.note,
        status: result.transfer.status,
        createdAt: result.transfer.createdAt,
      },
      balance: toDollars(result.senderBalanceAfter),
    });
  } catch (err) {
    if (err instanceof Error && err.name === "InsufficientFundsError") {
      return res.status(422).json({ error: "Insufficient funds" });
    }
    throw err;
  }
});

router.get("/", async (req: AuthedRequest, res) => {
  const transfers = await prisma.transfer.findMany({
    where: { OR: [{ senderId: req.userId }, { receiverId: req.userId }] },
    include: { sender: true, receiver: true },
    orderBy: { createdAt: "desc" },
  });

  res.json({
    transfers: transfers.map((t) => ({
      id: t.id,
      direction: t.senderId === req.userId ? "sent" : "received",
      counterparty: t.senderId === req.userId ? t.receiver.username : t.sender.username,
      amount: toDollars(t.amount),
      note: t.note,
      status: t.status,
      createdAt: t.createdAt,
    })),
  });
});

export default router;
