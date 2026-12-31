import { fileURLToPath } from 'node:url';
import { satteri } from '@astrojs/markdown-satteri';
import starlight from '@astrojs/starlight';
import mermaid from 'astro-mermaid';
import { defineConfig } from 'astro/config';
import starlightAutoSidebar from 'starlight-auto-sidebar';
import starlightGitHubAlerts from 'starlight-github-alerts';
import starlightLinksValidator from 'starlight-links-validator';
import { linkToFiles } from './scripts/link-to-files.mjs';
import { redirectOldAddresses } from './scripts/redirect-old-addresses.mjs';

const repo = 'https://github.com/NHSISL/LondonDataService.docs';
// GitHub Pages serves the site under the repository name.
const base = '/LondonDataService.docs';

const files = {
  root: fileURLToPath(new URL('.', import.meta.url)),
  pages: fileURLToPath(new URL('./src/content/docs/', import.meta.url)),
  base,
  repo,
};

const group = (label, directory) => ({
  label,
  collapsed: true,
  items: [{ autogenerate: { directory, collapsed: true } }],
});

export default defineConfig({
  site: 'https://nhsisl.github.io',
  base,
  trailingSlash: 'always',
  markdown: {
    processor: satteri({
      mdastPlugins: [linkToFiles(files)],
    }),
  },
  integrations: [
    // Must come before Starlight, which would otherwise show each diagram as code.
    mermaid({ enableLog: false }),
    starlight({
      title: 'LDS documentation',
      description: 'Reference documentation for the datasets the London Data Service delivers.',
      logo: { src: './src/assets/onelondon-logo.png', alt: 'OneLondon' },
      favicon: '/favicon.png',
      customCss: ['./src/styles/theme.css'],
      locales: { root: { label: 'English', lang: 'en-GB' } },
      social: [{ icon: 'github', label: 'GitHub', href: repo }],
      editLink: { baseUrl: `${repo}/edit/main/` },
      components: { Footer: './src/components/Footer.astro' },
      plugins: [
        starlightGitHubAlerts(),
        // Names and orders each menu group from the _meta.yml file in its folder.
        starlightAutoSidebar(),
        // Fails the build on a broken internal link.
        starlightLinksValidator(),
      ],
      sidebar: [
        { label: 'Home', link: '/' },
        group('OLIDS', 'olids'),
        group('Commissioning Data Sets', 'commissioning-data-sets'),
        group('Ontoserver', 'ontoserver'),
        group('Contribute', 'contribute'),
      ],
    }),
    redirectOldAddresses(files),
  ],
});
