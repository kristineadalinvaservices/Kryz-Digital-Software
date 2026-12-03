/**
 * MVRX Labs brand settings. No official logo, colour or type files were supplied,
 * so the portal uses an editable text wordmark. When official assets arrive:
 *  - put the files in public/brand/ (unmodified) and set `logoSrc`,
 *  - update the colour tokens in src/app/globals.css (the @theme block),
 *  - update fonts in src/app/layout.tsx.
 */
export const brand = {
  name: "MVRX Labs",
  wordmark: { primary: "MVRX", secondary: "Labs" },
  product: "Operations Portal",
  /** Set to e.g. "/brand/mvrx-logo.svg" once an official logo exists. */
  logoSrc: null as string | null,
};
