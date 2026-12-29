// Settings live in chrome.storage.sync; content.js reacts to changes. Stats come from the active tab.
const $ = id => document.getElementById(id);
let data = null;
chrome.storage.sync.get({ enabled: true, full: false }, s => {
  for (const k of ['enabled', 'full']) {
    $(k).checked = s[k];
    $(k).onchange = () => chrome.storage.sync.set({ [k]: $(k).checked });
  }
});
chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
  if (!tab || tab.id == null) return $('stats').textContent = 'Open Ads Manager, or reload that tab.';
  chrome.tabs.sendMessage(tab.id, 'stats', res => {
    if (chrome.runtime.lastError || !res) return $('stats').textContent = 'Open Ads Manager, or reload that tab.';
    data = res;
    $('stats').textContent = `Ads in view: ${res.rows}\nPost IDs found: ${res.matchedRows}\nCaptured in total: ${res.mappings.length}`;
  });
});
$('debug').onclick = () => data && navigator.clipboard.writeText(JSON.stringify(data, null, 2))
  .then(() => $('debug').textContent = 'Copied');
