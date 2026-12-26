/* 全屏共享模块（/games/_shared/fullscreen.js）—— 所有独立游戏页共用一份。
 *
 * 用法：页面里加一行 <script src="…/_shared/fullscreen.js" data-…></script>
 *   data-pos="tr|tl|br|bl"          全屏按钮钉在哪个角（默认 tr）
 *   data-auto="none|gesture|selector"  自动全屏：gesture=页面首次点击；selector=点某个元素
 *   data-auto-selector="#startBtn"  data-auto="selector" 时的选择器
 *   data-target=""                   要全屏的元素（空 = documentElement）；Vue 壳可传 .game-view
 *   data-button="on|off"             是否自动注入角落按钮（off = 只要 API）
 *   data-lock="none|landscape"       默认 none（全屏 ≠ 横屏，竖屏游戏绝不能锁）
 *
 * 暴露 window.FullscreenKit = { enter, exit, toggle, isOn, supported, sync }
 * 尺寸重算不用各游戏改：进入/退出后 dispatch 一次 window resize（各游戏的 resize 监听自动接上）。
 * 配色走 CSS 变量（不设则用原默认青蓝）：--fs-kit-ink / --fs-kit-bg / --fs-kit-line /
 *   --fs-kit-bg-hover / --fs-kit-line-hover / --fs-kit-on / --fs-kit-on-line，在各页 :root 里覆盖即可。
 */
