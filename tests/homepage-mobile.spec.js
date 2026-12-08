// トップページのモバイル表示（ヘッダー・ヒーロー）を検証
import { test, expect } from '@playwright/test';

const MOBILE_VIEWPORTS = [
  { name: 'iphone-se', width: 375, height: 667 },
  { name: 'iphone-14', width: 390, height: 844 },
  { name: 'pixel-7', width: 412, height: 915 },
  { name: 'narrow-320', width: 320, height: 568 },
];

/** 横スクロールやビューポート外にはみ出す要素がないか */
async function assertNoHorizontalOverflow(page) {
  const result = await page.evaluate(() => {
    const docWidth = document.documentElement.clientWidth;
    const offenders = [];
    const selectors = ['.header', '.header-content', '.logo', '.nav-menu', '.nav-menu a', '.hero-slider'];
    for (const sel of selectors) {
      for (const el of document.querySelectorAll(sel)) {
        const r = el.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) continue;
        const leftOverflow = r.left < -1;
        const rightOverflow = r.right > docWidth + 1;
        if (leftOverflow || rightOverflow) {
          offenders.push({
            sel,
            left: Math.round(r.left),
            right: Math.round(r.right),
            width: Math.round(r.width),
            docWidth,
          });
        }
      }
    }
    const activeContent = document.querySelector(
      '.slider-container.light-mode-hero .slide.active .slide-content'
    );
    if (activeContent) {
      const r = activeContent.getBoundingClientRect();
      if (r.left < -1 || r.right > docWidth + 1) {
        offenders.push({
          sel: '.slide.active .slide-content',
          left: Math.round(r.left),
          right: Math.round(r.right),
          width: Math.round(r.width),
          docWidth,
        });
      }
    }
    return { docWidth, offenders };
  });
  expect(result.offenders, 'ビューポート外にはみ出し').toEqual([]);
}

/** ヒーロー内のテキストがスライダー枠内に収まるか */
async function assertHeroTextContained(page) {
  const result = await page.evaluate(() => {
    const hero = document.querySelector('.hero-slider');
    const content = document.querySelector('.slider-container.light-mode-hero .slide.active .slide-content');
    if (!hero || !content) return { ok: false, reason: 'missing hero or slide-content' };
    const hr = hero.getBoundingClientRect();
    const cr = content.getBoundingClientRect();
    const button = content.querySelector('.slide-button');
    const br = button ? button.getBoundingClientRect() : cr;
    const bottom = Math.max(cr.bottom, br.bottom);
    const top = Math.min(cr.top, hr.top);
    return {
      ok: cr.left >= hr.left - 2 && cr.right <= hr.right + 2 && top >= hr.top - 2 && bottom <= hr.bottom + 4,
      hero: { top: hr.top, bottom: hr.bottom, height: hr.height },
      content: { top: cr.top, bottom: cr.bottom, height: cr.height },
      buttonBottom: br.bottom,
    };
  });
  expect(result.ok, JSON.stringify(result)).toBeTruthy();
}

test.describe('トップページ モバイル', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.body.classList.contains('is-page-ready'), null, {
      timeout: 20000,
    });
    await page
      .waitForFunction(
        () => {
          const pre = document.querySelector('.preloader');
          if (!pre) return true;
          return getComputedStyle(pre).display === 'none' || pre.classList.contains('hidden');
        },
        null,
        { timeout: 10000 }
      )
      .catch(() => {});
  });

  for (const vp of MOBILE_VIEWPORTS) {
    test(`ヘッダーとヒーローが収まる (${vp.name} ${vp.width}x${vp.height})`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await assertNoHorizontalOverflow(page);
      await assertHeroTextContained(page);
      await expect(page.locator('.header')).toBeVisible();
      await expect(page.locator('.hero-slider')).toBeVisible();
    });
  }
});