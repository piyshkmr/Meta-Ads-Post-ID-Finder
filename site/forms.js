// Shared by the Tally form pages. Tally sends a postMessage when an embedded
// form is submitted, so both the feedback and uninstall forms land on the
// same thank-you page without extra configuration in Tally.
const TALLY_ORIGINS = new Set(['https://tally.so', 'https://www.tally.so']);
window.addEventListener('message', event => {
  if (!TALLY_ORIGINS.has(event.origin)) return;
  const data = event.data;
  if (typeof data === 'string' && data.includes('Tally.FormSubmitted')) {
    window.location.replace('thank-you.html');
  }
});
