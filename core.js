// Pure logic shared by inject.js, content.js and the tests. No DOM or chrome.* here.
(function (g) {
  const STORY = /^\d{5,}_\d{5,}$/, NUM = /^\d{10,}$/;
  const num = v => (typeof v === 'string' || Number.isSafeInteger(v)) && NUM.test(String(v)) ? String(v) : null;
  const isObj = v => v && typeof v === 'object';

  // An object's OWN ad identity. A bare "id" counts only if the object looks like an ad.
  function adIdOf(o) {
    return num(o.ad_id) || num(o.adgroup_id) ||
      ((isObj(o.creative) || /^(Ad|AdGroup)$/.test(o.__typename)) ? num(o.id) : null);
  }
  const creativeIdOf = o => num(o.creative_id) || (isObj(o.creative) ? num(o.creative.id) : null);

  // Walks parsed JSON and pairs each ad with the story IDs inside its own object.
  // Never pairs by array order. Anything ambiguous is left out.
  function extract(root, maxDepth = 30, maxNodes = 60000) {
    const out = []; let nodes = 0, truncated = false;
    // Returns the stories found in a subtree, for the nearest owner above it.
    function walk(o, depth, owner) {
      const found = { eff: new Set(), obj: new Set(), cre: new Set() };
      if (typeof o === 'string') {
        if (/^\s*[[{]/.test(o) && o.includes('story_id')) {
          try { return walk(JSON.parse(o), depth + 1, owner); } catch {}
        }
        return found;
      }
      if (!isObj(o)) return found;
      if (depth > maxDepth || ++nodes > maxNodes) { truncated = true; return found; }
      const own = Array.isArray(o) ? null : adIdOf(o);
      const cid = Array.isArray(o) ? null : creativeIdOf(o);
      if (STORY.test(o.effective_object_story_id)) found.eff.add(o.effective_object_story_id);
      if (STORY.test(o.object_story_id)) found.obj.add(o.object_story_id);
      if (cid) found.cre.add(cid);
      for (const v of Object.values(o)) {
        const child = walk(v, depth + 1, own || owner);
        for (const k in found) child[k].forEach(x => found[k].add(x));
      }
      const set = found.eff.size ? found.eff : found.obj;
      const only = s => s.size === 1 ? [...s][0] : null;
      if (own && own !== owner) {
        if (set.size <= 1 && (only(set) || only(found.cre))) out.push({ adId: own, creativeId: only(found.cre),
          effectiveObjectStoryId: only(found.eff), objectStoryId: only(found.obj) });
        // A different ad's stories never flow up into its parent.
        if (owner) return { eff: new Set(), obj: new Set(), cre: new Set() };
      }
      // Creative nodes fetched on their own, joined to ads later by creative ID.
      const selfCreative = !own && !Array.isArray(o) && (o.effective_object_story_id || o.object_story_id) && num(o.id);
      if (selfCreative && set.size === 1) out.push({ adId: null, creativeId: selfCreative,
        effectiveObjectStoryId: only(found.eff), objectStoryId: only(found.obj) });
      return found;
    }
    walk(root, 0, null);
    return truncated ? [] : out; // a partial walk could hide a conflict
  }

  // Meta responses may start with "for (;;);" or hold one JSON document per line.
  function parseBody(text) {
    if (typeof text !== 'string' || !/story_id|creative/.test(text)) return [];
    const clean = text.replace(/^\s*for\s*\(;;\);/, '');
    try { return extract(JSON.parse(clean)); } catch {}
    return clean.split('\n').flatMap(l => { try { return extract(JSON.parse(l)); } catch { return []; } });
  }

  // In-memory maps. A key that receives two different stories becomes null (conflict).
  function createStore() {
    const ads = new Map(), creatives = new Map(), adCreative = new Map();
    const put = (m, k, s) => { if (!m.has(k)) m.set(k, s); else if (m.get(k) !== s) m.set(k, null); };
    return {
      ads, creatives, adCreative,
      add(r) {
        const s = r.effectiveObjectStoryId || r.objectStoryId;
        if (r.adId && r.creativeId) put(adCreative, r.adId, r.creativeId);
        if (s) r.adId ? put(ads, r.adId, s) : put(creatives, r.creativeId, s);
      },
      storyFor(id) { // null = unknown or conflicting
        if (ads.has(id)) return ads.get(id);
        const creativeId = adCreative.get(id);
        return (creativeId && creatives.get(creativeId)) || null;
      },
      // Every ad ID clue in a row must agree, otherwise no match.
      match(numbers) {
        const known = [...new Set(numbers)].filter(n => ads.has(n) || adCreative.has(n));
        const stories = new Set(known.map(n => this.storyFor(n)));
        return stories.size === 1 ? [...stories][0] : null;
      }
    };
  }
  // "PAGE_POST" -> "POST", or the full pair. Returns "" for anything malformed.
  const format = (story, full) => !STORY.test(story) ? '' : full ? story : story.split('_')[1];

  // postMessage can be sent by any script on the page, so check the shape before storing.
  const isValidRecord = r => !!r && [r.adId, r.creativeId].every(v => v == null || (typeof v === 'string' && NUM.test(v))) &&
    !!(r.adId || r.creativeId) &&
    [r.effectiveObjectStoryId, r.objectStoryId].every(v => v == null || (typeof v === 'string' && STORY.test(v)));

  const api = { isValidRecord, extract, parseBody, createStore, format };
  if (typeof module !== 'undefined') module.exports = api; else g.__PostIdCore = api;
})(globalThis);
