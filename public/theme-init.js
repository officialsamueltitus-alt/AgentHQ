// Apply the saved light/dark choice before first paint. The site is light by default for
// everyone (whatever the device's own setting); dark only when someone turns it on in the menu.
// Kept as a file (not inline) so the Content-Security-Policy can forbid inline scripts.
(function () {
  try {
    if (localStorage.getItem('agentshq_theme') === 'dark') document.documentElement.classList.add('dark');
  } catch (e) {}
})();
