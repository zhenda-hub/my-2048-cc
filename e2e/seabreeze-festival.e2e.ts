import { expect, test } from '@playwright/test';

const park = 'games/seabreeze/index.html?dpr=1';

test('海风湾默认进入圣诞皮肤，慢加载时以最后一次选择为准', async ({ page }) => {
  test.setTimeout(90000);
  let requested = 0;
  await page.route('**/festivals/christmas.js', async route => {
    requested++;
    await new Promise(resolve => setTimeout(resolve, 300));
    await route.continue();
  });
  await page.goto(park);
  await expect(page.locator('#help')).toHaveClass(/show/);
  await expect(page.locator('#btn-skin')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => page.evaluate(() => (window as any).__park.festivalId)).toBe('christmas');
  expect(requested).toBe(1);
  const state = await page.evaluate(async () => {
    const api = (window as any).__park;
    await Promise.all([api.setFestival('default'), api.setFestival('christmas')]);
    return [api.festivalId, api.env.sky.material.uniforms.uPalette.value, api.audio.stateName];
  });
  expect(state).toEqual(['christmas', true, 'none']);
  expect(page.url()).toMatch(/festival=christmas/);
});

test('海风湾节日切换保留时段，卸载还原沙面、HUD、场景及音乐', async ({ page }) => {
  test.setTimeout(90000);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', msg => { if (/Shader Error/.test(msg.text())) errors.push(msg.text()); });
  await page.goto(park + '&festival=default');
  const skinBtn = page.locator('#btn-skin');
  await expect(skinBtn).toBeVisible({ timeout: 30000 });
  await expect(skinBtn).toHaveAttribute('aria-pressed', 'false');
  await skinBtn.click();
  await expect(page).toHaveURL(/festival=christmas/);
  await page.reload();
  await expect(skinBtn).toHaveAttribute('aria-pressed', 'true', { timeout: 30000 });
  expect(await page.evaluate(() => (window as any).__park.audio.stateName)).toBe('none');
  await page.locator('#help-close').click();
  await page.locator('[data-look="man"]').click();
  await page.keyboard.press('n');
  await page.waitForFunction(() => (window as any).__park.game.night === 1);
  const checks = await page.evaluate(async () => {
    const api = (window as any).__park;
    const sand = api.scene.getObjectByName('terrain-beach');
    const panel = () => getComputedStyle(document.querySelector('.chip')!).backgroundColor;
    const started = api.audio.festivalPlaying;
    await api.setFestival('default');
    const original = sand.material, geometry = sand.geometry, bg = panel(), count = api.scene.children.length;
    const fog = api.scene.fog.color.clone();
    const render = () => new Promise(requestAnimationFrame);
    for (let i = 0; i < 5; i++) {
      await api.setFestival('christmas');
      await api.setFestival('christmas');
      await render();
      if (sand.material === original || sand.geometry !== geometry || bg === panel() ||
          !api.audio.festivalPlaying || fog.equals(api.scene.fog.color) ||
          api.scene.children.length !== count + 1) return 'install';
      await api.setFestival('default');
      await render();
      if (sand.material !== original || bg !== panel() || api.audio.festivalPlaying ||
          api.scene.children.length !== count || !fog.equals(api.scene.fog.color)) return 'uninstall';
    }
    return [started, api.game.timeIdx, api.festivalId];
  });
  expect(checks).toEqual([true, 1, 'default']);
  await expect(page).toHaveURL(/dpr=1&festival=default/);
  expect(errors).toEqual([]);
});
