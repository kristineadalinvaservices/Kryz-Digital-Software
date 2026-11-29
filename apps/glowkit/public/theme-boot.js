// Applies the saved theme before first paint (no flash). Reads only the theme preference.
(function () {
  var root = document.documentElement;
  try {
    var pref = localStorage.getItem('glowkit-theme') || 'system';
    var dark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    var theme = pref === 'signature' || (pref === 'system' && dark) ? 'signature' : 'light';
    root.dataset.theme = theme;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'signature' ? '#141012' : '#f6eff1');
  } catch (e) {
    root.dataset.theme = 'light';
  }
})();
