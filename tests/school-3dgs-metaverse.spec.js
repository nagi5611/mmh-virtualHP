// 3DGS 校舎: 本館のみ・パラメータなし入場（LCC2 本体は配置しない）
import { test, expect } from '@playwright/test';

test.describe('school-3dgs-metaverse viewer', () => {
  test('opens main building viewer without mode query', async ({ page }) => {
    await page.goto('/school-3dgs-metaverse/');
    await expect(page).toHaveURL(/\/school-3dgs-metaverse\/?$/);
    await expect(page.locator('#viewer-view')).toBeVisible();
    await expect(page.getByRole('heading', { name: '表示モードを選んでください' })).toHaveCount(0);
    await expect(page.locator('#viewer-mode-label')).toHaveText('本館メタバース');
    await expect(page.locator('.attribution')).toHaveText('大川義賢様の協力によりメタバースを作成しました');
    const src = await page.locator('#viewer-frame').getAttribute('src');
    expect(src).toContain('viewer/index.html');
    expect(src).toContain('noanim');
    expect(src).not.toMatch(/poster=/);
    expect(decodeURIComponent(src)).toContain('matsuyamaminami-3.lcc2');
  });

  test('strips legacy mode query from URL', async ({ page }) => {
    await page.goto('/school-3dgs-metaverse/index.html?mode=quality');
    await expect(page).toHaveURL(/\/school-3dgs-metaverse\/index\.html$/);
    await expect(page.locator('#viewer-mode-label')).toHaveText('本館メタバース');
  });

  test('hides viewer entry overlays in iframe document', async ({ page }) => {
    await page.goto('/school-3dgs-metaverse/');
    const frame = page.frameLocator('#viewer-frame');
    await expect(frame.locator('.sse-poster')).toBeHidden();
    await expect(frame.locator('.sse-loadingWrap')).toBeHidden();
  });

  test('top page main building card opens 3dgs without mode param', async ({ page }) => {
    await page.goto('/index.html#metaverse');
    const card = page.locator('.metaverse-card[onclick*="school-3dgs-metaverse"]');
    await card.scrollIntoViewIfNeeded();
    await expect(card).toBeVisible();
    await card.click();
    await expect(page).toHaveURL(/\/school-3dgs-metaverse\/?$/);
    expect(page.url()).not.toContain('mode=');
    await expect(page.locator('#viewer-frame')).toBeVisible();
  });
});