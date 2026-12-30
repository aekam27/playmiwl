import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { withPreview } from './test-preview.mjs';

const { version } = JSON.parse(await readFile('package.json', 'utf8'));
const name = 'Miwl-Standalone-' + version;
const temp = await mkdtemp(join(tmpdir(), 'miwl offline '));
const output = process.env.MIWL_SCREENSHOTS;
if (output) await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--mute-audio'],
});
try {
  execFileSync('unzip', ['-q', 'release/' + name + '.zip', '-d', temp]);
  await withPreview(join(temp, name), async (base) => {
    async function visit(path, check, mobile = false) {
      const page = await browser.newPage({
        viewport: mobile ? { width: 390, height: 844 } : { width: 960, height: 640 },
        isMobile: mobile,
        hasTouch: mobile,
      });
      const errors = [];
      const workers = [];
      page.setDefaultTimeout(60000);
      page.on('console', (message) => {
        if (message.type() === 'error') console.error(message.text());
      });
      page.on('worker', (w) => workers.push(w.url()));
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('response', (res) => {
        if (res.status() >= 400) errors.push(res.status() + ' ' + res.url());
      });
      await page.route('**/*', (route) => {
        const url = new URL(route.request().url());
        if (url.origin === base || url.protocol === 'data:') return route.continue();
        errors.push('Unexpected external request to ' + url.host);
        return route.abort();
      });
      const capture = async (label) => {
        if (output) await page.screenshot({ path: join(output, label + '.png') });
      };
      try {
        assert.equal((await page.goto(base + path)).status(), 200);
        await check(page, capture, workers);
        assert.deepEqual(errors, []);
        console.log('Passed with external requests blocked', path);
      } catch (error) {
        console.error(
          'State at failure',
          path,
          errors,
          workers,
          (await page.locator('body').innerText()).slice(0, 400),
        );
        throw error;
      } finally {
        await page.close();
      }
    }

    await visit('/', async (page, capture, workers) => {
      // The cover is interactive before the WebGL module finishes loading.
      // Check that the game actually selected 3D before testing its controls.
      await page.waitForFunction(
        () =>
          !document.getElementById('skyRush').hidden ||
          document.getElementById('cityPlayTitle').textContent !== 'Start 3D career',
      );
      assert.equal(await page.locator('#cityPlayTitle').textContent(), 'Start 3D career');
      await page.locator('#cityStart').waitFor();
      await capture('menu');
      await page.locator('#cityStart').click();
      // Software rendering can spend over a minute compiling the first scene on a busy runner.
      const start = Date.now();
      await page.locator('#city:not(.building) #cityAct').waitFor({ timeout: 180000 });
      console.log('First scene ready in', Date.now() - start, 'ms');
      assert.equal(await page.locator('#cityActLabel').textContent(), 'Get up');
      assert.ok(workers.some((url) => /\/street-worker-[A-Z0-9]+\.js$/.test(url)));
      await capture('career');
      await page.keyboard.press('e');
      await page.waitForFunction(() => document.getElementById('cityActLabel').textContent !== 'Get up');
      await page.waitForFunction(() => localStorage.getItem('one-more-try.harbour.v1') !== null);
      await capture('morning');
      await page.goto(base + '/');
      await page.getByRole('button', { name: 'Continue 3D career' }).waitFor();
    });

    await visit(
      '/#survival',
      async (page, capture) => {
        const dialog = page.locator('#survivalDialog[open]');
        await dialog.waitFor();
        const choice = dialog.locator('.shiftGold').first();
        await choice.waitFor();
        const before = await dialog.innerText();
        await capture('desk');
        await choice.tap();
        await page.waitForFunction(
          (text) => document.getElementById('survivalDialog').innerText !== text,
          before,
        );
        await page.locator('#shiftClose').tap();
        await dialog.waitFor({ state: 'hidden' });
      },
      true,
    );

    await visit('/#flight', async (page, capture) => {
      await page.locator('#arcade').waitFor();
      await page
        .getByText(/Sky Rush/i)
        .filter({ visible: true })
        .first()
        .waitFor();
      await page.locator('#pause').click();
      await capture('flight');
    });

    await visit('/classic/', async (page, capture) => {
      await page.locator('#primaryAction').click();
      await page.locator('#primaryAction').waitFor({ state: 'hidden' });
      await page.locator('#game').waitFor();
      await page.keyboard.press('Space');
      await capture('classic');
    });
  });
} finally {
  await browser.close();
  await rm(temp, { recursive: true, force: true });
}
