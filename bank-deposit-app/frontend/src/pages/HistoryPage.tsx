import { useEffect, useState } from "react";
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

export function HistoryPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  useEffect(() => {
    api
      .get<{ transactions: Transaction[] }>("/wallet/transactions?limit=200")
      .then((res) => setTransactions(res.transactions));
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-slate-900">Transaction history</h1>
      <Card>
        {transactions.length === 0 ? (
          <p className="text-sm text-slate-500">No transactions yet.</p>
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
                <div className="text-right">
                  <p className={`font-medium ${t.amount >= 0 ? "text-emerald-600" : "text-slate-900"}`}>
                    {t.amount >= 0 ? "+" : ""}
                    {formatCurrency(t.amount)}
                  </p>
                  <p className="text-xs text-slate-400">Balance: {formatCurrency(t.balanceAfter)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
