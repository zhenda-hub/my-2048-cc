<template>
  <div class="updates">
    <div class="updates-head">
      <button class="back-btn" @click="goHome">← 返回游戏库</button>
      <button class="theme-btn inline" :aria-label="themeLabel" @click="toggleTheme">{{ themeIcon }}</button>
    </div>

    <div class="updates-inner">
    <h1 class="updates-title">更新公告</h1>
    <p class="updates-note">只记新增和修复，按日期倒序</p>

    <ol class="log">
      <li v-for="group in groups" :key="group.date" class="log-day">
        <div class="log-date">{{ group.date }}</div>
        <ul class="log-items">
          <li v-for="(item, i) in group.items" :key="i" class="log-item">
            <span class="tag" :class="item.kind">{{ KIND_LABEL[item.kind] }}</span>
            <span class="log-text">{{ item.text }}</span>
          </li>
        </ul>
      </li>
    </ol>

    <footer class="updates-footer">
      <a :href="REPO_URL" target="_blank" rel="noopener noreferrer">在 GitHub 上看全部提交 ↗</a>
    </footer>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { CHANGELOG } from '@/data/changelog';
import type { ChangeKind } from '@/data/changelog';
import { useTheme } from '@/composables/useTheme';

const router = useRouter();
const { themeIcon, themeLabel, toggleTheme } = useTheme();

const REPO_URL = 'https://github.com/zhenda-hub/my-2048-cc';
const KIND_LABEL: Record<ChangeKind, string> = { new: '新增', fix: '修复' };

/* 同一天的多条合并成一组：日期只出现一次，读起来清爽 */
const groups = computed(() => {
  const out: { date: string; items: { kind: ChangeKind; text: string }[] }[] = [];
  for (const e of CHANGELOG) {
    const last = out[out.length - 1];
    if (last && last.date === e.date) last.items.push({ kind: e.kind, text: e.text });
    else out.push({ date: e.date, items: [{ kind: e.kind, text: e.text }] });
  }
  return out;
});

function goHome() {
  router.push('/');
}
</script>

<style scoped>
.updates {
  position: relative;
  min-height: 100vh;
  min-height: 100dvh;
  min-height: calc(var(--vh, 1vh) * 100);
  box-sizing: border-box;
  padding: calc(var(--s) * 2.1);
  background: radial-gradient(80% 80% at 50% 20%, var(--bg-a) 0%, var(--bg-b) 70%);
  color: var(--text);
}

.updates-head {
  display: flex;
  align-items: center;
  gap: calc(var(--s) * 1.25);
  margin-bottom: calc(var(--s) * 2);
}

.back-btn {
  display: inline-flex;
  align-items: center;
  min-height: calc(var(--fs) * 2.6);   /* 44px 触控下限 */
  background: transparent;
  border: 1px solid var(--line-strong);
  color: var(--accent-text);
  border-radius: 8px;
  padding: calc(var(--s) * 0.6) calc(var(--s) * 1.4);
  cursor: pointer;
  font-family: inherit;
  font-size: calc(var(--fs) * 0.82);
}

.back-btn:hover {
  background: var(--glow);
}

.theme-btn.inline {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  margin-left: auto;
  width: calc(var(--fs) * 2.2);
  height: calc(var(--fs) * 2.2);
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--surface-glass);
  color: var(--accent-text);
  font-size: calc(var(--fs) * 0.88);
  line-height: 1;
  cursor: pointer;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.theme-btn.inline:hover {
  border-color: var(--accent);
  box-shadow: 0 0 calc(var(--s) * 1.6) var(--glow);
}

/* 内容整体居中：以前只有 .log 限宽，宽屏上整页贴左边 */
.updates-inner {
  max-width: 52em;
  margin-inline: auto;
}

.updates-inner .updates-title,
.updates-inner .updates-note {
  text-align: center;
}

.updates-title {
  font-size: min(calc(var(--fs) * 1.7), 9vw);
  letter-spacing: 0.06em;
  line-height: 1.2;
  color: var(--accent);
  text-shadow: 0 0 calc(var(--s) * 2.5) var(--glow);
}

.updates-note {
  margin-top: calc(var(--s) * 0.8);
  font-size: calc(var(--fs) * 0.72);
  letter-spacing: 0.08em;
  color: var(--text-mute);
}

/* 正文宽度由 .updates-inner 的 52em 限制，条目本身左对齐更好读 */
.log {
  list-style: none;
  margin: calc(var(--s) * 2.2) 0 0;
  padding: 0;
}

.log-day {
  padding: calc(var(--s) * 1.1) 0;
  border-top: 1px solid var(--line);
}

.log-date {
  font-size: calc(var(--fs) * 0.78);
  letter-spacing: 0.14em;
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
}

.log-items {
  list-style: none;
  margin: calc(var(--s) * 0.7) 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: calc(var(--s) * 0.7);
}

/* 标签与文字两列：标签固定宽度，长句换行时左边留整齐的槽 */
.log-item {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: baseline;
  column-gap: calc(var(--s) * 1);
}

.tag {
  flex: none;
  padding: calc(var(--s) * 0.08) calc(var(--s) * 0.6);
  border-radius: 999px;
  border: 1px solid var(--line-strong);
  font-size: calc(var(--fs) * 0.68);
  letter-spacing: 0.08em;
  line-height: 1.7;
  white-space: nowrap;
  color: var(--accent-text);
  background: var(--glow);
}

.tag.fix {
  border-color: var(--line);
  color: var(--text-dim);
  background: transparent;
}

.log-text {
  font-size: calc(var(--fs) * 0.9);
  line-height: 1.6;
  letter-spacing: 0.02em;
  color: var(--text);
  overflow-wrap: anywhere;
  text-wrap: pretty;
}

.updates-footer {
  margin-top: calc(var(--s) * 2);
  padding-top: calc(var(--s) * 1.4);
  border-top: 1px solid var(--line);
  font-size: calc(var(--fs) * 0.75);
  letter-spacing: 0.04em;
}

.updates-footer a {
  color: var(--text-dim);
  text-decoration: none;
}

.updates-footer a:hover {
  color: var(--accent-text);
}
</style>
