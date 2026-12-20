// 3DGS 校舎: 本館のみ・3秒サイトプリローダー後にビューア表示
import { test, expect } from '@playwright/test';

test.describe('school-3dgs-metaverse viewer', () => {
  test('opens main building viewer without mode query', async ({ page }) => {
    await page.goto('/school-3dgs-metaverse/');
    await expect(page).toHaveURL(/\/school-3dgs-metaverse\/?$/);
    await expect(page.locator('#viewer-mode-label')).toHaveText('本館メタバース');
    await expect(page.locator('.attribution')).toHaveText('大川技研様の協力によりメタバースを作成しました');
    const src = await page.locator('#viewer-frame').getAttribute('src');
    expect(src).toContain('viewer/index.html');
    expect(src).toContain('noanim');
    expect(src).not.toMatch(/poster=/);
    expect(decodeURIComponent(src)).toContain('matsuyamaminami-3.lcc2');
  });

  test('quality settings define main building initial spawn', async ({ request }) => {
    const response = await request.get('/school-3dgs-metaverse/settings-quality.json');
    expect(response.ok()).toBeTruthy();
    const settings = await response.json();
    expect(settings.cameras[0].initial).toEqual({
      position: [-7.56, 5.04, 29.11],
      target: [-9.18, 4.96, 27.94],
      fov: 85,
    });
  });

  test('shows DNA preloader for three seconds then reveals viewer', async ({ page }) => {
    await page.goto('/school-3dgs-metaverse/');
    await expect(page.locator('#preloader')).toBeVisible();
    await expect(page.locator('#viewer-view')).toHaveClass(/viewer-shell--gated/);
    await expect(page.locator('.mv-preloader__status')).toHaveText('モデルをダウンロード中...');

    await page.waitForTimeout(2500);
    await expect(page.locator('#preloader')).toBeVisible();

    await expect(page.locator('#preloader')).toBeHidden({ timeout: 2500 });
    await expect(page.locator('#viewer-view')).not.toHaveClass(/viewer-shell--gated/);
    await expect(page.locator('#viewer-view')).toBeVisible();
  });

  test('strips legacy mode query from URL', async ({ page }) => {
    await page.goto('/school-3dgs-metaverse/index.html?mode=quality');
    await expect(page).toHaveURL(/\/school-3dgs-metaverse\/index\.html$/);
    await page.waitForTimeout(3500);
    await expect(page.locator('#viewer-view')).toBeVisible();
  });

  test('hides viewer entry overlays in iframe document', async ({ page }) => {
    await page.goto('/school-3dgs-metaverse/');
    await page.waitForTimeout(3500);
    const frame = page.frameLocator('#viewer-frame');
    await expect(frame.locator('.sse-poster')).toBeHidden();
    await expect(frame.locator('.sse-loadingWrap')).toBeHidden();
  });

  test('shows live camera coords on desktop only', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/school-3dgs-metaverse/');
    await page.waitForTimeout(3500);
    await expect(page.locator('#spawn-coords')).toBeVisible();

    await page.evaluate(() => {
      const frame = document.getElementById('viewer-frame');
      const win = frame?.contentWindow;
      if (!win) {
        return;
      }
      const mockCam = {
        getPosition: () => ({ x: 1, y: 2, z: 3 }),
        forward: { x: 0, y: 0, z: 1 },
        camera: { fov: 85 },
      };
      win.app = {
        root: {
          findComponent: (type) => (type === 'camera' ? { entity: mockCam } : null),
        },
      };
    });

    await expect(page.locator('#spawn-coords')).toHaveText(
      '位置 position: [1.00, 2.00, 3.00] / 向き target: [1.00, 2.00, 5.00] / 視野角 fov: 85.0',
      { timeout: 3000 },
    );
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator('#spawn-coords')).toBeHidden();
  });

  test('top page main building card opens 3dgs without mode param', async ({ page }) => {
    await page.goto('/index.html#metaverse');
    const card = page.locator('.metaverse-card[onclick*="school-3dgs-metaverse"]');
    await expect(card.locator('img')).toHaveAttribute('src', /honkan-metaverse-thumb\.jpg/);
    await card.scrollIntoViewIfNeeded();
    await card.click();
    await expect(page).toHaveURL(/\/school-3dgs-metaverse\/?$/);
    expect(page.url()).not.toContain('mode=');
  });
});