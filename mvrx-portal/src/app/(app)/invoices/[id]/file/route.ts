import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Opens an uploaded invoice through a short-lived signed link. RLS limits this to finance. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return new NextResponse("Not found", { status: 404 });
  const supabase = await createClient();
  const { data: inv } = await supabase.from("invoices").select("file_path").eq("id", id).maybeSingle();
  if (!inv?.file_path) return new NextResponse("Not found", { status: 404 });
  const { data, error } = await supabase.storage.from("invoices").createSignedUrl(inv.file_path, 60);
  if (error || !data) return new NextResponse("Not found", { status: 404 });
  return NextResponse.redirect(data.signedUrl, { headers: { "Cache-Control": "no-store" } });
}
