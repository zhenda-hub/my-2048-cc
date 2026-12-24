/**
 * `public/games/_shared/fullscreen.js` 在 index.html 里全局加载，暴露 window.FullscreenKit。
 * 壳里（2048）用它开关全屏，目标元素由 index.html 的 data-target=".game-view" 指定。
 */
export interface FullscreenKit {
  enter(quiet?: boolean): boolean;
  exit(): void;
  toggle(): void;
  isOn(): boolean;
  sync(): void;
  readonly supported: boolean;
}

export function fsKit(): FullscreenKit | undefined {
  return (window as unknown as { FullscreenKit?: FullscreenKit }).FullscreenKit;
}
