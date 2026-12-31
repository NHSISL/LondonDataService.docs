// Lets a page link to another file by its path, such as [Patient](../people/Patient.md), so the same link
// works on the site, on GitHub and in an editor.
import { existsSync, readdirSync, statSync } from 'node:fs';
import { basename, dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { slug } from 'github-slugger';

const isFilePath = (url) => !/^([a-z][a-z\d+.-]*:|\/|#|\?)/i.test(url);

// Some computers ignore capitals in file names. The site's web address does not, so check the exact name.
const existsExactly = (path) => existsSync(path) && readdirSync(dirname(path)).includes(basename(path));

/** The web address for a link in a page, or undefined if the link is not to a file. */
export function resolveFileLink(url, page, { root, pages, base, repo }) {
  if (!isFilePath(url)) return undefined;
  const [path, hash] = url.split('#');
  const target = resolve(dirname(page), decodeURIComponent(path));
  if (!existsExactly(target)) throw new Error(`${relative(root, page)} links to a file that does not exist: ${url}`);

  const suffix = hash ? `#${hash}` : '';
  const pagePath = relative(pages, target);
  if (pagePath.startsWith('..') || !/\.mdx?$/.test(pagePath)) {
    const view = statSync(target).isDirectory() ? 'tree' : 'blob';
    return `${repo}/${view}/main/${encodeURI(relative(root, target))}${suffix}`;
  }
  // Astro names pages the same way, so v2.3.0.md becomes v230.
  const route = pagePath
    .replace(/\.mdx?$/, '')
    .replace(/(^|\/)index$/, '')
    .split('/')
    .map((part) => slug(part))
    .join('/');
  return `${base}/${route ? `${route}/` : ''}${suffix}`;
}

/** Markdown plugin that applies resolveFileLink to every link. */
export function linkToFiles(site) {
  const visit = (node, context) => {
    if (!context.fileURL) return;
    const url = resolveFileLink(node.url, fileURLToPath(context.fileURL), site);
    if (url) context.setProperty(node, 'url', url);
  };
  return { name: 'link-to-files', link: visit, definition: visit };
}
