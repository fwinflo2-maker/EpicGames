import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { api, ApiError } from "../api/client";
import type { BankAccount } from "../api/types";
import { Card } from "../components/Card";
import { formatDate } from "../lib/format";

export function BankAccountsPage() {
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [routingNumber, setRoutingNumber] = useState("");
  const [nickname, setNickname] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function loadAccounts() {
    const res = await api.get<{ accounts: BankAccount[] }>("/bank-accounts");
    setAccounts(res.accounts);
  }

  useEffect(() => {
    loadAccounts();
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await api.post("/bank-accounts", {
        bankName,
        accountNumber,
        routingNumber,
        nickname: nickname || undefined,
      });
      setBankName("");
      setAccountNumber("");
      setRoutingNumber("");
      setNickname("");
      await loadAccounts();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  async function handleRemove(id: string) {
    await api.delete(`/bank-accounts/${id}`);
    await loadAccounts();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-slate-900">Bank Accounts</h1>

      <Card>
        <h2 className="mb-4 text-lg font-medium text-slate-900">Linked accounts</h2>
        {accounts.length === 0 ? (
          <p className="text-sm text-slate-500">No bank accounts linked yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {accounts.map((a) => (
              <li key={a.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="font-medium text-slate-900">
                    {a.bankName} {a.nickname && <span className="text-slate-500">({a.nickname})</span>}
                    {a.isPrimary && (
                      <span className="ml-2 rounded bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
                        Primary
                      </span>
                    )}
                  </p>
                  <p className="text-sm text-slate-500">
                    {a.accountNumber} &middot; linked {formatDate(a.createdAt)}
                  </p>
                </div>
                <button
                  onClick={() => handleRemove(a.id)}
                  className="text-sm font-medium text-red-600 hover:underline"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <h2 className="mb-4 text-lg font-medium text-slate-900">Link a new bank account</h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="bankName" className="mb-1 block text-sm font-medium text-slate-700">
              Bank name
            </label>
            <input
              id="bankName"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              required
            />
          </div>
          <div>
            <label htmlFor="nickname" className="mb-1 block text-sm font-medium text-slate-700">
              Nickname (optional)
            </label>
            <input
              id="nickname"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="accountNumber" className="mb-1 block text-sm font-medium text-slate-700">
              Account number
            </label>
            <input
              id="accountNumber"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              inputMode="numeric"
              required
            />
          </div>
          <div>
            <label htmlFor="routingNumber" className="mb-1 block text-sm font-medium text-slate-700">
              Routing number
            </label>
            <input
              id="routingNumber"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              value={routingNumber}
              onChange={(e) => setRoutingNumber(e.target.value)}
              inputMode="numeric"
              required
            />
          </div>
          {error && <p className="sm:col-span-2 text-sm text-red-600">{error}</p>}
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={loading}
              className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {loading ? "Linking..." : "Link account"}
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
}
