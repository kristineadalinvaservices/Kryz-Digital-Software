/** Makes free text safe to embed in a PostgREST or() filter. */
export function searchTerm(q: string | undefined | null): string | null {
  const s = (q ?? "").replace(/[,()*%\\:."']/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
  return s ? s : null;
}
