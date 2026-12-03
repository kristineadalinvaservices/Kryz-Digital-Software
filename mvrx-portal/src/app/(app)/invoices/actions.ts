"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireCapability } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { handle, str, oneOf, date, num, url, uuid, ok, dbFail, FormError } from "@/lib/forms";
import { uploadPrivateFile } from "@/lib/files";
import { CURRENCIES, INVOICE_STATUSES } from "@/lib/domain/invoices";

function fields(fd: FormData) {
  const kind = oneOf(fd, "kind", ["client", "contractor"] as const);
  const party = uuid(fd, "party_id", false);
  if (!party) throw new FormError("party_id", kind === "client" ? "Choose a client." : "Choose a contractor.");
  const periodStart = date(fd, "period_start");
  const periodEnd = date(fd, "period_end");
  if (periodStart && periodEnd && periodEnd < periodStart) throw new FormError("period_end", "The billing period ends before it starts.");
  return {
    kind,
    client_id: kind === "client" ? party : null,
    team_member_id: kind === "contractor" ? party : null,
    invoice_number: str(fd, "invoice_number", { max: 60, required: "Invoice number is required." })!,
    amount: num(fd, "amount", "Amount is required.")!,
    currency: oneOf(fd, "currency", CURRENCIES),
    due_date: date(fd, "due_date"),
    status: oneOf(fd, "status", INVOICE_STATUSES, "Pending"),
    period_start: periodStart,
    period_end: periodEnd,
    hours: num(fd, "hours"),
    rate: num(fd, "rate"),
    document_url: url(fd, "document_url"),
    notes: str(fd, "notes", { max: 5000 }),
  };
}

export const recordInvoice = handle(async (fd) => {
  await requireCapability("viewInvoices");
  const supabase = await createClient();
  const values = fields(fd);
  const file_path = await uploadPrivateFile(supabase, "invoices", values.kind, fd.get("file"));
  const { data, error } = await supabase.from("invoices").insert({ ...values, file_path, paid_at: values.status === "Paid" ? new Date().toISOString() : null }).select("id").single();
  if (error) {
    if (file_path) await supabase.storage.from("invoices").remove([file_path]);
    return dbFail(error, "An invoice with that number already exists.");
  }
  revalidatePath("/invoices");
  redirect(`/invoices/${data.id}`);
});

export const updateInvoice = handle(async (fd) => {
  await requireCapability("viewInvoices");
  const id = uuid(fd, "id")!;
  const supabase = await createClient();
  const values = fields(fd);
  const { data: before } = await supabase.from("invoices").select("status, paid_at, file_path").eq("id", id).single();
  const file_path = await uploadPrivateFile(supabase, "invoices", values.kind, fd.get("file"));
  const { error } = await supabase.from("invoices").update({
    ...values,
    ...(file_path ? { file_path } : {}),
    paid_at: values.status === "Paid" ? before?.paid_at ?? new Date().toISOString() : null,
  }).eq("id", id);
  if (error) return dbFail(error, "An invoice with that number already exists.");
  if (file_path && before?.file_path) await supabase.storage.from("invoices").remove([before.file_path]);
  revalidatePath("/invoices");
  revalidatePath(`/invoices/${id}`);
  return ok("Invoice saved.");
});

export const setInvoiceStatus = handle(async (fd) => {
  await requireCapability("viewInvoices");
  const id = uuid(fd, "id")!;
  const status = oneOf(fd, "status", INVOICE_STATUSES);
  const supabase = await createClient();
  const { error } = await supabase.from("invoices").update({ status, paid_at: status === "Paid" ? new Date().toISOString() : null }).eq("id", id);
  if (error) return dbFail(error);
  revalidatePath("/invoices");
  revalidatePath(`/invoices/${id}`);
  revalidatePath("/");
  return ok(status === "Paid" ? "Marked as paid." : `Marked as ${status.toLowerCase()}.`);
});
