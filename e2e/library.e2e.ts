import { test, expect } from '@playwright/test';
import { CHANGELOG } from '../src/data/changelog';

/**
 * 游戏库外壳的冒烟测试：路由 / 分享链接 / 更新公告 / 窄屏不溢出。
 * 这里只测「壳」，各游戏自己的玩法由各自的机器人自测（?selftest=1 / ?bot=1）。
 *
 * 命名是 *.e2e.ts（不是 *.spec.ts），vitest 的默认 include 不会误抓。
 */
test.describe.configure({ mode: 'serial' });

test('打赏组件不可用时仍能打开游戏，返回首页不重复创建入口', async ({ page }) => {
  await page.route('https://zhenda-donate.pages.dev/**', route => route.abort());
  await page.goto('./?theme=light');
  const donate = page.locator('zhenda-donate');
  await expect(donate).toHaveAttribute('theme', 'light');
  await page.locator('.theme-btn').click();
  await expect(donate).toHaveAttribute('theme', 'dark');
  await page.goto('./?theme=light#/game/2048');
  await expect(donate).toHaveCount(0);
  await page.goBack();
  await expect(donate).toHaveCount(1);
});

test('首页：默认全部 7 张卡片，横屏 3 / 竖屏 4 + 顶部公告入口与主题按钮同一行', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('.lib-title')).toContainText('游戏库');
  await expect(page.locator('.game-card')).toHaveCount(7);
  await page.getByRole('button', { name: /横屏/ }).click();
  await expect(page.locator('.game-card')).toHaveCount(3);
  await page.getByRole('button', { name: /竖屏/ }).click();
  await expect(page.locator('.game-card')).toHaveCount(4);

  const up = await page.locator('.updates-link').boundingBox();
  const theme = await page.locator('.theme-btn').boundingBox();
  const title = await page.locator('.lib-title').boundingBox();
  expect(up).not.toBeNull();
  expect(theme).not.toBeNull();
  expect(title).not.toBeNull();
  // 同一行、公告在主题左、栏头顶条不再把卡片挤下去
  expect(Math.abs(up!.y - theme!.y)).toBeLessThan(8);
  expect(theme!.x).toBeGreaterThan(up!.x);
  expect(Math.abs(up!.y + up!.height / 2 - (title!.y + title!.height / 2))).toBeLessThan(30);
  await expect(page.locator('.updates-link')).toContainText('更新公告');
});

test('分享链接：直接打开 #/game/snake 进入贪吃蛇（整页，非 iframe）', async ({ page }) => {
  await page.goto('#/game/snake');
  // iframe 类游戏会 location.replace 到游戏本体；iOS Safari 下 iframe 内手势全失效，必须整页打开
  await page.waitForURL(/games\/snake\.html\?theme=/, { timeout: 10000 });
  await expect(page.locator('canvas')).toBeVisible();
  await expect(page.locator('iframe')).toHaveCount(0);
});

test('游戏本体在左上角留了返回游戏库的入口', async ({ page }) => {
  const games: [string, string, string][] = [
    ['neon-runner', 'neon-runner.html', '../'],
    ['changzheng', 'changzheng/index.html', '../../'],
    ['snake', 'snake.html', '../'],
    ['coaster', 'coaster/index.html', '../../'],
    ['seabreeze', 'seabreeze/index.html', '../../'],
    ['newyear', 'newyear/index.html', '../../'],
  ];
  for (const [id, file, href] of games) {
    await page.goto(`games/${file}`);
    const link = page.locator('#backlib');
    await expect(link, `${id} 缺少返回入口`).toBeVisible();
    expect(await link.getAttribute('href')).toBe(href);
    // 44px 触控下限
    const box = await link.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(40);
  }
});

test('分享链接：#/game/2048 渲染棋盘而不是 iframe', async ({ page }) => {
  await page.goto('#/game/2048');
  await expect(page.locator('.game-name')).toHaveText('2048');
  await expect(page.locator('.game-2048')).toBeVisible();
  await expect(page.locator('iframe')).toHaveCount(0);
});

test('未知 id：全新加载与页内改 hash 都回到首页', async ({ page }) => {
  await page.goto('#/game/这个游戏不存在');
  await expect(page.locator('.game-card')).toHaveCount(7);
  expect(page.url()).toMatch(/#\/$/);

  await page.evaluate(() => { window.location.hash = '#/game/nope'; });
  await expect(page.locator('.game-card')).toHaveCount(7);
  await expect(page.locator('.game-bar')).toHaveCount(0);
  expect(page.url()).toMatch(/#\/$/);
});

test('点卡片进游戏，浏览器后退能回游戏库', async ({ page }) => {
  await page.goto('./');
  await page.locator('.game-card').nth(1).click();          // 霓虹跑酷（iframe 类 → 整页打开）
  await page.waitForURL(/games\/neon-runner\.html/, { timeout: 10000 });
  await expect(page.locator('#backlib')).toBeVisible();

  await page.goBack();
  await expect(page.locator('.game-card')).toHaveCount(7);
});

test('更新公告页：条目渲染、可直接打开、返回可用', async ({ page }) => {
  await page.goto('#/updates');
  await expect(page.locator('.updates-title')).toHaveText('更新公告');
  await expect(page.locator('.log-item')).toHaveCount(CHANGELOG.length);
  // 日期分组按倒序：第一组最新
  const dates = await page.locator('.log-date').allTextContents();
  expect([...dates]).toEqual([...dates].sort().reverse());

  await page.locator('.back-btn').click();
  await expect(page.locator('.lib-title')).toBeVisible();
});

test('窄屏 320px：首页与公告页都没有横向滚动', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  for (const hash of ['./', '#/updates']) {
    await page.goto(hash);
    const { scrollW, clientW } = await page.evaluate(() => ({
      scrollW: document.scrollingElement!.scrollWidth,
      clientW: document.scrollingElement!.clientWidth,
    }));
    expect(scrollW, `横向溢出：${hash}`).toBeLessThanOrEqual(clientW);
  }
});
