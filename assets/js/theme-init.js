(() => {
  try {
    const saved = localStorage.getItem('hai-hkust-theme');
    if (saved === 'light' || saved === 'dark') {
      document.documentElement.dataset.theme = saved;
    }
  } catch {}
})();
