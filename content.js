// Isolated-world UI: draws the Post ID column inside Meta's "Ad" name column.
// See AGENTS.md for the DOM contract and the rules that must not be broken.
(() => {
  const core = window.__PostIdCore, store = core.createStore();
  const settings = { enabled: true, full: false };
  const htmlStories = new Set(), seenScripts = new WeakSet(), flashing = new WeakMap();
  const lastX = new WeakMap(), lastTransform = new WeakMap(), hostReady = new WeakSet();
  let paintDirty = true, tableEl = null, cached = null;
  // The Ad name header cell: our anchor for finding Meta's table.
  const NAME_HEAD = '[data-surface="/am/table/table_cell:forObjectType(name,ADGROUP)"]';
  const ICON = {
    copy: '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 3.5v-.5a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v6.500a1 1 0 0 0 1 1h.500"/></svg>',
    done: '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 8.500l3.500 3.500L13 4.500"/></svg>'
  };
  let timer = null;
  const offsetOf = el => Math.abs(parseFloat(el.style.transform.match(/translate(?:3d|X)?\((-?[\d.]+)px/)?.[1]) || 0);
  // Rounding avoids changing Meta's cell margins on every scroll frame (each change relayouts the table).
  const shiftFor = (width, strip) => {
    const max = parseFloat(strip.style.width) - parseFloat(strip.parentElement.style.width);
    return Math.round(max > 0 ? width * Math.max(0, 1 - offsetOf(strip) / max) : width);
  };

  // Records captured by inject.js.
  addEventListener('message', e => {
    if (!settings.enabled || e.source !== window || e.data?.source !== 'postid-inject') return;
    if (!Array.isArray(e.data.records)) return;
    e.data.records.filter(core.isValidRecord).forEach(r => store.add(r));
    schedule();
  });
  // Data already embedded in the page on first load. Each script is read once.
  function readScripts() {
    for (const s of document.querySelectorAll('script[type="application/json"]')) {
      if (seenScripts.has(s)) continue;
      seenScripts.add(s);
      for (const m of s.textContent.matchAll(/object_story_id\\?"\s*:\s*\\?"(\d+_\d+)/g)) htmlStories.add(m[1]);
      core.parseBody(s.textContent).forEach(r => store.add(r));
    }
  }
  // Read the ad ID from the row's surface every time, because React recycles rows.
  const adIdOf = el => el.closest('[data-surface*="table_row:"]')?.dataset.surface.match(/table_row:(\d+)/)?.[1];
  const write = (el, key, value) => { if (el[key] !== value) el[key] = value; };

  // Draws one Post ID cell. Writes only on change, otherwise the MutationObserver would loop.
  function fill(col, id) {
    let btn = col.firstElementChild;
    if (btn?.tagName !== 'BUTTON') {
      col.textContent = '';
      btn = col.appendChild(document.createElement('button'));
      btn.type = 'button';
      btn.innerHTML = '<span></span><i></i>';
      for (const type of ['pointerdown', 'mousedown', 'mouseup', 'keydown', 'click'])
        btn.addEventListener(type, e => { e.stopPropagation(); if (type === 'click') onClick(btn); });
    }
    const story = store.storyFor(id);
    const flash = flashing.get(btn);
    const state = flash?.id === id ? flash.state : story ? 'ready' : 'lookup';
    const label = { ready: story && core.format(story, settings.full), copied: 'Copied', lookup: 'Look up', missing: 'Open Preview', failed: 'Copy failed' }[state];
    write(btn.firstChild, 'textContent', label || 'Look up');
    write(btn, 'title', story ? `Copy ${core.format(story, settings.full)}` : 'Not captured yet. Open the ad Preview, then click again.');
    const icon = state === 'copied' ? 'done' : state === 'ready' ? 'copy' : '';
    if (btn.dataset.icon !== icon) { btn.dataset.icon = icon; btn.lastChild.innerHTML = ICON[icon] || ''; }
    if (btn.dataset.state !== state) btn.dataset.state = state;
  }

  // Meta draws zebra stripes, hover colour and lines on its own cells, so copy them from the neighbour.
  function paint(col, pane, table, header) {
    const cell = pane.querySelector(':scope > div:not(.postid-col), :scope > span > div');
    if (!cell) return;
    // Elements inside the cell that cover all of it (topmost first), then its ancestors.
    const layers = [cell, ...cell.querySelectorAll('*')]
      .filter(el => el.offsetWidth >= cell.offsetWidth - 2 && el.offsetHeight >= cell.offsetHeight - 2).reverse();
    for (let el = cell.parentElement; el && el !== table; el = el.parentElement) layers.push(el);
    const styles = layers.map(el => getComputedStyle(el));
    const raw = styles.find(s => !/^(transparent|rgba\(.*, 0\))$/.test(s.backgroundColor))?.backgroundColor || '#fff';
    const rgba = raw.match(/^rgba?\(([^)]+)\)$/);
    let background = raw;
    if (rgba) {
      const [r, g, b, a = 1] = rgba[1].split(',').map(Number);
      if (a < 1) background = `rgb(${Math.round(r * a + 255 * (1 - a))}, ${Math.round(g * a + 255 * (1 - a))}, ${Math.round(b * a + 255 * (1 - a))})`;
    }
    const edge = side => {
      const s = styles.find(s => parseFloat(s[`border${side}Width`]) > 0 && s[`border${side}Style`] !== 'none');
      return s ? `${s[`border${side}Width`]} ${s[`border${side}Style`]} ${s[`border${side}Color`]}` : '';
    };
    const look = [background, edge('Top'), edge('Bottom') || (header ? '1px solid #ced0d4' : ''), header ? 'h' : 'r'];
    if (col.dataset.look === look.join('|')) return;
    col.dataset.look = look.join('|');
    Object.assign(col.style, { backgroundColor: look[0], borderTop: look[1], borderBottom: look[2] });
  }

  // Meta's horizontally scrolling strips (header, each row, footer) all share the header strip's width.
  // Post ID stays pinned at the left edge of the scrolling viewport while Meta's cells scroll under it.
  function sync() {
    const head = document.querySelector(NAME_HEAD), headRow = head?.closest('[role="row"]');
    const table = headRow?.closest('[role="table"]');
    tableEl = table || null;
    if (!table) { cached = null; return; }
    const strip = [...headRow.querySelectorAll(':scope > div > div[style*="transform"]')].find(el => !el.contains(head));
    if (!strip) { cached = null; return; }
    if (!settings.enabled) {
      cached = null;
      table.querySelectorAll('.postid-col').forEach(el => el.remove());
      table.querySelectorAll('[data-postid-pane]').forEach(el => {
        delete el.dataset.postidPane;
        for (const k of ['--postid-shift', '--postid-x', '--postid-w']) el.style.removeProperty(k);
      });
      table.querySelectorAll('[data-postid-host]').forEach(el => {
        delete el.dataset.postidHost;
        if (el.style.position === 'relative') el.style.removeProperty('position');
        hostReady.delete(el);
      });
      return;
    }
    const width = settings.full ? 340 : 210;
    // Meta's scroll range doesn't know about our column, so the extra space closes up gradually
    // as you scroll. That keeps the last column reachable.
    const shift = `${shiftFor(width, strip)}px`;
    const wv = `${width}px`;
    const repaint = paintDirty;
    const entries = [];

    for (const pane of table.querySelectorAll('div[style*="transform"]')) {
      if (pane.style.width !== strip.style.width) continue;
      const host = pane.parentElement;
      if (!host) continue;
      // The column lives beside the transformed strip, in the non-scrolling viewport wrapper.
      if (!hostReady.has(host)) {
        hostReady.add(host);
        if (getComputedStyle(host).position === 'static') {
          host.style.position = 'relative';
          host.dataset.postidHost = '1';
        }
      }
      let col = host.querySelector(':scope > .postid-col');
      const fresh = !col;
      if (fresh) { col = document.createElement('div'); host.appendChild(col); }
      if (!pane.dataset.postidPane) pane.dataset.postidPane = '1';
      if (pane.style.getPropertyValue('--postid-shift') !== shift) pane.style.setProperty('--postid-shift', shift);
      if (col.style.getPropertyValue('--postid-w') !== wv) col.style.setProperty('--postid-w', wv);
      lastX.set(pane, offsetOf(pane));
      lastTransform.set(pane, pane.style.transform);
      entries.push({ pane, col });
      const id = adIdOf(pane), header = pane === strip;
      const cls = `postid-col${header ? ' postid-head' : id ? '' : ' postid-foot'}`;
      const clsChanged = col.className !== cls;
      write(col, 'className', cls);
      if (repaint || fresh || clsChanged) paint(col, pane, table, header);
      if (header) write(col, 'textContent', 'Post ID');
      else if (id) fill(col, id);
      else write(col, 'textContent', '');
    }
    cached = { table, strip, entries };
    paintDirty = false;
  }

  // Scroll frames only update the quantised cell shift; the pinned column itself never moves.
  function updatePositions() {
    const c = cached;
    if (!c || !c.table.isConnected || !c.strip.isConnected) { schedule(0); return; }
    const width = settings.full ? 340 : 210;
    const shift = `${shiftFor(width, c.strip)}px`;
    const wv = `${width}px`;
    const inlineX = offsetOf(c.strip);
    for (const { pane, col } of c.entries) {
      if (!pane.isConnected || !col.isConnected) { schedule(0); return; }
      if (pane.style.getPropertyValue('--postid-shift') !== shift) pane.style.setProperty('--postid-shift', shift);
      if (col.style.getPropertyValue('--postid-w') !== wv) col.style.setProperty('--postid-w', wv);
      lastX.set(pane, inlineX);
      lastTransform.set(pane, pane.style.transform);
    }
  }

  // Temporary button state, tied to an ad ID so a recycled row never shows it.
  function flash(btn, id, state) {
    flashing.set(btn, { id, state });
    schedule(0);
    setTimeout(() => { flashing.delete(btn); schedule(0); }, 1600);
  }
  // Resolve the ad and story again at click time; never trust what was drawn earlier.
  function onClick(btn) {
    const id = adIdOf(btn);
    if (!id) return;
    readScripts();
    const story = store.storyFor(id);
    if (!story) {
      window.postMessage({ source: 'postid-ready' }, location.origin);
      return setTimeout(() => store.storyFor(id) ? schedule(0) : flash(btn, id, 'missing'), 300);
    }
    const text = core.format(story, settings.full);
    navigator.clipboard.writeText(text).then(
      () => { flash(btn, id, 'copied'); },
      () => { flash(btn, id, 'failed'); });
  }

  // Throttled rescan, triggered by DOM changes, settings and a slow fallback timer.
  function scan() {
    timer = null;
    if (!settings.enabled) { sync(); return; }
    readScripts();
    sync();
  }
  function schedule(delay = 150) {
    if (delay === 0) { clearTimeout(timer); return scan(); }
    timer ??= setTimeout(scan, delay);
  }
  const notifyInject = () => window.postMessage({ source: 'postid-config', enabled: !!settings.enabled }, location.origin);
  function updateSettings(s) {
    for (const k of ['enabled', 'full']) if (k in s) settings[k] = s[k];
    notifyInject();
    paintDirty = true;
    schedule();
  }
  chrome.storage.sync.get(settings, updateSettings);
  chrome.storage.onChanged.addListener(c => {
    const s = {};
    for (const k of ['enabled', 'full']) if (k in c) s[k] = c[k].newValue;
    if (Object.keys(s).length) updateSettings(s);
  });
  // Diagnostics for the popup.
  chrome.runtime.onMessage.addListener((msg, sender, reply) => {
    if (msg !== 'stats') return;
    scan();
    const ids = [...document.querySelectorAll('.postid-col')].map(adIdOf).filter(Boolean);
    const used = new Set([...store.ads.values(), ...store.creatives.values()]);
    reply({
      adsTab: ids.length > 0, rows: ids.length, matchedRows: ids.filter(i => store.storyFor(i)).length,
      mappings: [...new Set([...store.ads.keys(), ...store.adCreative.keys()])].filter(i => store.storyFor(i)).map(i => [i, store.storyFor(i)]),
      unpaired: [...htmlStories].filter(s => !used.has(s))
    });
  });
  // Style changes are Meta scrolling: follow immediately (before paint). Other changes are throttled.
  new MutationObserver(records => {
    if (!settings.enabled) return;
    let fast = false, slow = false, rebuild = false;
    for (const r of records) {
      const t = r.target;
      if (t.nodeType === 1 && t.closest?.('.postid-col')) continue;
      if (r.type === 'childList' && r.removedNodes.length) {
        for (const n of r.removedNodes)
          if (n.nodeType === 1 && n.classList.contains('postid-col')) { rebuild = true; break; }
      }
      if (r.type === 'attribute' && r.attributeName === 'style' && t.dataset?.postidPane && t.style.transform) {
        // Ignore our own CSS variable writes; only a real transform change matters.
        if (t.style.transform !== lastTransform.get(t)) {
          const x = offsetOf(t);
          if (x !== lastX.get(t)) fast = true;
          else slow = true; // e.g. vertical reposition of a recycled row
          lastX.set(t, x);
          lastTransform.set(t, t.style.transform);
        }
        continue;
      }
      if (tableEl && tableEl.isConnected && !tableEl.contains(t)) continue;
      if (r.type === 'childList' && r.removedNodes.length === 0 && r.addedNodes.length) {
        let ownOnly = true;
        for (const n of r.addedNodes)
          if (!(n.nodeType === 1 && n.classList.contains('postid-col'))) { ownOnly = false; break; }
        if (ownOnly) continue;
      }
      slow = true;
    }
    if (rebuild) {
      paintDirty = true;
      sync();
    } else if (slow) {
      paintDirty = true;
      if (fast) sync();
      else schedule();
    } else if (fast) updatePositions();
  }).observe(document.documentElement,
    { childList: true, subtree: true, attributes: true, attributeFilter: ['data-surface', 'style', 'class'] });
  const hoverChanged = e => { // row hover colour
    if (!settings.enabled || !tableEl) return;
    if (tableEl.contains(e.target) || (e.relatedTarget && tableEl.contains(e.relatedTarget))) {
      paintDirty = true;
      schedule();
    }
  };
  document.addEventListener('mouseover', hoverChanged, { passive: true });
  document.addEventListener('mouseout', hoverChanged, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && settings.enabled) schedule(); });
  setInterval(() => { if (settings.enabled && !document.hidden) schedule(); }, 1500);
  window.postMessage({ source: 'postid-ready' }, location.origin);
})();
