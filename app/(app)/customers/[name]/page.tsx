"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ZatGoApi } from "@zatgo/erpnext";
import { Button, ErrorState, LoadingState, PageHeader } from "@zatgo/ui";
import { callZatGoApi } from "@/lib/call-zatgo-api";

type Customer = {
  id: string;
  name: string;
  customer_name?: string;
  customer_type?: string;
  territory?: string;
  email?: string;
  phone?: string;
  customer_group?: string;
};

export default function CustomerDetailPage() {
  const params = useParams<{ name: string }>();
  const name = decodeURIComponent(params.name);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [row, setRow] = useState<Customer | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const env = await callZatGoApi<Customer>(ZatGoApi.accounting.customersGet, { name });
      setRow((env.data as Customer) || null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [name]);

  if (loading) return <LoadingState label="Loading customer…" />;
  if (error) return <ErrorState title="Customer unavailable" description={error} onRetry={() => void load()} />;
  if (!row) return <ErrorState title="Not found" description="Customer not found" />;

  return (
    <div className="space-y-6">
      <PageHeader
        title={row.name}
        description={row.customer_type || "Customer"}
        actions={
          <Button variant="outline" asChild>
            <Link href="/customers">Back</Link>
          </Button>
        }
      />
      <dl className="grid gap-3 sm:grid-cols-2">
        {[
          ["Group", row.customer_group],
          ["Territory", row.territory],
          ["Email", row.email],
          ["Phone", row.phone],
        ].map(([label, value]) => (
          <div key={String(label)} className="rounded-[var(--radius-lg)] border border-[var(--color-border)] px-4 py-3">
            <dt className="text-xs text-[var(--color-muted-foreground)]">{label}</dt>
            <dd className="font-medium">{value || "—"}</dd>
          </div>
        ))}
      </dl>
      <Button asChild>
        <Link href={`/invoices/new?customer=${encodeURIComponent(row.id)}`}>New invoice</Link>
      </Button>
    </div>
  );
}
