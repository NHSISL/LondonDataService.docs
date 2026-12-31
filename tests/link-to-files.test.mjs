import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { test } from 'node:test';
import { resolveFileLink } from '../scripts/link-to-files.mjs';

const root = resolve(import.meta.dirname, '..');
const pages = `${root}/src/content/docs`;
const site = { root, pages, base: '/site', repo: 'https://example.com/repo' };
const link = (url) => resolveFileLink(url, `${pages}/olids/tables/people/Patient.md`, site);

test('turns a file into the address of its page', () => {
  assert.equal(link('Person.md'), '/site/olids/tables/people/person/');
  assert.equal(link('../index.md#tables'), '/site/olids/tables/#tables');
  assert.equal(link('../../../index.mdx'), '/site/');
  assert.equal(link('../../release-notes/tpp-olids/v2.4.1.md'), '/site/olids/release-notes/tpp-olids/v241/');
});

test('links to GitHub for a file or folder that is not a page', () => {
  assert.equal(link('../../../../../../tests'), 'https://example.com/repo/tree/main/tests');
  assert.equal(link('../../../../../../LICENSE'), 'https://example.com/repo/blob/main/LICENSE');
});

test('leaves other links alone', () => {
  for (const url of ['https://example.com', 'mailto:made-up@example.com', '#columns', '/site/']) {
    assert.equal(link(url), undefined);
  }
});

test('stops on a missing file, or the wrong capitals', () => {
  assert.throws(() => link('Missing.md'), /does not exist/);
  assert.throws(() => link('person.md'), /does not exist/);
});
