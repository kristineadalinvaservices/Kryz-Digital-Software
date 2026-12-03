/** Static artwork used on mobile, with reduced motion, without WebGL, and while the 3D scene loads. */
export function StaticSculpture() {
  return (
    <svg viewBox="0 0 400 400" className="h-full w-full" role="presentation">
      <defs>
        <radialGradient id="ss-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#2f66f5" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#2f66f5" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ss-chrome" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f4f6fa" />
          <stop offset="35%" stopColor="#8a93a6" />
          <stop offset="55%" stopColor="#e9edf4" />
          <stop offset="80%" stopColor="#4b5468" />
          <stop offset="100%" stopColor="#c9cfdb" />
        </linearGradient>
        <linearGradient id="ss-glass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#b9cbff" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#2f66f5" stopOpacity="0.08" />
        </linearGradient>
        <linearGradient id="ss-slab" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#2f66f5" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#8fb0ff" stopOpacity="0.08" />
        </linearGradient>
      </defs>
      <circle cx="200" cy="200" r="190" fill="url(#ss-glow)" />
      <g transform="rotate(-18 200 200)">
        <rect x="70" y="140" width="230" height="130" rx="18" fill="url(#ss-slab)" stroke="#8fb0ff" strokeOpacity="0.25" />
        <rect x="110" y="120" width="230" height="130" rx="18" fill="#f2f0ea" fillOpacity="0.06" stroke="#f2f0ea" strokeOpacity="0.15" />
      </g>
      <circle cx="200" cy="200" r="118" fill="url(#ss-glass)" stroke="#b9cbff" strokeOpacity="0.35" />
      <path d="M150 230c-30-40 10-100 60-90s70 70 30 100-60 10-50-30 50-50 70-20" fill="none" stroke="url(#ss-chrome)" strokeWidth="26" strokeLinecap="round" />
      <ellipse cx="200" cy="200" rx="170" ry="54" fill="none" stroke="#2f66f5" strokeWidth="3" transform="rotate(-24 200 200)" />
      <ellipse cx="200" cy="200" rx="182" ry="70" fill="none" stroke="#f2f0ea" strokeOpacity="0.5" strokeWidth="1.2" transform="rotate(32 200 200)" />
      <circle cx="356" cy="150" r="9" fill="url(#ss-chrome)" />
      <circle cx="60" cy="262" r="7" fill="url(#ss-chrome)" />
      <ellipse cx="170" cy="150" rx="40" ry="14" fill="#fff" fillOpacity="0.12" transform="rotate(-30 170 150)" />
    </svg>
  );
}
