"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ZatGoApi } from "@zatgo/erpnext";
import { Button, Input, Label, LoadingState, PageHeader } from "@zatgo/ui";
import { toast } from "sonner";
import { callZatGoApi } from "@/lib/call-zatgo-api";

type Party = { id: string; name: string };
type Item = { id: string; name: string; item_code?: string; rate?: number };
type Line = { item_code: string; qty: number; rate: number };

function NewInvoiceForm() {
  const router = useRouter();
  const search = useSearchParams();
  const [customers, setCustomers] = useState<Party[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [customer, setCustomer] = useState(search.get("customer") || "");
  const [lines, setLines] = useState<Line[]>([{ item_code: "", qty: 1, rate: 0 }]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const [cEnv, iEnv] = await Promise.all([
          callZatGoApi<Party[]>(ZatGoApi.accounting.customersList, { page: 1, page_size: 100 }),
          callZatGoApi<Item[]>(ZatGoApi.accounting.invoicesListItems, { page: 1, page_size: 100 }),
        ]);
        setCustomers(Array.isArray(cEnv.data) ? cEnv.data : []);
        setItems(Array.isArray(iEnv.data) ? iEnv.data : []);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Failed to load form data");
      }
    })();
  }, []);

  const onSave = async () => {
    if (!customer) {
      toast.error("Pick a customer");
      return;
    }
    const valid = lines.filter((l) => l.item_code && l.qty > 0);
    if (!valid.length) {
      toast.error("Add at least one item");
      return;
    }
    setBusy(true);
    try {
      const env = await callZatGoApi<{ name: string }>(ZatGoApi.accounting.invoicesCreate, {
        customer,
        items: valid,
      });
      const name = (env.data as { name?: string })?.name;
      toast.success("Draft invoice created");
      router.replace(name ? `/invoices/${encodeURIComponent(name)}` : "/invoices");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Create failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="New customer invoice"
        description="Create a draft invoice, then submit when ready."
        actions={
          <Button variant="outline" asChild>
            <Link href="/invoices">Cancel</Link>
          </Button>
        }
      />

      <div className="max-w-xl space-y-2">
        <Label htmlFor="customer">Customer</Label>
        <select
          id="customer"
          className="h-10 w-full rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-transparent px-3 text-sm"
          value={customer}
          onChange={(e) => setCustomer(e.target.value)}
        >
          <option value="">Select…</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-medium">Lines</h2>
        {lines.map((line, idx) => (
          <div key={idx} className="grid gap-2 sm:grid-cols-4">
            <select
              className="h-10 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-transparent px-3 text-sm sm:col-span-2"
              value={line.item_code}
              onChange={(e) => {
                const code = e.target.value;
                const item = items.find((i) => (i.item_code || i.id) === code);
                setLines((prev) =>
                  prev.map((l, i) =>
                    i === idx ? { ...l, item_code: code, rate: Number(item?.rate || l.rate || 0) } : l,
                  ),
                );
              }}
            >
              <option value="">Item…</option>
              {items.map((it) => (
                <option key={it.id} value={it.item_code || it.id}>
                  {it.name}
                </option>
              ))}
            </select>
            <Input
              type="number"
              min={0}
              step="any"
              value={line.qty}
              onChange={(e) =>
                setLines((prev) =>
                  prev.map((l, i) => (i === idx ? { ...l, qty: Number(e.target.value) } : l)),
                )
              }
            />
            <Input
              type="number"
              min={0}
              step="any"
              value={line.rate}
              onChange={(e) =>
                setLines((prev) =>
                  prev.map((l, i) => (i === idx ? { ...l, rate: Number(e.target.value) } : l)),
                )
              }
            />
          </div>
        ))}
        <Button
          variant="outline"
          onClick={() => setLines((prev) => [...prev, { item_code: "", qty: 1, rate: 0 }])}
        >
          Add line
        </Button>
      </div>

      <Button disabled={busy} onClick={() => void onSave()}>
        Save draft
      </Button>
    </div>
  );
}

export default function NewInvoicePage() {
  return (
    <Suspense fallback={<LoadingState label="Loading…" />}>
      <NewInvoiceForm />
    </Suspense>
  );
}
