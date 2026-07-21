"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ZatGoApi } from "@zatgo/erpnext";
import { Button, ErrorState, LoadingState, PageHeader, StatCard } from "@zatgo/ui";
import { FileText, Receipt, Wallet } from "@zatgo/icons";
import { callZatGoApi } from "@/lib/call-zatgo-api";
import { money } from "@/lib/format";

type DashboardData = {
  ar_open?: number;
  ap_open?: number;
  ar_overdue?: number;
  ap_overdue?: number;
  open_receivables?: { id: string; name: string; party: string; outstanding: number; due_date?: string }[];
  open_payables?: { id: string; name: string; party: string; outstanding: number; due_date?: string }[];
  recent_sales_invoices?: { id: string; name: string; party: string; status: string; amount: number; date?: string }[];
};

export default function HomePage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<DashboardData | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const env = await callZatGoApi<DashboardData>(ZatGoApi.accounting.dashboardSummary);
      setData((env.data as DashboardData) || {});
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  if (loading) return <LoadingState label="Loading dashboard…" />;
  if (error) {
    return <ErrorState title="Dashboard unavailable" description={error} onRetry={() => void load()} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Money in, money out — at a glance."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link href="/invoices/new">New customer invoice</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/bills/new">New bill</Link>
            </Button>
            <Button asChild>
              <Link href="/payments">Record payment</Link>
            </Button>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Customers owe you" value={money(data?.ar_open)} icon={FileText} />
        <StatCard title="You owe suppliers" value={money(data?.ap_open)} icon={Receipt} />
        <StatCard title="Overdue (customers)" value={money(data?.ar_overdue)} icon={Wallet} />
        <StatCard title="Overdue (suppliers)" value={money(data?.ap_overdue)} icon={Wallet} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-3">
          <h2 className="text-lg font-medium">Open receivables</h2>
          <ul className="divide-y divide-[var(--color-border)] rounded-[var(--radius-lg)] border border-[var(--color-border)]">
            {(data?.open_receivables || []).length === 0 ? (
              <li className="px-4 py-6 text-sm text-[var(--color-muted-foreground)]">Nothing outstanding.</li>
            ) : (
              (data?.open_receivables || []).map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                  <div>
                    <Link className="font-medium underline-offset-2 hover:underline" href={`/invoices/${r.name}`}>
                      {r.name}
                    </Link>
                    <p className="text-[var(--color-muted-foreground)]">{r.party}</p>
                  </div>
                  <div className="text-right tabular-nums">
                    <p>{money(r.outstanding)}</p>
                    <p className="text-xs text-[var(--color-muted-foreground)]">{r.due_date || "—"}</p>
                  </div>
                </li>
              ))
            )}
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-medium">Open payables</h2>
          <ul className="divide-y divide-[var(--color-border)] rounded-[var(--radius-lg)] border border-[var(--color-border)]">
            {(data?.open_payables || []).length === 0 ? (
              <li className="px-4 py-6 text-sm text-[var(--color-muted-foreground)]">Nothing outstanding.</li>
            ) : (
              (data?.open_payables || []).map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                  <div>
                    <Link className="font-medium underline-offset-2 hover:underline" href={`/bills/${r.name}`}>
                      {r.name}
                    </Link>
                    <p className="text-[var(--color-muted-foreground)]">{r.party}</p>
                  </div>
                  <div className="text-right tabular-nums">
                    <p>{money(r.outstanding)}</p>
                    <p className="text-xs text-[var(--color-muted-foreground)]">{r.due_date || "—"}</p>
                  </div>
                </li>
              ))
            )}
          </ul>
        </section>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Recent customer invoices</h2>
        <ul className="divide-y divide-[var(--color-border)] rounded-[var(--radius-lg)] border border-[var(--color-border)]">
          {(data?.recent_sales_invoices || []).map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
              <div>
                <Link className="font-medium underline-offset-2 hover:underline" href={`/invoices/${r.name}`}>
                  {r.name}
                </Link>
                <p className="text-[var(--color-muted-foreground)]">
                  {r.party} · {r.status}
                </p>
              </div>
              <p className="tabular-nums">{money(r.amount)}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
