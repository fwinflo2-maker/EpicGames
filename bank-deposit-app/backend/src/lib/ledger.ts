import { Prisma } from "@prisma/client";

type TxClient = Prisma.TransactionClient;

/**
 * Applies a signed balance delta to a user's wallet and appends the
 * corresponding ledger entry, all within the caller's transaction.
 * Throws if the resulting balance would go negative.
 */
export async function applyLedgerEntry(
  tx: TxClient,
  params: {
    userId: string;
    delta: number; // positive = credit, negative = debit, in cents
    type: "deposit" | "withdrawal" | "transfer_in" | "transfer_out";
    refId: string;
    description: string;
  }
) {
  const wallet = await tx.wallet.findUnique({ where: { userId: params.userId } });
  if (!wallet) {
    throw new Error("Wallet not found");
  }

  const balanceAfter = wallet.balance + params.delta;
  if (balanceAfter < 0) {
    const err = new Error("Insufficient funds");
    err.name = "InsufficientFundsError";
    throw err;
  }

  await tx.wallet.update({ where: { userId: params.userId }, data: { balance: balanceAfter } });
  await tx.transaction.create({
    data: {
      userId: params.userId,
      type: params.type,
      amount: params.delta,
      balanceAfter,
      refId: params.refId,
      description: params.description,
    },
  });

  return balanceAfter;
}
