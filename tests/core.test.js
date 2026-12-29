const test = require('node:test'), assert = require('node:assert');
const { extract, parseBody, createStore, format } = require('../core.js');
const A = '120000000000001', B = '120000000000002';
const S = '631181600070474_122214910166786130', T = '631181600070474_122214910166786999';
const load = json => { const s = createStore(); extract(json).forEach(r => s.add(r)); return s; };

test('pairs by ancestry, not array order', () => {
  const s = load({ data: [{ id: B, creative: { effective_object_story_id: T } }, { ad_id: A, x: { effective_object_story_id: S } }] });
  assert.equal(s.storyFor(A), S); assert.equal(s.storyFor(B), T);
});
test('never guesses for unmatched or unrelated data', () => {
  const s = load({ ads: [{ ad_id: A }], stories: [{ effective_object_story_id: S }] });
  assert.equal(s.match([A]), null);
});
test('ambiguous ancestry and conflicting clues give no match', () => {
  assert.equal(load({ ad_id: A, list: [{ object_story_id: S }, { object_story_id: T }] }).storyFor(A), null);
  assert.equal(load([{ ad_id: A, object_story_id: S }, { ad_id: B, object_story_id: T }]).match([A, B]), null);
});
test('a nested ad does not leak into its parent', () => {
  assert.equal(load({ ad_id: A, related: { ad_id: B, object_story_id: T } }).storyFor(A), null);
});
test('joins by creative ID across payloads', () => {
  const s = load([{ id: A, creative: { id: '23800000000001' } }, { id: '23800000000001', effective_object_story_id: S }]);
  assert.equal(s.match([A]), S);
});
test('parses prefixed and string-encoded bodies, caps depth', () => {
  const body = 'for (;;);' + JSON.stringify({ body: JSON.stringify({ ad_id: A, object_story_id: S }) });
  assert.equal(parseBody(body)[0].adId, A);
  assert.deepEqual(extract({ ad_id: A, a: { b: { object_story_id: S } } }, 1), []);
});
test('formats', () => {
  assert.equal(format(S), '122214910166786130'); assert.equal(format(S, true), S); assert.equal(format('bad'), '');
});
test('rejects malformed records from the page', () => {
  const { isValidRecord } = require('../core.js');
  assert.ok(isValidRecord({ adId: A, effectiveObjectStoryId: S }));
  for (const bad of [null, {}, { adId: '<img>' }, { adId: A, objectStoryId: 'x' },
    { adId: Number(A), objectStoryId: S }, { adId: A, effectiveObjectStoryId: Number(S.split('_')[1]) }])
    assert.equal(isValidRecord(bad), false);
});
test('conflicting creative joins give no match', () => {
  const { createStore } = require('../core.js');
  const s = createStore();
  s.add({ adId: A, creativeId: '23800000000001' });
  s.add({ adId: A, creativeId: '23800000000002' });
  s.add({ creativeId: '23800000000001', effectiveObjectStoryId: S });
  s.add({ creativeId: '23800000000002', effectiveObjectStoryId: T });
  assert.equal(s.storyFor(A), null);
});
