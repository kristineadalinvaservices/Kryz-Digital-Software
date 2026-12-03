import { brand } from "@/brand/brand";

/** Editable MVRX Labs wordmark (text, not an image). See src/brand/brand.ts. */
export function Wordmark({ size = "md", showProduct = false }: { size?: "sm" | "md" | "lg"; showProduct?: boolean }) {
  const text = size === "lg" ? "text-3xl" : size === "sm" ? "text-base" : "text-xl";
  if (brand.logoSrc) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={brand.logoSrc} alt={brand.name} className={size === "lg" ? "h-10" : "h-7"} />;
  }
  return (
    <span className="inline-flex flex-col leading-none" aria-label={brand.name}>
      <span className={`font-display ${text} font-bold tracking-tight`} aria-hidden>
        {brand.wordmark.primary}
        <span className="text-accent">.</span>
        <span className="ml-1 font-medium text-muted">{brand.wordmark.secondary}</span>
      </span>
      {showProduct && <span className="mt-1.5 text-[11px] uppercase tracking-[0.18em] text-faint" aria-hidden>{brand.product}</span>}
    </span>
  );
}
