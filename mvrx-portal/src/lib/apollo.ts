import "server-only";
import { createAdminClient } from "./supabase/admin";
import { toPreview, type ApolloContact, type ApolloPreview } from "./domain/apollo";

const DEFAULT_BASE = "https://api.apollo.io";

function baseUrl() {
  // Override only for local tests against a mock server.
  return (process.env.APOLLO_API_BASE_URL || DEFAULT_BASE).replace(/\/$/, "");
}

/** Reads the Apollo key. Server only: the key is never sent to the browser. */
export async function getApolloKey(): Promise<string | null> {
  const admin = createAdminClient();
  const { data } = await admin.from("integration_secrets").select("api_key").eq("provider", "apollo").maybeSingle();
  return data?.api_key ?? null;
}

export class ApolloError extends Error {}

/**
 * Searches contacts already saved in the team's Apollo workspace
 * (Apollo "Search for Contacts": POST /api/v1/contacts/search). Uses no Apollo credits.
 */
export async function searchApolloContacts(apiKey: string, q: string, page = 1, perPage = 25): Promise<{ contacts: ApolloPreview[]; totalPages: number; total: number }> {
  let res: Response;
  try {
    res = await fetch(`${baseUrl()}/api/v1/contacts/search`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Cache-Control": "no-cache", accept: "application/json", "x-api-key": apiKey },
      body: JSON.stringify({ q_keywords: q || undefined, page, per_page: perPage, sort_by_field: "contact_last_activity_date", sort_ascending: false }),
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
  } catch {
    throw new ApolloError("Could not reach Apollo. Try again in a minute.");
  }
  if (res.status === 401 || res.status === 403) throw new ApolloError("Apollo rejected the API key. An admin can update it in Settings.");
  if (res.status === 429) throw new ApolloError("Apollo rate limit reached. Wait a minute and try again.");
  if (!res.ok) throw new ApolloError(`Apollo returned an error (${res.status}).`);
  const json = (await res.json()) as { contacts?: ApolloContact[]; pagination?: { total_pages?: number; total_entries?: number } };
  const contacts = (json.contacts ?? []).filter((c) => c && c.id).map(toPreview);
  return { contacts, totalPages: json.pagination?.total_pages ?? 1, total: json.pagination?.total_entries ?? contacts.length };
}
