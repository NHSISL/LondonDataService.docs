import assert from 'node:assert/strict';
import { test } from 'node:test';
import { oldPagePath, redirectPage } from '../scripts/redirect-old-addresses.mjs';

test('works out where the previous site served a file', () => {
  assert.equal(oldPagePath('OLIDS/Documentation/known-issues.md'), 'OLIDS/Documentation/known-issues.html');
  assert.equal(oldPagePath('OLIDS/Data-Schema/README.md'), 'OLIDS/Data-Schema/index.html');
  assert.equal(oldPagePath('cds-extended-properties/Read Me.md'), 'cds-extended-properties/Read Me.html');
});

test('sends the reader to the new address, and gives a link', () => {
  const page = redirectPage('/site/olids/known-issues/');
  assert.match(page, /content="0; url=\/site\/olids\/known-issues\/"/);
  assert.match(page, /<a href="\/site\/olids\/known-issues\/">/);
});
