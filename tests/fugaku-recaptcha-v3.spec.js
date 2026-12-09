// reCAPTCHA v3 + ワンタイムトークン経由ダウンロード
import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const FIXTURE_ZIP = path.join(process.cwd(), 'development/simulation/data/recaptcha-e2e.zip');
const SAMPLE_ZIP = path.join(process.cwd(), 'development/simulation/data/download-sample.zip');

test.describe('富岳 reCAPTCHA v3 ダウンロード', () => {
    test.beforeAll(() => {
        const dir = path.dirname(FIXTURE_ZIP);
        fs.mkdirSync(dir, { recursive: true });
        if (!fs.existsSync(FIXTURE_ZIP)) {
            fs.writeFileSync(FIXTURE_ZIP, Buffer.alloc(256 * 1024, 0x5a));
        }
        if (!fs.existsSync(SAMPLE_ZIP)) {
            fs.writeFileSync(SAMPLE_ZIP, Buffer.alloc(512, 0x5a));
        }
    });

    test('siteverify 後にトークン URL で進捗が進む', async ({ page, baseURL }) => {
        test.setTimeout(120000);
        const origin = baseURL || 'http://127.0.0.1:8090';

        await page.addInitScript(() => {
            delete window.showSaveFilePicker;
            window.grecaptcha = {
                ready: (fn) => fn(),
                execute: async () => 'playwright-e2e-bypass',
            };
        });

        await page.goto('/development/fugaku/');
        await expect(page.locator('article[data-id="100"]')).toBeVisible({ timeout: 15000 });
        await page.locator('article[data-id="100"] .dl-btn').click();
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
        await expect(page.locator('#pPhase')).toHaveText(/転送中/, { timeout: 20000 });
        await expect.poll(async () => Number(await page.locator('#pPct').textContent()), { timeout: 30000 }).toBeGreaterThan(0);
        await expect.poll(async () => page.locator('#pPct').textContent(), { timeout: 30000 }).toBe('100');
        await expect(page.locator('#dlDone')).toBeVisible({ timeout: 15000 });
    });

    test('無効な reCAPTCHA では 403 で転送開始しない', async ({ page, baseURL }) => {
        const origin = baseURL || 'http://127.0.0.1:8090';
        await page.route('**/dev-admin-unified/api/fugaku-downloads.php', async (route) => {
            await route.fulfill({
                status: 403,
                contentType: 'application/json',
                body: JSON.stringify({ error: 'reCAPTCHA の検証に失敗しました' }),
            });
        });
        await page.route('**/data/fugaku.json', async (route) => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify([
                    {
                        id: 88,
                        title: 'recaptcha-e2e',
                        type: '解析データ',
                        filePath: 'development/simulation/data/recaptcha-e2e.zip',
                        fileSizeMB: 0.25,
                        published: true,
                        runDate: '2026-06-01',
                        tags: [],
                    },
                ]),
            });
        });
        await page.addInitScript(() => {
            window.grecaptcha = {
                ready: (fn) => fn(),
                execute: async () => 'bad-token',
            };
        });
        await page.goto(`${origin}/development/fugaku/`);
        await page.locator('.dl-btn').first().click();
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
        await expect(page.locator('#eCaptcha')).toHaveClass(/is-on/);
        await expect(page.locator('#dlProgress')).toBeHidden();
    });
});