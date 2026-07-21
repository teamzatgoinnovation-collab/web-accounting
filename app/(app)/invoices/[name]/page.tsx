"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ZatGoApi } from "@zatgo/erpnext";
import { Button, ErrorState, LoadingState, PageHeader } from "@zatgo/ui";
import { toast } from "sonner";
import { callZatGoApi } from "@/lib/call-zatgo-api";
import { money } from "@/lib/format";

type Invoice = {
  id: string;
  name: string;
  customer?: string;
  status?: string;
  amount?: number;
  outstanding?: number;
  date?: string;
  items?: { item_code: string; item_name?: string; qty: number; rate: number; amount: number }[];
};

export default function InvoiceDetailPage() {
  const params = useParams<{ name: string }>();
  const name = decodeURIComponent(params.name);
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [row, setRow] = useState<Invoice | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const env = await callZatGoApi<Invoice>(ZatGoApi.accounting.invoicesGet, { name });
      setRow((env.data as Invoice) || null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [name]);

  const onSubmit = async () => {
    setBusy(true);
    try {
      await callZatGoApi(ZatGoApi.accounting.invoicesSubmit, { name });
      toast.success("Invoice submitted");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Submit failed");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingState label="Loading invoice…" />;
  if (error) return <ErrorState title="Invoice unavailable" description={error} onRetry={() => void load()} />;
  if (!row) return <ErrorState title="Not found" description="Invoice not found" />;

  const isDraft = (row.status || "").toLowerCase() === "draft";

  return (
    <div className="space-y-6">
      <PageHeader
        title={row.name}
        description={`${row.customer || "—"} · ${row.status || "—"}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" asChild>
              <Link href="/invoices">Back</Link>
            </Button>
            {isDraft ? (
              <Button disabled={busy} onClick={() => void onSubmit()}>
                Submit
              </Button>
            ) : null}
            {(row.outstanding || 0) > 0 && !isDraft ? (
              <Button
                onClick={() =>
                  router.push(`/payments?receive=${encodeURIComponent(row.name)}&amount=${row.outstanding}`)
                }
              >
                Receive payment
              </Button>
            ) : null}
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] px-4 py-3">
          <p className="text-xs text-[var(--color-muted-foreground)]">Amount</p>
          <p className="text-xl font-semibold tabular-nums">{money(row.amount)}</p>
        </div>
        <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] px-4 py-3">
          <p className="text-xs text-[var(--color-muted-foreground)]">Outstanding</p>
          <p className="text-xl font-semibold tabular-nums">{money(row.outstanding)}</p>
        </div>
        <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] px-4 py-3">
          <p className="text-xs text-[var(--color-muted-foreground)]">Date</p>
          <p className="text-xl font-semibold">{row.date || "—"}</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)]">
        <table className="w-full text-sm">
          <thead className="bg-[var(--color-muted)] text-left">
            <tr>
              <th className="px-4 py-2">Item</th>
              <th className="px-4 py-2">Qty</th>
              <th className="px-4 py-2">Rate</th>
              <th className="px-4 py-2">Amount</th>
            </tr>
          </thead>
          <tbody>
            {(row.items || []).map((item, i) => (
              <tr key={`${item.item_code}-${i}`} className="border-t border-[var(--color-border)]">
                <td className="px-4 py-2">{item.item_name || item.item_code}</td>
                <td className="px-4 py-2 tabular-nums">{item.qty}</td>
                <td className="px-4 py-2 tabular-nums">{money(item.rate)}</td>
                <td className="px-4 py-2 tabular-nums">{money(item.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
