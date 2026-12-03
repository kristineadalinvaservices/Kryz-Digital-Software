import "server-only";
import { PermissionError } from "./auth";
import type { ActionState } from "./action-state";
import { isValidISODate } from "./domain/dates";

export class FormError extends Error {
  constructor(public field: string, message: string) {
    super(message);
  }
}

export function str(fd: FormData, name: string, opts: { max?: number; required?: string } = {}): string | null {
  const v = fd.get(name);
  const s = typeof v === "string" ? v.trim() : "";
  if (!s) {
    if (opts.required) throw new FormError(name, opts.required);
    return null;
  }
  if (s.length > (opts.max ?? 500)) throw new FormError(name, `${name.replace(/_/g, " ")} is too long.`);
  return s;
}

export function oneOf<T extends string>(fd: FormData, name: string, allowed: readonly T[], fallback?: T): T {
  const v = str(fd, name);
  if (v && (allowed as readonly string[]).includes(v)) return v as T;
  if (!v && fallback !== undefined) return fallback;
  throw new FormError(name, `Choose a valid ${name.replace(/_/g, " ")}.`);
}

export function optionalOneOf<T extends string>(fd: FormData, name: string, allowed: readonly T[]): T | null {
  const v = str(fd, name);
  if (!v) return null;
  if ((allowed as readonly string[]).includes(v)) return v as T;
  throw new FormError(name, `Choose a valid ${name.replace(/_/g, " ")}.`);
}

export function date(fd: FormData, name: string, required?: string): string | null {
  const v = str(fd, name, { max: 10, required });
  if (!v) return null;
  if (!isValidISODate(v)) throw new FormError(name, "Use a valid date.");
  return v;
}

export function num(fd: FormData, name: string, required?: string): number | null {
  const v = str(fd, name, { max: 20, required });
  if (v === null) return null;
  const n = Number(v.replace(/,/g, ""));
  if (!Number.isFinite(n) || n < 0 || n > 1e10) throw new FormError(name, "Enter a valid number.");
  return Math.round(n * 100) / 100;
}

export function url(fd: FormData, name: string): string | null {
  const v = str(fd, name, { max: 1000 });
  if (!v) return null;
  const withScheme = /^https?:\/\//i.test(v) ? v : `https://${v}`;
  try {
    const u = new URL(withScheme);
    if (u.protocol !== "http:" && u.protocol !== "https:") throw new Error();
    return u.toString();
  } catch {
    throw new FormError(name, "Enter a valid link starting with https://");
  }
}

export function email(fd: FormData, name: string): string | null {
  const v = str(fd, name, { max: 254 });
  if (!v) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) throw new FormError(name, "Enter a valid email address.");
  return v.toLowerCase();
}

export function uuid(fd: FormData, name: string, required = true): string | null {
  const v = str(fd, name, { max: 36 });
  if (!v) {
    if (required) throw new FormError(name, "Missing record.");
    return null;
  }
  if (!/^[0-9a-f-]{36}$/i.test(v)) throw new FormError(name, "Invalid record.");
  return v;
}

export function bool(fd: FormData, name: string): boolean {
  const v = fd.get(name);
  return v === "on" || v === "true" || v === "1";
}

export const ok = (message?: string): ActionState => ({ status: "ok", message, at: Date.now() });
export const fail = (message: string, fieldErrors?: Record<string, string>): ActionState => ({ status: "error", message, fieldErrors, at: Date.now() });

type PgError = { code?: string; message?: string } | null;

/** Turns a database error into plain language without leaking internals. */
export function dbFail(error: PgError, duplicate = "That record already exists."): ActionState {
  if (!error) return fail("Something went wrong. Please try again.");
  if (error.code === "23505") return fail(duplicate);
  if (error.code === "42501" || error.code === "PGRST301") return fail("You do not have permission to do that.");
  if (error.code === "23514" || error.code === "22023") return fail("Some details are not valid. Please check the form.");
  if (error.code === "PGRST116") return fail("That record was not found, or you do not have access to it.");
  return fail("Something went wrong. Please try again.");
}

/** Wraps a server action so validation and permission errors become friendly messages. */
export function handle(fn: (fd: FormData) => Promise<ActionState>) {
  return async (_prev: ActionState, fd: FormData): Promise<ActionState> => {
    try {
      return await fn(fd);
    } catch (e) {
      if (e instanceof FormError) return fail(e.message, { [e.field]: e.message });
      if (e instanceof PermissionError) return fail(e.message);
      throw e; // includes Next.js redirect() signals
    }
  };
}