(function () {
  'use strict';
  if (window.FullscreenKit) return;

  var script = document.currentScript;
  var ds = (script && script.dataset) || {};
  var cfg = {
    pos: ds.pos || 'tr',
    auto: ds.auto || 'none',
    autoSelector: ds.autoSelector || '',
    target: ds.target || '',
    when: ds.when || '',
    sync: ds.sync || '',
    button: ds.button !== 'off',
    lock: ds.lock || 'none',
  };

  var docEl = document.documentElement;
  var supported = (function () {
    try { return !!(docEl.requestFullscreen || docEl.webkitRequestFullscreen); } catch (_) { return false; }
  })();

  function targetEl() {
    if (cfg.target) {
      var el = document.querySelector(cfg.target);
      if (el) return el;
    }
    return docEl;
  }
  function fsElement() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
  function isOn() { return !!fsElement(); }

  /* ---------- 样式（注入一次） ---------- */
  var css = [
    '#fsKitBtn{position:fixed;z-index:115;display:inline-flex;align-items:center;justify-content:center;',
    '  width:clamp(44px,calc(var(--fs,17px) * 2.6),56px);height:clamp(44px,calc(var(--fs,17px) * 2.6),56px);',
    '  padding:0;border-radius:999px;border:1px solid var(--fs-kit-line,rgba(255,255,255,.28));',
    '  background:var(--fs-kit-bg,rgba(10,14,22,.5));color:var(--fs-kit-ink,#fff);',
    '  font-size:calc(var(--fs,17px) * 0.95);line-height:1;cursor:pointer;',
    '  -webkit-tap-highlight-color:transparent;backdrop-filter:blur(8px);',
    '  transition:background .15s,border-color .15s,opacity .15s}',
    '#fsKitBtn:hover{background:var(--fs-kit-bg-hover,rgba(20,30,45,.75));border-color:var(--fs-kit-line-hover,rgba(255,255,255,.55))}',
    '#fsKitBtn.on{color:var(--fs-kit-on,#8fe9ff);border-color:var(--fs-kit-on-line,rgba(143,233,255,.6))}',
    '#fsKitBtn .fsk-i{position:absolute;opacity:0;visibility:hidden}',
    '#fsKitBtn:not(.on) .fsk-i[data-f="off"],#fsKitBtn.on .fsk-i[data-f="on"]{position:static;opacity:1;visibility:visible}',
    '#fsKitBtn[data-pos="tr"]{top:calc(var(--s,12px) * 1 + env(safe-area-inset-top,0px));right:calc(var(--s,12px) * 1.2 + env(safe-area-inset-right,0px))}',
    '#fsKitBtn[data-pos="tl"]{top:calc(var(--s,12px) * 1 + env(safe-area-inset-top,0px));left:calc(var(--s,12px) * 1.2 + env(safe-area-inset-left,0px))}',
    '#fsKitBtn[data-pos="br"]{bottom:calc(var(--s,12px) * 1 + env(safe-area-inset-bottom,0px));right:calc(var(--s,12px) * 1.2 + env(safe-area-inset-right,0px))}',
    '#fsKitBtn[data-pos="bl"]{bottom:calc(var(--s,12px) * 1 + env(safe-area-inset-bottom,0px));left:calc(var(--s,12px) * 1.2 + env(safe-area-inset-left,0px))}',
    '#fsKitToast{position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);',
    '  z-index:120;max-width:min(86vw,420px);padding:10px 16px;border-radius:12px;border:1px solid rgba(255,255,255,.22);',
    '  background:rgba(10,14,22,.94);color:#fff;font-size:14px;line-height:1.5;text-align:center;',
    '  opacity:0;visibility:hidden;transition:opacity .25s,visibility .25s;pointer-events:none}',
    '#fsKitToast.on{opacity:1;visibility:visible}',
  ].join('\n');
  var style = document.createElement('style');
  style.textContent = css;
  (document.head || docEl).appendChild(style);

  /* ---------- 按钮 ---------- */
  var btn = null;
  if (cfg.button) {
    btn = document.createElement('button');
    btn.id = 'fsKitBtn';
    btn.type = 'button';
    btn.dataset.pos = cfg.pos;
    btn.title = '进入全屏，隐藏手机状态栏与浏览器地址栏';
    btn.setAttribute('aria-label', '进入全屏');
    btn.setAttribute('aria-pressed', 'false');
    btn.innerHTML = '<span class="fsk-i" data-f="off">\u26F6</span><span class="fsk-i" data-f="on">\u2921</span>';
    document.body.appendChild(btn);
    btn.addEventListener('click', function (e) { e.stopPropagation(); toggle(false); });
  }

  /* ---------- 提示条（浏览器不支持网页全屏时） ---------- */
  var toast = null, toastTimer = 0;
  function showToast() {
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'fsKitToast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      toast.textContent = '当前浏览器不支持网页全屏 · iPhone 可点「分享 → 添加到主屏幕」后从主屏幕全屏打开';
      document.body.appendChild(toast);
    }
    toast.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('on'); }, 5200);
  }

  /* 页面已有自己的全屏按钮时（data-sync），帮它们同步 .on / aria / title */
  var syncBtns = [];
  if (cfg.sync) { try { syncBtns = Array.prototype.slice.call(document.querySelectorAll(cfg.sync)); } catch (_) {} }

  /* ---------- 状态同步 ---------- */
  var wasOn = false;
  function sync() {
    var on = isOn();
    var changed = on !== wasOn;
    wasOn = on;
    docEl.classList.toggle('fs-on', on);
    if (document.body) document.body.classList.toggle('fs-on', on);
    for (var bi = 0; bi < syncBtns.length; bi++) {
      var sb = syncBtns[bi];
      sb.classList.toggle('on', on);
      sb.setAttribute('aria-pressed', String(on));
      sb.setAttribute('aria-label', on ? '退出全屏' : '进入全屏');
      sb.title = on ? '退出全屏（Esc 亦可退出）' : '进入全屏，隐藏手机状态栏与浏览器地址栏';
    }
    if (btn) {
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-pressed', String(on));
      btn.setAttribute('aria-label', on ? '退出全屏' : '进入全屏');
      btn.title = on ? '退出全屏（Esc 亦可退出）' : '进入全屏，隐藏手机状态栏与浏览器地址栏';
    }
    if (changed) {
      if (on && cfg.lock === 'landscape') {
        try {
          var o = screen.orientation;
          var p = o && o.lock && o.lock('landscape');
          if (p && p.catch) p.catch(function () {});
        } catch (_) { /* ignore */ }
      } else if (!on && cfg.lock === 'landscape') {
        try { var o2 = screen.orientation; if (o2 && o2.unlock) o2.unlock(); } catch (_) { /* ignore */ }
      }
      /* 让各游戏自己的 resize 监听重算画布 / 相机（不用逐个改游戏） */
      try { window.dispatchEvent(new Event('resize')); } catch (_) { /* ignore */ }
    }
  }

  function enter(quiet) {
    if (isOn()) return true;
    var el = targetEl();
    try {
      var p = null;
      if (el.requestFullscreen) p = el.requestFullscreen({ navigationUI: 'hide' });
      else if (el.webkitRequestFullscreen) p = el.webkitRequestFullscreen();
      else { if (!quiet) showToast(); return false; }
      if (p && typeof p.then === 'function') {
        p.then(sync, function () {
          /* 自动请求被拒（例如触摸设备 pointerdown 还没拿到用户激活）→ 允许下一次点击重试 */
          if (quiet) autoTried = false;
          else if (!isOn()) showToast();
        });
      }
      sync();
      return true;
    } catch (_) {
      if (!quiet) showToast();
      return false;
    }
  }
  function exit() {
    if (!isOn()) return;
    try {
      var fn = document.exitFullscreen || document.webkitExitFullscreen;
      var p = fn && fn.call(document);
      if (p && p.catch) p.catch(function () {});
    } catch (_) { /* ignore */ }
  }
  function toggle(quiet) { if (isOn()) exit(); else enter(quiet); }

  document.addEventListener('fullscreenchange', sync);
  document.addEventListener('webkitfullscreenchange', sync);

  /* ---------- 自动全屏（手势内、只试一次、失败静默；桌面/手机都算） ---------- */
  var autoTried = false;
  function tryAuto() {
    if (autoTried || !supported || isOn()) return;
    if (cfg.when && !document.querySelector(cfg.when)) return;
    autoTried = true;
    enter(true);
  }
  /* 用 pointerdown（而非 click）：手指一碰就进全屏，不用等抬手；click 作为老浏览器兜底 */
  /* pointerdown 抢先（手指一碰就进全屏）；同时听 click 兜底 —— 触摸设备上 pointerdown 可能还没拿到
     用户激活（被拒后上面会把 autoTried 复位），click 时一定有了，重试即可成功 */
  var EVS = ('PointerEvent' in window) ? ['pointerdown', 'click'] : ['click'];
  if (cfg.auto === 'gesture') {
    EVS.forEach(function (evName) {
      document.addEventListener(evName, function (e) {
        var t = e.target;
        if (t && t.closest && t.closest('button, a, input, select, textarea, #fsKitBtn')) return;
        tryAuto();
      }, true);
    });
  }
  /* 选择器可与 gesture 同时生效：点开始按钮也立即全屏（按钮本身被 gesture 排除） */
  if (cfg.autoSelector) {
    EVS.forEach(function (evName) {
      document.addEventListener(evName, function (e) {
        var t = e.target;
        if (t && t.closest && t.closest(cfg.autoSelector)) tryAuto();
      }, true);
    });
  }

  sync();
  window.FullscreenKit = {
    enter: function (quiet) { return enter(quiet === true); },
    exit: exit,
    toggle: function () { toggle(false); },
    isOn: isOn,
    sync: sync,
    get supported() { return supported; },
  };
})();
