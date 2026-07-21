"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ZatGoApi } from "@zatgo/erpnext";
import {
  Button,
  DataTable,
  ErrorState,
  Input,
  Label,
  LoadingState,
  PageHeader,
} from "@zatgo/ui";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";
import { callZatGoApi } from "@/lib/call-zatgo-api";
import { money } from "@/lib/format";

type Journal = {
  id: string;
  name: string;
  title?: string;
  date?: string;
  total_debit?: number;
  total_credit?: number;
  docstatus?: number;
  status?: string;
};

type Account = { id: string; name: string; account_name?: string };
type Line = { account: string; debit: number; credit: number };

export default function JournalsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<Journal[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [lines, setLines] = useState<Line[]>([
    { account: "", debit: 0, credit: 0 },
    { account: "", debit: 0, credit: 0 },
  ]);
  const [remark, setRemark] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [jEnv, aEnv] = await Promise.all([
        callZatGoApi<Journal[]>(ZatGoApi.accounting.journalsList, { page: 1, page_size: 50 }),
        callZatGoApi<Account[]>(ZatGoApi.accounting.journalsListAccounts, { page: 1, page_size: 100 }),
      ]);
      setRows(Array.isArray(jEnv.data) ? jEnv.data : []);
      setAccounts(Array.isArray(aEnv.data) ? aEnv.data : []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load journals");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const columns = useMemo<ColumnDef<Journal>[]>(
    () => [
      {
        header: "Journal",
        cell: ({ row }) => (
          <Link className="font-medium underline-offset-2 hover:underline" href={`/journals/${row.original.name}`}>
            {row.original.name}
          </Link>
        ),
      },
      { header: "Title", accessorKey: "title" },
      { header: "Date", accessorKey: "date" },
      {
        header: "Debit",
        cell: ({ row }) => <span className="tabular-nums">{money(row.original.total_debit)}</span>,
      },
      {
        header: "Credit",
        cell: ({ row }) => <span className="tabular-nums">{money(row.original.total_credit)}</span>,
      },
      { header: "Status", accessorKey: "status" },
    ],
    [],
  );

  const debitTotal = lines.reduce((s, l) => s + Number(l.debit || 0), 0);
  const creditTotal = lines.reduce((s, l) => s + Number(l.credit || 0), 0);

  const onCreate = async () => {
    const valid = lines.filter((l) => l.account && (l.debit > 0 || l.credit > 0));
    if (valid.length < 2) {
      toast.error("Need at least two account lines");
      return;
    }
    if (Math.abs(debitTotal - creditTotal) > 0.005) {
      toast.error("Debit and credit must match");
      return;
    }
    setBusy(true);
    try {
      const env = await callZatGoApi<{ name: string }>(ZatGoApi.accounting.journalsCreate, {
        accounts: valid,
        user_remark: remark || undefined,
      });
      const name = (env.data as { name?: string })?.name;
      toast.success(name ? `Journal ${name} created` : "Journal created");
      setLines([
        { account: "", debit: 0, credit: 0 },
        { account: "", debit: 0, credit: 0 },
      ]);
      setRemark("");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Create failed");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingState label="Loading journals…" />;
  if (error) return <ErrorState title="Journals unavailable" description={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-6">
      <PageHeader title="Journals" description="Simple double-entry adjustments." />

      <section className="space-y-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] p-4">
        <h2 className="text-lg font-medium">New journal</h2>
        <div className="space-y-1">
          <Label htmlFor="remark">Note</Label>
          <Input id="remark" value={remark} onChange={(e) => setRemark(e.target.value)} />
        </div>
        {lines.map((line, idx) => (
          <div key={idx} className="grid gap-2 sm:grid-cols-3">
            <select
              className="h-10 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-transparent px-3 text-sm"
              value={line.account}
              onChange={(e) =>
                setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, account: e.target.value } : l)))
              }
            >
              <option value="">Account…</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.account_name || a.name}
                </option>
              ))}
            </select>
            <Input
              type="number"
              min={0}
              step="any"
              placeholder="Debit"
              value={line.debit || ""}
              onChange={(e) =>
                setLines((prev) =>
                  prev.map((l, i) =>
                    i === idx ? { ...l, debit: Number(e.target.value), credit: 0 } : l,
                  ),
                )
              }
            />
            <Input
              type="number"
              min={0}
              step="any"
              placeholder="Credit"
              value={line.credit || ""}
              onChange={(e) =>
                setLines((prev) =>
                  prev.map((l, i) =>
                    i === idx ? { ...l, credit: Number(e.target.value), debit: 0 } : l,
                  ),
                )
              }
            />
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <Button
            variant="outline"
            onClick={() => setLines((prev) => [...prev, { account: "", debit: 0, credit: 0 }])}
          >
            Add line
          </Button>
          <span className="tabular-nums text-[var(--color-muted-foreground)]">
            Debit {money(debitTotal)} · Credit {money(creditTotal)}
          </span>
          <Button disabled={busy} onClick={() => void onCreate()}>
            Save draft
          </Button>
        </div>
      </section>

      <DataTable data={rows} columns={columns} emptyMessage="No journals yet." />
    </div>
  );
}
