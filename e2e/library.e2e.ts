import { test, expect } from '@playwright/test';

/**
 * 游戏库外壳的冒烟测试：路由 / 分享链接 / 更新公告 / 窄屏不溢出。
 * 这里只测「壳」，四个游戏各自的玩法由各自的机器人自测（?selftest=1 / ?bot=1）。
 *
 * 命名是 *.e2e.ts（不是 *.spec.ts），vitest 的默认 include 不会误抓。
 */
test.describe.configure({ mode: 'serial' });

test('首页：4 张卡片 + 顶部公告入口与主题按钮同一行', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('.lib-title')).toContainText('游戏库');
  await expect(page.locator('.game-card')).toHaveCount(4);

  const up = await page.locator('.updates-link').boundingBox();
  const theme = await page.locator('.theme-btn').boundingBox();
  const title = await page.locator('.lib-title').boundingBox();
  expect(up).not.toBeNull();
  expect(theme).not.toBeNull();
  expect(title).not.toBeNull();
  // 同一水平线、公告在左主题在右、都在标题上方
  expect(Math.abs(up!.y - theme!.y)).toBeLessThan(8);
  expect(theme!.x).toBeGreaterThan(up!.x);
  expect(up!.y).toBeLessThan(title!.y);
  await expect(page.locator('.updates-link')).toContainText('更新公告');
});

test('分享链接：直接打开 #/game/snake 进入贪吃蛇', async ({ page }) => {
  await page.goto('#/game/snake');
  await expect(page.locator('.game-name')).toHaveText('贪吃蛇');
  const src = await page.locator('iframe').getAttribute('src');
  expect(src).toContain('games/snake.html');
  expect(src).toContain('theme=');
  expect(page.url()).toContain('#/game/snake');
});

test('分享链接：#/game/2048 渲染棋盘而不是 iframe', async ({ page }) => {
  await page.goto('#/game/2048');
  await expect(page.locator('.game-name')).toHaveText('2048');
  await expect(page.locator('.game-2048')).toBeVisible();
  await expect(page.locator('iframe')).toHaveCount(0);
});

test('未知 id：全新加载与页内改 hash 都回到首页', async ({ page }) => {
  await page.goto('#/game/这个游戏不存在');
  await expect(page.locator('.game-card')).toHaveCount(4);
  expect(page.url()).toMatch(/#\/$/);

  await page.evaluate(() => { window.location.hash = '#/game/nope'; });
  await expect(page.locator('.game-card')).toHaveCount(4);
  await expect(page.locator('.game-bar')).toHaveCount(0);
  expect(page.url()).toMatch(/#\/$/);
});

test('点卡片改 URL，浏览器后退能回游戏库', async ({ page }) => {
  await page.goto('./');
  await page.locator('.game-card').nth(1).click();
  await expect(page).toHaveURL(/#\/game\/.+/);
  const name = await page.locator('.game-name').textContent();

  await page.goBack();
  await expect(page.locator('.game-card')).toHaveCount(4);
  expect(name?.trim()).toBeTruthy();
});

test('返回按钮回首页', async ({ page }) => {
  await page.goto('#/game/changzheng');
  await page.locator('.back-btn').click();
  await expect(page.locator('.lib-title')).toBeVisible();
  expect(page.url()).toMatch(/#\/$/);
});

test('更新公告页：条目渲染、可直接打开、返回可用', async ({ page }) => {
  await page.goto('#/updates');
  await expect(page.locator('.updates-title')).toHaveText('更新公告');
  await expect(page.locator('.log-item')).toHaveCount(13);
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
