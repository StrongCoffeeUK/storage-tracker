'use strict';
// Register only on the GitHub Pages app origin; keep QR/NFC deep links intact.
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { scope: './' })
      .catch(error => console.warn('Storage Tracker offline shell unavailable:', error));
  });
}
