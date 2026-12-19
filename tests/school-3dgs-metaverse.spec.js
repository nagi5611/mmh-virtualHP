// 3DGS 校舎: モード選択とビューア遷移（LCC2 本体は配置しない）
import { test, expect } from '@playwright/test';

test.describe('school-3dgs-metaverse chooser', () => {
  test('shows two mode cards on entry', async ({ page }) => {
    await page.goto('/school-3dgs-metaverse/');
    await expect(page.getByRole('heading', { name: '表示モードを選んでください' })).toBeVisible();
    await expect(page.locator('#hop-quality')).toBeVisible();
    await expect(page.locator('#hop-light')).toBeVisible();
    await page.locator('#hop-light').click();
    await expect(page.locator('#hop-light')).toHaveAttribute('aria-selected', 'true');
    await page.locator('#hop-enter').click();
    await expect(page).toHaveURL(/mode=light/);
  });

  test('quality mode opens viewer shell with iframe', async ({ page }) => {
    await page.goto('/school-3dgs-metaverse/index.html?mode=quality');
    await expect(page.locator('#chooser-view')).toBeHidden();
    await expect(page.locator('#viewer-view')).toBeVisible();
    await expect(page.locator('#viewer-mode-label')).toHaveText('構成重視メタバース');
    const src = await page.locator('#viewer-frame').getAttribute('src');
    expect(src).toContain('viewer/index.html');
    expect(src).not.toContain('mode=quality');
    expect(decodeURIComponent(src)).toContain('matsuyamaminami-3.lcc2');
  });

  test('light mode points at ver02 lcc2 in iframe src', async ({ page }) => {
    await page.goto('/school-3dgs-metaverse/index.html?mode=light');
    const src = await page.locator('#viewer-frame').getAttribute('src');
    expect(decodeURIComponent(src)).toContain('matsuyamaminami-2.lcc2');
    expect(decodeURIComponent(src)).toContain('budget=4');
  });

  test('top page links to 3dgs entry', async ({ page }) => {
    await page.goto('/index.html#metaverse');
    const card = page.locator('#metaverse .metaverse-card', { hasText: '3D Gaussian Splatting' });
    await expect(card).toBeVisible();
    await card.click();
    await expect(page).toHaveURL(/school-3dgs-metaverse\/?/);
  });
});