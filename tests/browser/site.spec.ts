import { existsSync, readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

// The build's own list of pages, so a new page is checked without changing this file.
const sitemap = 'dist/sitemap-0.xml';
if (!existsSync(sitemap)) throw new Error('No built site found. Run `npm run build` first.');
const base = '/LondonDataService.docs/';
const pages = [...readFileSync(sitemap, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(
  (match) => new URL(match[1]!).pathname.slice(base.length) || './',
);
pages.push('404.html');

// Starlight's search button is named "Search" and shows "Search Ctrl K". The extra text is a shortcut
// hint, also given in aria-keyshortcuts, and saying "Search" to voice control works. Only this rule on
// this button is ignored.
const accepted = new Set(['label-content-name-mismatch: button[data-open-modal=""]']);

// 320 pixels is the narrowest width WCAG 2.2 AA asks for; 390 is a common phone.
const phoneWidths = [320, 390];

const wcag = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

// Diagrams are drawn in the browser, after the page loads. The largest page has 16 of them.
const diagramTimeout = 30_000;
test.describe.configure({ timeout: 60_000 });

async function openPage(page: Page, path: string) {
  await page.goto(path);
  await expect(page.locator('pre.mermaid:not(:has(svg))')).toHaveCount(0, { timeout: diagramTimeout });
}

test('the list of pages is not empty', () => {
  expect(pages.length).toBeGreaterThan(10);
});

for (const path of pages) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`${path} has working diagrams and passes accessibility checks in ${colorScheme} mode`, async ({ browser }) => {
      const context = await browser.newContext({ colorScheme });
      const page = await context.newPage();
      await openPage(page, path);
      await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
      await expect(page.locator('pre.mermaid').filter({ hasText: 'Syntax error' })).toHaveCount(0);
      const { violations } = await new AxeBuilder({ page }).withTags(wcag).analyze();
      const problems = violations
        .flatMap(({ id, nodes }) => nodes.map((node) => `${id}: ${node.target.join(' ')}`))
        .filter((problem) => !accepted.has(problem));
      expect(problems).toEqual([]);
      await context.close();
    });
  }

  test(`${path} does not scroll sideways on a phone`, async ({ page }) => {
    for (const width of phoneWidths) {
      await page.setViewportSize({ width, height: 800 });
      await openPage(page, path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `at ${width} pixels wide`).toBe(0);
    }
  });
}

test('the site title is not cut off on a phone', async ({ page }) => {
  for (const width of phoneWidths) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('./');
    const title = page.locator('.site-title span');
    const hidden = await title.evaluate((element) => element.scrollWidth - element.clientWidth);
    expect(hidden, `at ${width} pixels wide`).toBeLessThanOrEqual(0);
  }
});

test('search finds a page and opens it', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Search' }).click();
  await page.getByRole('dialog').getByRole('textbox').fill('allergy');
  await page.getByRole('dialog').getByRole('link', { name: 'Allergy_Intolerance' }).first().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Allergy_Intolerance');
});

test('a reader can switch to dark mode, and the choice is kept', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('./');
  await page.getByRole('combobox', { name: 'Select theme' }).first().selectOption('dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.goto('olids/known-issues/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('the menu opens at the current page', async ({ page }) => {
  await page.goto('olids/tables/care-events/observation/');
  const menu = page.getByRole('navigation', { name: 'Main' });
  await expect(menu.getByRole('link', { name: 'Observation', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(menu.getByRole('link', { name: 'Observation', exact: true })).toBeVisible();
  await expect(menu.getByRole('link', { name: 'Schedule', exact: true })).toBeHidden();
});

test('an old address leads to the page that replaced it', async ({ page }) => {
  await page.goto('OLIDS/Documentation/known-issues.html#made-up-heading');
  await expect(page).toHaveURL(/\/olids\/known-issues\/#made-up-heading$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Known issues');
});

test('the home page links to the latest release of each part of OLIDS', async ({ page }) => {
  await page.goto('./');
  const releases = page.getByRole('main').getByRole('link', { name: /^\w+ v[\d.]+$/ });
  await expect(releases).toHaveCount(4);
  await releases.first().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/ v[\d.]+$/);
});

test('every page links to the accessibility statement', async ({ page }) => {
  await page.goto('olids/known-issues/');
  await page.getByRole('link', { name: 'Accessibility statement' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Accessibility statement');
});
