import { useEffect, useState } from 'react';
import type { Guide } from './learnDrafts';
import { PageHeader } from '../components/ui';

/** True only in the internal preview build. Vite replaces this at build time, so the production bundle drops the drafts entirely. */
export const SHOW_UNVERIFIED = import.meta.env.VITE_INCLUDE_UNVERIFIED === 'true';

export function Learn({ onBack }: { onBack: () => void }) {
  const [guides, setGuides] = useState<Guide[]>([]);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    if (SHOW_UNVERIFIED) void import('./learnDrafts').then((m) => setGuides(m.DRAFT_GUIDES));
  }, []);

  return (
    <section className="page">
      <PageHeader title="Learn the" accent="basics" sub="Short, practical guides." onBack={onBack} />
      {!SHOW_UNVERIFIED ? (
        <article className="card">
          <h2 className="h3">Guides are on the way</h2>
          <p className="muted">Every guide in GlowKit is checked by a qualified professional before it is published. The first guides are being reviewed now.</p>
        </article>
      ) : (
        <>
          <p className="callout danger" role="note">
            <strong>Internal preview only.</strong> These drafts are unverified and are removed from the public build.
          </p>
          <div className="list">
            {guides.map((g) => (
              <article className="card guide" key={g.id}>
                <button className="guide-head" aria-expanded={open === g.id} onClick={() => setOpen(open === g.id ? null : g.id)}>
                  <span className="grow">
                    <span className="badge warn">Unverified draft</span>
                    <strong className="block">{g.title}</strong>
                    <span className="muted small">{g.summary}</span>
                  </span>
                </button>
                {open === g.id && (
                  <div className="guide-body">
                    {g.body.map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                    <p className="muted small">Reviewer note: {g.reviewNote}</p>
                  </div>
                )}
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
