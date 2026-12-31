---
title: Document standards
description: How to name, format and write pages for this documentation.
sidebar:
  order: 2
---

This guide outlines the standards for contributing Markdown documentation to the repository. Following these conventions ensures consistency, readability, and ease of collaboration.

## File naming conventions

- Use lowercase letters and hyphens (`-`) for file names.
- Avoid spaces, underscores, or special characters.
- File names should clearly reflect the topic (e.g., `zero-copy-cloning.md`).
- OLIDS table pages are the exception: they use the table's own name, such as `Patient_Address.md`.

## Folder structure

A page's folder is its place in the site menu. For example, `src/content/docs/olids/tables/people/Patient.md` is under **OLIDS > Tables > People**.

- Each dataset has its own folder in `src/content/docs/`. Datasets can be grouped, as in `commissioning-data-sets`.
- SQL, spreadsheets and other files go in a folder beside the page that describes them, such as `ndrs/` beside `ndrs.md`. Link to them from that page, because the menu shows pages only.
- Within a schema folder, keep T-SQL in `MSSQL` and Snowflake SQL in `snowflake`.

[CONTRIBUTING.md](../../../../CONTRIBUTING.md) explains how to add a page or a menu group, and how to see the site on your computer.

## Markdown formatting and linting

### Guide

Please review and follow the markdown guide here: https://learn.microsoft.com/en-us/contribute/content/markdown-reference

### Titles

- Put the page's title and a one-sentence description at the top of the file, between `---` lines. The site shows the title as the main heading, so do not repeat it with `#`.
- Use `##` for headings in the page, `###` for the level below, etc.
- Titles should be written in Sentence casing, i.e. subsequent words that are not proper nouns should not be capitalised.

### Bullet points

Use `-` or `*` for unordered bullet points.

Use `1` for all ordered bullet points. Do **not** use `2.`, `3.` etc. for the subsequent values, instead continue to type `1.`. Markdown will resolve the ordered list when rendering to the user.

### Code

- Use backticks for inline code: \`example\` (to display as `example`)
- Use triple backticks for code blocks

> [!TIP]
> When using triple backticks, ensure that you include the language to highlight the key words
> for example:
> ````md
> ```sql
>  SELECT * FROM my_table;
> ```
> ````
> will display as
> ```sql
> SELECT * FROM my_table;
> ```

## Tone and Style

- Write in a clear, concise, and friendly tone.
- Use active voice where possible.
- Avoid jargon unless explained.
- Ensure **all** acronyms are introduced with the full term explained.

## Code and SQL Standards

These standards apply when sharing code, or including example code for tips and guides.

- Use uppercase for SQL keywords (`SELECT`, `FROM`, `WHERE`).
- Use lowercase for table and column names unless otherwise required.
- Include comments in code blocks where helpful.

## Images and Diagrams

- All images and assets must be stored in a sub-folder named `images/` or `assets/` beneath the folder where the respective markdown file is stored.
- Use relative paths (not fully declared paths) to link images.
- Include alt text for accessibility:

Alt-text is contained inside the square brackets of your links
````markdown
  ![Zero Copy Clone Diagram](../images/zero-copy-clone.png)
````

## Badges and Shields

Consider using Shields.io badges for visual cues:

```markdown
![Markdown](https://img.shields.io/badge/docs-markdown-blue?logo=markdown)
```

## Linking
- Use relative links for internal navigation:

```markdown
  [Go to Snowflake Tips](../snowflake-tips/zero-copy-clone.md)
```

## Release notes

Release notes are generated in the delivery repositories, then copied here.

1. Save the note as its version number, such as `v2.3.0.md`, in `src/content/docs/olids/release-notes/`, under the component and major version.
1. Remove its `#` heading, and start the file with:

   ```yaml
   ---
   title: OLIDS_Share v2.3.0
   description: What changed in OLIDS_Share v2.3.0.
   sidebar:
     label: v2.3.0
   ---
   ```

The Home page and the release notes page then show the latest release by themselves.

The menu lists versions newest first, but reads them as text, so it would put v2.10.0 below v2.9.0. If a version reaches two digits, set `order` under `sidebar` in each note of that group.

## Review and Approval

- All contributions **must** go through a pull request and be peer-reviewed
- All PRs must be free of conflicts, authors are strongly advised to pull down changes from main before raising their pull requests.
- Ensure peer review before merging to `main`.

---
Thank you for helping maintain high-quality documentation!
