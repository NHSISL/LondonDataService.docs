# Contributing to LondonDataService.docs

Thank you for helping improve the OneLondon Data Product documentation!

## Where to Start

Please read the [README](README.md) and the [contribution pages](src/content/docs/contribute/index.md) before submitting changes. There are also [guides to writing Markdown](_contribution-guide/writing-resources/).

## Quick Guidelines

* **No patient-identifiable data:** Never include real NHS numbers, patient records, or sensitive clinical examples in issues, pull requests, or sample queries.
* **Dataset issues:** To report a data quality quirk or schema discrepancy (for example, in OLIDS), please use our [Issue templates](https://github.com/NHSISL/LondonDataService.docs/issues/new/choose).
* **Markdown formatting:** Ensure any new or edited Markdown files pass the repository's `.markdownlint.json` rules before opening a Pull Request.

## The documentation site

The pages in `src/content/docs/` are built into a website. A page's folder is its place in the menu: `olids/tables/people/Patient.md` is under **OLIDS > Tables > People**. To move a page in the menu, move its file.

### See the site on your computer

Install the version of [Node.js](https://nodejs.org/) named in `.nvmrc`, then run `npm ci` once. After that, `npm run dev` shows the site and updates it as you edit.

### Add a page

1. Create a `.md` file in the folder for its place in the menu.
1. Start it with a title, a one-sentence description and its position in the menu group. Start headings at `##`, because the title is already the main heading.

   ```yaml
   ---
   title: Patient
   description: A person as registered, or receiving care, at one provider.
   sidebar:
     order: 2
   ---
   ```

1. For a release note, also follow [Release notes](src/content/docs/contribute/document-standards.md).
1. Link to other files by their path, such as `[Person](../people/Person.md)`. The same link works on the site and on GitHub.

### Add a menu group

Create a folder, with a `_meta.yml` file that names it and gives its position:

```yaml
label: Care events
order: 5
collapsed: true
```

A new dataset also needs a line under `sidebar` in `astro.config.mjs`.

### Move a page

Move the file, then update links to it: the build stops and names any link that no longer works. If the old file is in `scripts/old-addresses.json`, change its new path there too. That list redirects readers from the addresses the site used before.

### Check your change

Run `npm run check`. It looks for passwords and NHS numbers in every file, then checks links, accessibility and the phone layout. The first time, run `npx playwright install chromium`.
