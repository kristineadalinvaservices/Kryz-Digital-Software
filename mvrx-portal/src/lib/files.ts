import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { FormError } from "./forms";

const ALLOWED: Record<string, string> = {
  "application/pdf": "pdf",
  "image/png": "png",
  "image/jpeg": "jpg",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
};
export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

/** Uploads an optional file to a private bucket. Returns the storage path, or null if no file was chosen. */
export async function uploadPrivateFile(
  supabase: SupabaseClient, bucket: "invoices" | "hr-private", folder: string, file: FormDataEntryValue | null, allowDocx = false,
): Promise<string | null> {
  if (!file || typeof file === "string" || file.size === 0) return null;
  const ext = ALLOWED[file.type];
  if (!ext || (ext === "docx" && !allowDocx)) throw new FormError("file", allowDocx ? "Upload a PDF, Word, PNG or JPG file." : "Upload a PDF, PNG or JPG file.");
  if (file.size > MAX_UPLOAD_BYTES) throw new FormError("file", "Files must be 20 MB or smaller.");
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw new FormError("file", "The file could not be uploaded. Please try again.");
  return path;
}
