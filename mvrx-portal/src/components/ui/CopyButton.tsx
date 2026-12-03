"use client";
import { useState } from "react";
import { buttonClass } from "./Button";

export function CopyButton({ value, label = "Copy", variant = "primary" }: { value: string; label?: string; variant?: "primary" | "secondary" }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={buttonClass(variant)}
      data-copy-value={value}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
        } catch {
          window.prompt("Copy this link", value);
        }
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
    >
      <span aria-live="polite">{copied ? "Copied" : label}</span>
    </button>
  );
}
