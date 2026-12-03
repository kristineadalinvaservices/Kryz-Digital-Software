export const CURRENCIES = ["GBP", "USD", "INR"] as const;
export type Currency = (typeof CURRENCIES)[number];
export const INVOICE_STATUSES = ["Pending", "Approved", "Paid"] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];
export type InvoiceDisplayStatus = InvoiceStatus | "Overdue";

type InvoiceLike = { status: string; due_date: string | null; amount: number | string; currency: string };

export function isOverdue(inv: Pick<InvoiceLike, "status" | "due_date">, today: string): boolean {
  return inv.status !== "Paid" && !!inv.due_date && inv.due_date < today;
}

export function displayStatus(inv: Pick<InvoiceLike, "status" | "due_date">, today: string): InvoiceDisplayStatus {
  return isOverdue(inv, today) ? "Overdue" : (inv.status as InvoiceStatus);
}

export type CurrencyTotals = { outstanding: number; overdue: number; paid: number; count: number };

/** Totals per currency. Currencies are never converted or mixed. Amounts are summed in pence/paise. */
export function totalsByCurrency(invoices: InvoiceLike[], today: string): Record<Currency, CurrencyTotals> {
  const minor: Record<Currency, { outstanding: number; overdue: number; paid: number; count: number }> = {
    GBP: { outstanding: 0, overdue: 0, paid: 0, count: 0 },
    USD: { outstanding: 0, overdue: 0, paid: 0, count: 0 },
    INR: { outstanding: 0, overdue: 0, paid: 0, count: 0 },
  };
  for (const inv of invoices) {
    const c = inv.currency as Currency;
    if (!minor[c]) continue;
    const cents = Math.round(Number(inv.amount) * 100);
    minor[c].count += 1;
    if (inv.status === "Paid") minor[c].paid += cents;
    else {
      minor[c].outstanding += cents;
      if (isOverdue(inv, today)) minor[c].overdue += cents;
    }
  }
  const out = {} as Record<Currency, CurrencyTotals>;
  for (const c of CURRENCIES) {
    out[c] = {
      outstanding: minor[c].outstanding / 100,
      overdue: minor[c].overdue / 100,
      paid: minor[c].paid / 100,
      count: minor[c].count,
    };
  }
  return out;
}

export function formatMoney(amount: number | string, currency: string): string {
  const locale = currency === "INR" ? "en-IN" : currency === "USD" ? "en-US" : "en-GB";
  return new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: 2 }).format(Number(amount));
}
