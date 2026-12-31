// Stops obvious secrets and identifiers being published. It supports review; it does not replace it.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const patterns = [
  ['Snowflake account address', /[\w.-]+\.snowflakecomputing\.(com|cn)/i],
  ['private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['GitHub token', /\b(gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})/],
  ['AWS key', /\bAKIA[0-9A-Z]{16}\b/],
  ['password or secret', /\b(password|passwd|secret|api[_-]?key|access[_-]?token)\b["']?\s*[:=]\s*["'][^"'\s]{6,}["']/i],
];

/** True if ten digits pass the NHS number check digit test. */
export function isValidNhsNumber(digits) {
  if (!/^\d{10}$/.test(digits)) return false;
  const sum = [...digits.slice(0, 9)].reduce((total, d, i) => total + Number(d) * (10 - i), 0);
  const check = (11 - (sum % 11)) % 11;
  return check !== 10 && check === Number(digits[9]);
}

/** Problems found in a text, as { line, kind }. The matched text is never repeated. */
export function findProblems(text) {
  return text.split('\n').flatMap((content, i) => {
    const kinds = patterns.filter(([, regex]) => regex.test(content)).map(([kind]) => kind);
    const numbers = content.match(/(?<!\d)\d{3}[ -]?\d{3}[ -]?\d{4}(?!\d)/g) ?? [];
    if (numbers.some((n) => isValidNhsNumber(n.replace(/\D/g, '')))) kinds.push('valid NHS number');
    return kinds.map((kind) => ({ line: i + 1, kind }));
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const skip = /(^package-lock\.json$)|\.(png|jpe?g|gif|webp|ico|woff2?|pdf)$/i;
  const folders = process.argv.slice(2);
  const options = ['-z', '--cached', '--others', '--exclude-standard', '--', ...folders];
  const files = execFileSync('git', ['ls-files', ...options], { encoding: 'utf8' })
    .split('\0')
    .filter((file) => file && !skip.test(file));
  let count = 0;
  for (const file of files) {
    for (const { line, kind } of findProblems(readFileSync(file, 'utf8'))) {
      console.error(`${file}:${line} looks like a ${kind}`);
      count += 1;
    }
  }
  if (count) process.exit(1);
  console.log(`Checked ${files.length} files: nothing found.`);
}
