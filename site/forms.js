// Shared by the Tally form pages. Tally sends a postMessage when an embedded
// form is submitted, so both the feedback and uninstall forms land on the
// same thank-you page without extra configuration in Tally.
window.addEventListener('message', event => {
  const data = event.data;
  if (typeof data === 'string' && data.includes('Tally.FormSubmitted')) {
    window.location.replace('thank-you.html');
  }
});
