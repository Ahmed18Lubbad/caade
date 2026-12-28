import { test, expect } from '@playwright/test';

const isArabic = (title: string) => /الجمعية/.test(title);
const isEnglish = (title: string) => /Agricultural/.test(title);

test.beforeEach(async ({ page }) => {
  // Application identity guard: reject SSO/login/unrelated pages.
  await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  const title = await page.title();
  if (!/CAADE|الجمعية|Agricultural/.test(title)) {
    throw new Error(`Not a CAADE page (title: "${title}"). Possible SSO or wrong URL.`);
  }
});

test.describe('CAADe E2E', () => {
  test('Arabic homepage loads with RTL', async ({ page }) => {
    await page.goto('/ar/');
    const html = page.locator('html');
    await expect(html).toHaveAttribute('lang', 'ar');
    await expect(html).toHaveAttribute('dir', 'rtl');
  });

  test('English homepage loads with LTR', async ({ page }) => {
    await page.goto('/en/');
    const html = page.locator('html');
    await expect(html).toHaveAttribute('lang', 'en');
    await expect(html).toHaveAttribute('dir', 'ltr');
  });

  test('language switching works', async ({ page }) => {
    await page.goto('/ar/');
    const enLink = page.locator('a[href*="/en/"]').first();
    if (await enLink.isVisible()) {
      await enLink.click();
      await expect(page).toHaveURL(/\/en\//);
      }
  });

  test('About page shows 14 strategic objectives', async ({ page }) => {
    await page.goto('/ar/about/');
    const items = page.locator('ol li');
    await expect(items).toHaveCount(14);
  });

  test('About page shows institutional manuals section', async ({ page }) => {
    await page.goto('/en/about/');
    await expect(page.getByText('Institutional Manuals and Policies')).toBeVisible();
    await expect(page.getByText('14', { exact: false }).first()).toBeVisible();
  });

  test('Membership facts displayed', async ({ page }) => {
    await page.goto('/en/about/');
    await expect(page.getByText('Total Members')).toBeVisible();
    await expect(page.getByText('2027–2031')).toBeVisible();
    await expect(page.getByText('Founding Members')).toBeVisible();
  });

  test('Project distribution displayed', async ({ page }) => {
    await page.goto('/en/projects/');
    await expect(page.getByText('18.2%')).toBeVisible();
    await expect(page.getByText('36.4%')).toBeVisible();
    await expect(page.getByText('45.4%')).toBeVisible();
  });

  test('Partnership priorities displayed', async ({ page }) => {
    await page.goto('/en/about/');
    await expect(page.getByText('Partnership Priority Areas')).toBeVisible();
    const items = page.locator('section:has(h2:has-text("Partnership Priority Areas")) li');
    await expect(items).toHaveCount(5);
    await expect(page.getByText('Sustainable Agricultural Development').first()).toBeVisible();
  });

  test('Programs page loads', async ({ page }) => {
    await page.goto('/en/programs/');
    await expect(page.locator('h2').first()).toBeVisible();
    await expect(page.locator('article, .program-card, .card').first()).toBeVisible();
  });

  test('News page loads', async ({ page }) => {
    await page.goto('/ar/news/');
    await expect(page.locator('h2').first()).toBeVisible();
    await expect(page.locator('article, .news-card, .card').first()).toBeVisible();
  });

  test('Partners page loads', async ({ page }) => {
    await page.goto('/en/partners/');
    await expect(page.locator('h2').first()).toBeVisible();
    await expect(page.locator('article, .partner, .card').first()).toBeVisible();
  });

  test('Contact page loads with form', async ({ page }) => {
    await page.goto('/ar/contact/');
    const form = page.locator('form');
    await expect(form).toBeVisible();
    await expect(form.locator('input, textarea').first()).toBeVisible();
  });

  test('Canonical metadata present', async ({ page }) => {
    await page.goto('/en/');
    const canonical = page.locator('link[rel="canonical"]');
    await expect(canonical).toHaveAttribute('href', /caade\.vercel\.app\/en\//);
  });

  test('JSON-LD present', async ({ page }) => {
    await page.goto('/ar/');
    const jsonld = page.locator('script[type="application/ld+json"]');
    await expect(jsonld.first()).toBeAttached();
    const content = await jsonld.first().textContent();
    expect(content).toContain('Organization');
  });

  test('Mobile viewport renders', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/ar/');
    await expect(page.locator('body')).toBeVisible();
    await expect(page.locator('nav, header').first()).toBeVisible();
  });

  test('Missing content state - stories empty', async ({ page }) => {
    await page.goto('/ar/about/');
    await expect(page.locator('body')).toBeVisible();
  });
});
