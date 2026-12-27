// Opens the uninstall feedback page after the extension is removed.
// Replace the origin with your deployed landing page URL.
const UNINSTALL_URL = 'https://your-domain.com/uninstall-feedback.html';

chrome.runtime.setUninstallURL(UNINSTALL_URL, () => void chrome.runtime.lastError);
