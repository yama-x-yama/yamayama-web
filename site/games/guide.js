// Count play clicks in the same on-device history as the Games catalog.
document.querySelectorAll('[data-launch]').forEach(link => {
  link.addEventListener('click', () => {
    try { localStorage.setItem('yx.games.opened.' + link.dataset.launch, Date.now()); }
    catch { /* Browsers with storage disabled can still follow the link. */ }
  });
});
