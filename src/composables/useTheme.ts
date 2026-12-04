import { computed, ref } from 'vue';

/**
 * 主题状态是全局单例：首页和游戏视图各有一个切换按钮，必须共用同一份状态。
 * 初始值由 index.html 的内联脚本写进 <html data-theme>，这里只读、只切换。
 */
export type Theme = 'light' | 'dark';

const theme = ref<Theme>(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');

const themeIcon = computed(() => (theme.value === 'dark' ? '☀️' : '🌙'));
const themeLabel = computed(() => (theme.value === 'dark' ? '切换到亮色主题' : '切换到暗色主题'));

function applyTheme(t: Theme) {
  document.documentElement.dataset.theme = t;
  document.documentElement.style.colorScheme = t;
  try {
    localStorage.setItem('site-theme', t);
  } catch {
    /* 隐私模式下 localStorage 可能不可用，忽略即可 */
  }
}

function toggleTheme() {
  theme.value = theme.value === 'dark' ? 'light' : 'dark';
  applyTheme(theme.value);
}

export function useTheme() {
  return { theme, themeIcon, themeLabel, toggleTheme };
}
