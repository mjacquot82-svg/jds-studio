import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aiVisibilityExample } from '../src/data/aiVisibilityExamples.js';

test('only the exact verified example gets the dated AI result', () => {
  for (const input of ['victorlair.com', 'https://www.victorlair.com/']) {
    const result = aiVisibilityExample(input);
    assert.equal(result.title, 'Mentioned in ChatGPT Search');
    assert.equal(result.date, 'Dec. 12, 2026');
    assert.equal(result.source, 'https://victorlair.com/pages/contact-us');
  }
  for (const input of ['jdsstudio.ca', 'victorlair.com.example.com', 'http://victorlair.com', 'https://foo@victorlair.com', 'https://victorlair.com:8090', 'bad url', null]) {
    assert.equal(aiVisibilityExample(input), null);
  }
});
