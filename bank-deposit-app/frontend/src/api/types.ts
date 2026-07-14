export interface User {
  id: string;
  email: string;
  username: string;
}

export interface BankAccount {
  id: string;
  bankName: string;
  accountNumber: string;
  routingNumber: string;
  nickname: string | null;
  isPrimary: boolean;
  createdAt: string;
}

export interface Transaction {
  id: string;
  type: "deposit" | "withdrawal" | "transfer_in" | "transfer_out";
  amount: number;
  balanceAfter: number;
  description: string;
  createdAt: string;
}

export interface TransferRecord {
  id: string;
  direction: "sent" | "received";
  counterparty: string;
  amount: number;
  note: string | null;
  status: string;
  createdAt: string;
}
