// Runs in the page (MAIN world) at document_start, to see Ads Manager's own network responses.
// It only reads copies of them. It never sends, changes or stores data.
(() => {
  const core = window.__PostIdCore, buffer = [];
  const send = records => window.postMessage({ source: 'postid-inject', records }, location.origin);
  // Parse off the current tick so the page is never blocked by our work.
  function handle(text) {
    setTimeout(() => {
      try {
        const r = core.parseBody(text);
        if (r.length) { buffer.push(...r); if (buffer.length > 5000) buffer.splice(0, buffer.length - 5000); send(r); }
      } catch {}
    }, 0);
  }
  // Replay what arrived before content.js was listening.
  addEventListener('message', e => { if (e.source === window && e.data?.source === 'postid-ready') send(buffer); });
  // Wrap fetch and return the original promise untouched; read a clone.
  const nativeFetch = window.fetch;
  window.fetch = function (...args) {
    const p = nativeFetch.apply(this, args);
    p.then(res => res.clone().text().then(handle)).catch(() => {});
    return p;
  };
  // Same for XHR, adding one load listener per request object.
  const open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (...args) {
    if (!this.__postid) {
      this.__postid = true;
      this.addEventListener('load', () => {
        try {
          if (this.responseType === '' || this.responseType === 'text') handle(this.responseText);
          else if (this.responseType === 'json') handle(JSON.stringify(this.response));
        } catch {}
      });
    }
    return open.apply(this, args);
  };
})();
