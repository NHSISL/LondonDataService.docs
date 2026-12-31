// Keeps links to the previous site working. That site used the repository's old folders as its addresses:
// OLIDS/Documentation/known-issues.md was at OLIDS/Documentation/known-issues.html, and a README was
// at the address of its folder.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveFileLink } from './link-to-files.mjs';

/** The file the previous site served for a Markdown file. */
export const oldPagePath = (file) =>
  /(^|\/)readme\.md$/i.test(file) ? file.replace(/readme\.md$/i, 'index.html') : file.replace(/\.md$/, '.html');

/** A page that sends the reader on, keeping any #heading. The link is for a browser that does neither. */
export const redirectPage = (url) => `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<title>This page has moved</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="${url}">
<script>location.replace(${JSON.stringify(url)} + location.hash)</script>
<meta http-equiv="refresh" content="0; url=${url}">
</head>
<body><p>This page has moved to <a href="${url}">${url}</a>.</p></body>
</html>
`;

/** Adds a redirect for each entry in old-addresses.json, which maps an old file to where it is now. */
export function redirectOldAddresses(site) {
  const list = join(site.root, 'scripts/old-addresses.json');
  return {
    name: 'redirect-old-addresses',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const moves = Object.entries(JSON.parse(readFileSync(list, 'utf8')));
        for (const [oldFile, newFile] of moves) {
          // Throws if the new file has since moved, so the list cannot go out of date unnoticed.
          const url = resolveFileLink(`../${encodeURI(newFile)}`, list, site);
          const page = join(fileURLToPath(dir), oldPagePath(oldFile));
          if (existsSync(page)) throw new Error(`A redirect would replace a page: ${oldFile}`);
          mkdirSync(dirname(page), { recursive: true });
          writeFileSync(page, redirectPage(url));
        }
        logger.info(`Added ${moves.length} redirects from the previous site.`);
      },
    },
  };
}
