import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { api, ApiError } from "../api/client";
import type { BankAccount } from "../api/types";
import { Card } from "../components/Card";
import { formatCurrency } from "../lib/format";

export function WithdrawPage() {
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [bankAccountId, setBankAccountId] = useState("");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get<{ accounts: BankAccount[] }>("/bank-accounts").then((res) => {
      setAccounts(res.accounts);
      const primary = res.accounts.find((a) => a.isPrimary) ?? res.accounts[0];
      if (primary) setBankAccountId(primary.id);
    });
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);
    try {
      const res = await api.post<{ balance: number }>("/withdrawals", {
        bankAccountId,
        amount: Number(amount),
      });
      setSuccess(`Withdrawal complete. New balance: ${formatCurrency(res.balance)}`);
      setAmount("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  if (accounts.length === 0) {
    return (
      <Card>
        <h1 className="mb-2 text-xl font-semibold text-slate-900">Withdraw</h1>
        <p className="text-sm text-slate-500">
          Link a bank account before withdrawing.{" "}
          <Link to="/bank-accounts" className="font-medium text-indigo-600 hover:underline">
            Link one now
          </Link>
          .
        </p>
      </Card>
    );
  }

  return (
    <Card className="max-w-md">
      <h1 className="mb-4 text-xl font-semibold text-slate-900">Withdraw funds</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="withdrawAccount" className="mb-1 block text-sm font-medium text-slate-700">
            To bank account
          </label>
          <select
            id="withdrawAccount"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            value={bankAccountId}
            onChange={(e) => setBankAccountId(e.target.value)}
          >
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.bankName} {a.nickname ? `(${a.nickname})` : ""} &middot; {a.accountNumber}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="withdrawAmount" className="mb-1 block text-sm font-medium text-slate-700">
            Amount (USD)
          </label>
          <input
            id="withdrawAmount"
            type="number"
            min="0.01"
            step="0.01"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        {success && <p className="text-sm text-emerald-600">{success}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-md bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {loading ? "Withdrawing..." : "Withdraw"}
        </button>
      </form>
    </Card>
  );
}
