import { createRouter, createWebHashHistory } from 'vue-router';
import HomeView from '@/views/HomeView.vue';
import GameView from '@/views/GameView.vue';
import UpdatesView from '@/views/UpdatesView.vue';
import { getGame } from '@/games/registry';

/**
 * 用 hash 而不是 history：GitHub Pages 是纯静态托管，没有服务端重写，
 * history 模式下直接访问 /my-2048-cc/game/snake 会 404。
 *
 * 分享链接：…/#/game/snake、…/#/game/2048、…/#/game/neon-runner、…/#/game/changzheng
 */
export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/updates', name: 'updates', component: UpdatesView },
    // 只对已注册的 id 放行；未知/拼错的 id 在进入前就回首页（不留白屏）
    {
      path: '/game/:id',
      name: 'game',
      component: GameView,
      props: true,
      beforeEnter: (to) => (getGame(String(to.params.id)) ? true : '/'),
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  // 换游戏/回首页都回到顶部（原来是手动 scrollTo）
  scrollBehavior: () => ({ top: 0 }),
});
