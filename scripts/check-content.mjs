// Stops obvious secrets and identifiers being published. It supports review; it does not replace it.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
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

// Files with ten digits that pass the check digit test by chance, or that are test or example numbers. Each was
// read by a person. Give the exact number of lines, so that one more line in the same file still fails.
const pages = 'src/content/docs/olids';
const archive = 'OLIDS/Documentation/Synapse-Platform-Archive';
const allowedNhsNumberLines = new Map([
  // SNOMED CT codes
  [`${pages}/about/value-sets/Sexually_transmitted_disease_vs.json`, 5],
  [`${pages}/how-olids-is-built/medicus/source-tables.md`, 2],
  // The example in the supplier's own specification
  [`${pages}/how-olids-is-built/emis/source-tables.md`, 1],
  ['OLIDS/Documentation/Source-data/optum-emis/EMIS-specification-v8p0.md', 1],
  // Test numbers and placeholders that start with 999, which are never given to patients
  [`${pages}/how-olids-is-built/matching-patients-to-people.md`, 1],
  [`${pages}/release-notes/emis-olids/version-2/v2.3.0.md`, 1],
  [`${archive}/OLIDS-schema-dictionary.md`, 1],
  [`${archive}/schema-dictionary/olids_pcd__person.yml`, 1],
]);

/** Problems left in a file once the lines allowed for it are taken away. */
export function problemsToReport(file, text) {
  const problems = findProblems(text);
  const isNhsNumber = ({ kind }) => kind === 'valid NHS number';
  const allowed = allowedNhsNumberLines.get(file);
  if (allowed === undefined || problems.filter(isNhsNumber).length !== allowed) return problems;
  return problems.filter((problem) => !isNhsNumber(problem));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  // Lock files are written by tools and are full of long numbers.
  const skip = /(^|\/)(package-lock\.json|uv\.lock)$|\.(png|jpe?g|gif|webp|ico|woff2?|pdf|xlsx|pptx|zip)$/i;
  const options = ['-z', '--cached', '--others', '--exclude-standard'];
  const files = execFileSync('git', ['ls-files', ...options], { encoding: 'utf8' })
    .split('\0')
    .filter((file) => file && !skip.test(file) && existsSync(file)); // A deleted file is still listed until it is staged.
  let count = 0;
  for (const file of files) {
    for (const { line, kind } of problemsToReport(file, readFileSync(file, 'utf8'))) {
      console.error(`${file}:${line} looks like a ${kind}`);
      count += 1;
    }
  }
  if (count) process.exit(1);
  console.log(`Checked ${files.length} files: nothing found.`);
}
