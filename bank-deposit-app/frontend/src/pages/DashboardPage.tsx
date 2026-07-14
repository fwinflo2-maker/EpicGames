import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import type { Transaction } from "../api/types";
import { Card } from "../components/Card";
import { formatCurrency, formatDate } from "../lib/format";

const typeLabels: Record<Transaction["type"], string> = {
  deposit: "Deposit",
  withdrawal: "Withdrawal",
  transfer_in: "Transfer received",
  transfer_out: "Transfer sent",
};

export function DashboardPage() {
  const [balance, setBalance] = useState<number | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  useEffect(() => {
    api.get<{ balance: number }>("/wallet").then((res) => setBalance(res.balance));
    api
      .get<{ transactions: Transaction[] }>("/wallet/transactions?limit=5")
      .then((res) => setTransactions(res.transactions));
  }, []);

  return (
    <div className="space-y-6">
      <Card className="bg-gradient-to-br from-indigo-600 to-indigo-700 text-white">
        <p className="text-sm font-medium text-indigo-100">Wallet balance</p>
        <p className="mt-1 text-4xl font-semibold">
          {balance === null ? "..." : formatCurrency(balance)}
        </p>
        <div className="mt-6 flex gap-3">
          <Link
            to="/deposit"
            className="rounded-md bg-white px-4 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-50"
          >
            Deposit
          </Link>
          <Link
            to="/transfer"
            className="rounded-md border border-white/40 px-4 py-2 text-sm font-medium text-white hover:bg-white/10"
          >
            Send money
          </Link>
          <Link
            to="/withdraw"
            className="rounded-md border border-white/40 px-4 py-2 text-sm font-medium text-white hover:bg-white/10"
          >
            Withdraw
          </Link>
        </div>
      </Card>

      <Card>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-medium text-slate-900">Recent activity</h2>
          <Link to="/history" className="text-sm font-medium text-indigo-600 hover:underline">
            View all
          </Link>
        </div>
        {transactions.length === 0 ? (
          <p className="text-sm text-slate-500">No activity yet. Make your first deposit.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {transactions.map((t) => (
              <li key={t.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="font-medium text-slate-900">{typeLabels[t.type]}</p>
                  <p className="text-sm text-slate-500">
                    {t.description} &middot; {formatDate(t.createdAt)}
                  </p>
                </div>
                <span
                  className={`font-medium ${t.amount >= 0 ? "text-emerald-600" : "text-slate-900"}`}
                >
                  {t.amount >= 0 ? "+" : ""}
                  {formatCurrency(t.amount)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
