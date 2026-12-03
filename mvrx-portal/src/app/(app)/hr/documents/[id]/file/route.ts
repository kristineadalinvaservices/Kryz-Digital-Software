import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f-]{36}$/;

/** Opens a private HR file via a 60 second signed link. Table and storage RLS decide who may open it. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  let path: string | null = null;
  if (id.startsWith("contract-") && UUID.test(id.slice(9))) {
    const { data } = await supabase.from("team_member_private").select("contract_file_path").eq("team_member_id", id.slice(9)).maybeSingle();
    path = data?.contract_file_path ?? null;
  } else if (UUID.test(id)) {
    const { data } = await supabase.from("hr_documents").select("file_path").eq("id", id).maybeSingle();
    path = data?.file_path ?? null;
  }
  if (!path) return new NextResponse("Not found", { status: 404 });
  const { data, error } = await supabase.storage.from("hr-private").createSignedUrl(path, 60);
  if (error || !data) return new NextResponse("Not found", { status: 404 });
  return NextResponse.redirect(data.signedUrl, { headers: { "Cache-Control": "no-store" } });
}
