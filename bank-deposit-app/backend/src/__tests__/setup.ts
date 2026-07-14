import { afterAll, beforeEach } from "vitest";
import { prisma } from "../lib/db";

beforeEach(async () => {
  await prisma.transaction.deleteMany();
  await prisma.transfer.deleteMany();
  await prisma.withdrawal.deleteMany();
  await prisma.deposit.deleteMany();
  await prisma.wallet.deleteMany();
  await prisma.bankAccount.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});
