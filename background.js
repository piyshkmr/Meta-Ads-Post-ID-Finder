// Opens the uninstall feedback page after the extension is removed.
const UNINSTALL_URL = 'https://meta-ads-post-id-finder.piyushkumar.me/uninstall-feedback.html';

chrome.runtime.setUninstallURL(UNINSTALL_URL, () => void chrome.runtime.lastError);
