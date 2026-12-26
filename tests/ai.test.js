import test from 'node:test';
import assert from 'node:assert/strict';
import { parseJson } from '../ai.js';

test('parseJson reads a plain object', () => {
  assert.deepEqual(parseJson('{"edits":[{"id":1,"text":"hello"}]}'), {
    edits: [{ id: 1, text: 'hello' }]
  });
});

test('parseJson removes a Markdown JSON fence', () => {
  assert.deepEqual(parseJson('```json\n{"ok":true}\n```'), { ok: true });
});

test('parseJson extracts an array after explanatory text and preserves braces in strings', () => {
  const parsed = parseJson('Result:\n[["Easy","Direct","Explain {DNS} resolution."]]');
  assert.equal(parsed[0][2], 'Explain {DNS} resolution.');
});

test('parseJson handles escaped quotes in JSON strings', () => {
  const parsed = parseJson('{"text":"say \\"hello\\" safely"}');
  assert.equal(parsed.text, 'say "hello" safely');
});

test('parseJson reports incomplete JSON clearly', () => {
  assert.throws(() => parseJson('{"notFinished":'), /incomplete JSON|malformed JSON/i);
});
