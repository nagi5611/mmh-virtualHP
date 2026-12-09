// 富岳成果物一覧: ダウンロード進捗が実バイトに追従する（モックファイル）
import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const FIXTURE = path.join(process.cwd(), 'tests/fixtures/fugaku-dl-mock.zip');
const FIXTURE_BYTES = 256 * 1024;

test.beforeAll(() => {
    fs.mkdirSync(path.dirname(FIXTURE), { recursive: true });
    if (!fs.existsSync(FIXTURE) || fs.statSync(FIXTURE).size !== FIXTURE_BYTES) {
        fs.writeFileSync(FIXTURE, Buffer.alloc(FIXTURE_BYTES, 0x5a));
    }
});

test('実ダウンロード進捗とプログレス表示が同期する', async ({ page, baseURL }) => {
    test.setTimeout(120000);
    const origin = baseURL || 'http://127.0.0.1:8765';
    const mockUrl = `${origin}/tests/fixtures/fugaku-dl-mock.zip`;
    await page.addInitScript(() => {
        // テストでは保存先ダイアログを出さず XHR 経由で実進捗を検証する
        delete window.showSaveFilePicker;
    });
    await page.addInitScript(() => {
        window.grecaptcha = {
            ready: (fn) => fn(),
            execute: async () => 'progress-mock-recaptcha-token',
        };
    });

    await page.route('**/dev-admin-unified/api/fugaku-downloads.php', async (route) => {
        await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                status: 'success',
                data: {
                    downloadUrl: `${origin}/dev-admin-unified/api/fugaku-download-file.php?token=playwright-mock`,
                },
            }),
        });
    });

    await page.route('**/dev-admin-unified/api/fugaku-download-file.php*', async (route) => {
        const body = fs.readFileSync(FIXTURE);
        await route.fulfill({
            status: 200,
            headers: {
                'Content-Type': 'application/zip',
                'Content-Length': String(body.length),
            },
            body,
        });
    });

    await page.route('**/data/fugaku.json', async (route) => {
        const body = [
            {
                id: 99,
                order: 0,
                type: '解析データ',
                title: 'progress-mock',
                tags: ['test'],
                filePath: 'development/simulation/data/progress-mock.zip',
                externalUrl: mockUrl,
                fileSizeMB: FIXTURE_BYTES / (1024 * 1024),
                published: true,
                runDate: '2026-06-01',
            },
        ];
        await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(body),
        });
    });

    await page.goto('/development/fugaku/');
    await expect(page.locator('.dl-btn').first()).toBeVisible({ timeout: 15000 });
    await page.locator('.dl-btn').first().click();
    await expect(page.locator('#overlay')).toBeVisible();
    await expect(page.locator('#dlForm')).toBeVisible();
    await page.locator('#fName').fill('テスト');
    await page.locator('#fMail').fill('test@example.com');
    await page.evaluate(() => {
        const agree = document.querySelector('#fAgree');
        if (agree instanceof HTMLInputElement) {
            agree.checked = true;
            agree.dispatchEvent(new Event('change', { bubbles: true }));
        }
    });
    await page.locator('#submitBtn').click();

    await expect(page.locator('#pPhase')).toHaveText(/転送中|整合性/, { timeout: 15000 });
    await expect.poll(async () => page.locator('#pPct').textContent(), { timeout: 30000 }).not.toBe('0');
    await expect.poll(async () => {
        const pct = Number(await page.locator('#pPct').textContent());
        return pct >= 50;
    }, { timeout: 60000 }).toBe(true);
    await expect(page.locator('#dlDone')).toBeVisible({ timeout: 120000 });
    await expect(page.locator('#pPct').textContent()).resolves.toBe('100');
});

test('本番 fugaku.js は擬似進捗ロジックを含まない', async ({ request }) => {
    const res = await request.get('https://mmh-virtual.jp/development/fugaku/fugaku.js');
    expect(res.ok()).toBeTruthy();
    const text = await res.text();
    expect(text).toContain('downloadWithRealProgress');
    expect(text).not.toContain('task.rate * jitter');
});