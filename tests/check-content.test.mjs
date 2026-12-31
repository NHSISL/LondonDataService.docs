import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findProblems, isValidNhsNumber, problemsToReport } from '../scripts/check-content.mjs';

// Made-up values, put together here so that this file does not fail the content check itself.
// 999 numbers are reserved for testing and are never given to patients.
const nhsNumber = ['999', '000', '0018'];
const kinds = (text) => findProblems(text).map(({ kind }) => kind);

test('finds a valid NHS number, with or without gaps', () => {
  assert.deepEqual(kinds(nhsNumber.join('')), ['valid NHS number']);
  assert.deepEqual(kinds(`Patient ${nhsNumber.join(' ')}.`), ['valid NHS number']);
});

test('ignores ten digits that fail the check digit test', () => {
  assert.equal(isValidNhsNumber(nhsNumber.join('').replace(/8$/, '9')), false);
});

test('finds account addresses and credentials', () => {
  assert.deepEqual(kinds('https://made-up.' + 'snowflakecomputing.com'), ['Snowflake account address']);
  assert.deepEqual(kinds('ghp_' + 'a'.repeat(36)), ['GitHub token']);
  assert.deepEqual(kinds('password' + ': "made-up-value"'), ['password or secret']);
  assert.deepEqual(kinds('-----BEGIN ' + 'PRIVATE KEY-----'), ['private key']);
});

test('reports the line, and passes ordinary text', () => {
  assert.equal(findProblems('one\ntwo\n' + nhsNumber.join(''))[0].line, 3);
  assert.deepEqual(findProblems('Ask for a password reset. Version 1.2.3, 2026-01-01.'), []);
});

test('allows only the known lines in a file, and nothing else', () => {
  const file = 'src/content/docs/olids/how-olids-is-built/matching-patients-to-people.md';
  const line = nhsNumber.join('');
  assert.deepEqual(problemsToReport(file, line), []);
  assert.equal(problemsToReport(file, `${line}\n${line}`).length, 2);
  assert.equal(problemsToReport('another-file.md', line).length, 1);
  assert.equal(problemsToReport(file, `${line}\nghp_${'a'.repeat(36)}`).length, 1);
});
