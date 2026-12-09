import { defineConfig } from '@playwright/test';

/**
 * E2E 配置要点：
 * - `channel: 'chrome'` 用本机已装的 Chrome，不下载 Playwright 自带的 Chromium（省 ~150MB）
 * - 端口 5510：避开 Windows 保留段 5119-5218（5501 也会 EACCES），也不和开发预览常用的 5173/5900 撞
 * - `--strictPort`：端口被占时立刻失败，而不是悄悄换个端口让测试跑到旧服务上
 * - 测试文件名用 *.e2e.ts，vitest 的默认 include（*.test./*.spec.）不会误抓
 */
export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.e2e.ts',
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:5510/my-2048-cc/',
    channel: 'chrome',
    headless: true,
    // 游戏都有 WebAudio，静音避免 CI/后台刷声音
    launchOptions: { args: ['--mute-audio'] },
  },
  webServer: {
    command: 'npm run build && node node_modules/vite/bin/vite.js preview --port 5510 --strictPort --host 127.0.0.1',
    url: 'http://127.0.0.1:5510/my-2048-cc/',
    reuseExistingServer: false,
    timeout: 180_000,
    stdout: 'ignore',
    stderr: 'pipe',
  },
});
