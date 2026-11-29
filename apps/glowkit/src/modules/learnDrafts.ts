/**
 * UNVERIFIED EDUCATIONAL DRAFTS. NOT FOR PUBLIC RELEASE.
 *
 * Written by an AI assistant as placeholders. None of this has been reviewed by a dermatologist,
 * cosmetic chemist or other qualified professional. This module is only bundled when the build
 * sets VITE_INCLUDE_UNVERIFIED=true (the internal preview build). The production build never
 * includes it; scripts/glowkit-check.mjs fails if any draft text reaches apps/glowkit/dist.
 *
 * To publish a guide: have it reviewed, record reviewer + date, set verified: true, and move it
 * to a reviewed content file that is imported unconditionally.
 */
export interface Guide {
  id: string;
  title: string;
  summary: string;
  body: string[];
  verified: false;
  reviewNote: string;
}

export const DRAFT_GUIDES: Guide[] = [
  {
    id: 'pao-symbol',
    title: 'Reading the open jar symbol',
    summary: 'What the number on the little open jar means.',
    body: [
      'Many cosmetics show a small open jar icon with a number and the letter M, such as 6M or 12M.',
      'It is the period after opening: the number of months the maker suggests using the product once it has been opened.',
      'GlowKit uses that number with the date you opened the product to estimate a use by date.',
    ],
    verified: false,
    reviewNote: 'Check against current EU and US cosmetic labelling rules before release.',
  },
  {
    id: 'patch-test',
    title: 'Trying a new product',
    summary: 'A slower way to introduce something new.',
    body: [
      'Some people introduce one new product at a time so it is easier to notice how their skin responds.',
      'Logging the day you started it in your journal, with the tag Tried new product, makes changes easier to spot later.',
      'Follow the instructions on the pack, and speak to a pharmacist or dermatologist if you are unsure.',
    ],
    verified: false,
    reviewNote: 'Needs professional review; patch test guidance varies by product type and region.',
  },
  {
    id: 'routine-order',
    title: 'Ordering your steps',
    summary: 'A common way people order a routine.',
    body: [
      'A routine is often ordered from the thinnest texture to the thickest, for example cleanser, then serum, then moisturizer.',
      'In the morning, sunscreen is usually the last skincare step.',
      'Product instructions always come first. Some treatments have their own timing.',
    ],
    verified: false,
    reviewNote: 'Needs professional review before any public use.',
  },
];
