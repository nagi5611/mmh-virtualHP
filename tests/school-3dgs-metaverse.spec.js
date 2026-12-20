// 3DGS 校舎: 構成重視デフォルトとビューア遷移（LCC2 本体は配置しない）
import { test, expect } from '@playwright/test';

test.describe('school-3dgs-metaverse viewer', () => {
  test('opens quality viewer by default without chooser', async ({ page }) => {
    await page.goto('/school-3dgs-metaverse/');
    await expect(page.locator('#viewer-view')).toBeVisible();
    await expect(page.getByRole('heading', { name: '表示モードを選んでください' })).toHaveCount(0);
    await expect(page.locator('#viewer-mode-label')).toHaveText('構成重視メタバース');
    const src = await page.locator('#viewer-frame').getAttribute('src');
    expect(src).toContain('viewer/index.html');
    expect(decodeURIComponent(src)).toContain('matsuyamaminami-3.lcc2');
  });

  test('quality mode opens viewer shell with iframe', async ({ page }) => {
    await page.goto('/school-3dgs-metaverse/index.html?mode=quality');
    await expect(page.locator('#viewer-view')).toBeVisible();
    await expect(page.locator('#viewer-mode-label')).toHaveText('構成重視メタバース');
    const src = await page.locator('#viewer-frame').getAttribute('src');
    expect(src).toContain('viewer/index.html');
    expect(decodeURIComponent(src)).toContain('matsuyamaminami-3.lcc2');
  });

  test('light mode points at ver02 lcc2 in iframe src', async ({ page }) => {
    await page.goto('/school-3dgs-metaverse/index.html?mode=light');
    const src = await page.locator('#viewer-frame').getAttribute('src');
    expect(decodeURIComponent(src)).toContain('matsuyamaminami-2.lcc2');
    expect(decodeURIComponent(src)).toContain('budget=4');
  });

  test('top page main building card opens 3dgs quality viewer', async ({ page }) => {
    await page.goto('/index.html#metaverse');
    const card = page.locator('.metaverse-card[onclick*="school-3dgs-metaverse"]');
    await card.scrollIntoViewIfNeeded();
    await expect(card).toBeVisible();
    await card.click();
    await expect(page).toHaveURL(/school-3dgs-metaverse\/.*mode=quality/);
    await expect(page.locator('#viewer-frame')).toBeVisible();
  });
});