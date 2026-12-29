// Runs in the page (MAIN world) at document_start, to see Ads Manager's own network responses.
// It only reads copies of them. It never sends, changes or stores data.
(() => {
  const core = window.__PostIdCore, buffer = [], seenXhr = new WeakSet();
  let enabled = true;
  const send = records => window.postMessage({ source: 'postid-inject', records }, location.origin);
  const record = records => {
    if (!records.length) return;
    buffer.push(...records);
    if (buffer.length > 5000) buffer.splice(0, buffer.length - 5000);
    send(records);
  };
  // Parse off the current tick so the page is never blocked by our work.
  function handleText(text) {
    if (!enabled || typeof text !== 'string' || !/story_id|creative/.test(text)) return;
    setTimeout(() => {
      if (!enabled) return;
      try { record(core.parseBody(text)); } catch {}
    }, 0);
  }
  function handleObject(obj) {
    if (!enabled || !obj || typeof obj !== 'object') return;
    let text;
    try { text = JSON.stringify(obj); } catch { return; }
    if (!/story_id|creative/.test(text)) return;
    setTimeout(() => {
      if (!enabled) return;
      try { record(core.extract(obj)); } catch {}
    }, 0);
  }
  // Only read text/JSON responses from this origin; skip binary, CSS and event streams.
  const readable = type => {
    const ct = (type || '').split(';')[0].trim().toLowerCase();
    if (!ct) return true;
    if (ct === 'text/css' || ct === 'text/event-stream') return false;
    return ct === 'application/json' || ct.endsWith('+json') || ct.startsWith('text/') || ct.includes('javascript');
  };
  const sameOrigin = url => {
    try { return new URL(url, location.href).origin === location.origin; } catch { return false; }
  };
  addEventListener('message', e => {
    if (e.source !== window) return;
    if (e.data?.source === 'postid-config') { enabled = !!e.data.enabled; return; }
    if (e.data?.source === 'postid-ready') send(buffer);
  });
  // Wrap fetch and return the original promise untouched; read a clone.
  const nativeFetch = window.fetch;
  window.fetch = function (...args) {
    const p = nativeFetch.apply(this, args);
    if (enabled) {
      p.then(res => {
        if (!enabled || !res || !res.body || !readable(res.headers.get('content-type')) ||
          (res.url && !sameOrigin(res.url))) return;
        res.clone().text().then(handleText).catch(() => {});
      }).catch(() => {});
    }
    return p;
  };
  // Same for XHR, adding one load listener per request object.
  const open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (...args) {
    if (!seenXhr.has(this)) {
      seenXhr.add(this);
      this.addEventListener('load', () => {
        if (!enabled) return;
        try {
          if (this.responseType === 'json') handleObject(this.response);
          else if ((this.responseType === '' || this.responseType === 'text') &&
            readable(this.getResponseHeader('content-type'))) handleText(this.responseText);
        } catch {}
      });
    }
    return open.apply(this, args);
  };
})();
