import { useState } from "react";
import type { FormEvent } from "react";
import { api, ApiError } from "../api/client";
import { Card } from "../components/Card";
import { formatCurrency } from "../lib/format";

export function TransferPage() {
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);
    try {
      const res = await api.post<{ balance: number; transfer: { recipient: string; amount: number } }>(
        "/transfers",
        { recipient, amount: Number(amount), note: note || undefined }
      );
      setSuccess(
        `Sent ${formatCurrency(res.transfer.amount)} to @${res.transfer.recipient}. New balance: ${formatCurrency(
          res.balance
        )}`
      );
      setAmount("");
      setNote("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="max-w-md">
      <h1 className="mb-1 text-xl font-semibold text-slate-900">Send money</h1>
      <p className="mb-4 text-sm text-slate-500">
        Funds are deposited straight into the recipient's wallet balance.
      </p>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="recipient" className="mb-1 block text-sm font-medium text-slate-700">
            Recipient username or email
          </label>
          <input
            id="recipient"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
            required
          />
        </div>
        <div>
          <label htmlFor="transferAmount" className="mb-1 block text-sm font-medium text-slate-700">
            Amount (USD)
          </label>
          <input
            id="transferAmount"
            type="number"
            min="0.01"
            step="0.01"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </div>
        <div>
          <label htmlFor="note" className="mb-1 block text-sm font-medium text-slate-700">
            Note (optional)
          </label>
          <input
            id="note"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={200}
          />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        {success && <p className="text-sm text-emerald-600">{success}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-md bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {loading ? "Sending..." : "Send"}
        </button>
      </form>
    </Card>
  );
}
