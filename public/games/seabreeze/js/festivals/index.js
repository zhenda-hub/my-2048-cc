import * as THREE from '../../../vendor/three/three.module.js';

const registry = [
  { id: 'default', label: '原版' },
  { id: 'christmas', label: '圣诞节', load: () => import('./christmas.js') },
];
// 默认入口就是圣诞皮肤（?festival=default 回原版）
const DEFAULT_ID = 'christmas';

function picker(change) {
  const label = document.createElement('label');
  label.className = 'festival-picker';
  const select = document.createElement('select');
  for (const entry of registry) select.add(new Option(entry.label, entry.id));
  // The how-to dialog normally consumes arrows for game controls.
  select.addEventListener('keydown', e => e.stopPropagation());
  select.addEventListener('change', () => change(select.value));
  label.append('节日', select);
  document.querySelector('.help-foot').prepend(label);
  return select;
}

// A candidate owns only its private resources. Even a partially built pack can be dropped.
function prepare(pack, isTouch, surfaces, env) {
  const group = new THREE.Group(), owned = new Set(), cleanup = [];
  const own = resource => { owned.add(resource); return resource; };
  const swaps = [], clones = new Map();
  const style = document.createElement('style');
  let hooks;
  function dispose() {
    group.removeFromParent();
    style.remove();
    for (const [mesh, original, clone] of swaps) if (mesh.material === clone) mesh.material = original;
    for (const release of [() => hooks?.uninstall?.(), ...cleanup.reverse(), ...Array.from(owned, r => () => r.dispose())]) {
      try { release(); } catch (err) { console.warn('Festival cleanup', err); }
    }
    group.clear();
    owned.clear();
  }
  try {
    hooks = pack.install({ group, own, isTouch, onCleanup: fn => cleanup.push(fn) });
    if (pack.sand) for (const [mesh, original] of surfaces) {
      if (!clones.has(original)) {
        const clone = own(original.clone());
        pack.sand(clone, env.waterGLSL, env.shared.uTime);
        clones.set(original, clone);
      }
      swaps.push([mesh, original, clones.get(original)]);
    }
    style.textContent = 'body{' + Object.entries(pack.hud ?? {}).map(([k, v]) => '--' + k + ':' + v).join(';') + '}';
    return {
      dispose, update: hooks?.update,
      apply(scene, audio) {
        scene.add(group);
        document.head.append(style);
        for (const [mesh, , clone] of swaps) mesh.material = clone;
        env.setPalette(pack.palette);
        audio.setFestivalMusic(pack.music);
      },
    };
  } catch (err) {
    dispose();
    throw err;
  }
}

export function createFestivals({ scene, env, audio, isTouch }) {
  const surfaces = scene.children.filter(m => m.name.startsWith('terrain-beach') || m.name === 'static:sandBeach')
    .map(mesh => [mesh, mesh.material]);
  let active = null, id = 'default', revision = 0;
  const initial = new URL(location.href).searchParams.get('festival') ?? DEFAULT_ID;
  const select = picker(set);

  function sync() {
    if (select) select.value = id;
    const url = new URL(location.href);
    if (select || id !== 'default') url.searchParams.set('festival', id);
    else url.searchParams.delete('festival');
    if (location.href !== url.href) history.replaceState(history.state, '', url);
  }
  async function set(request) {
    const ticket = ++revision;
    const entry = registry.find(e => e.id === request) ?? registry[0];
    if (entry.id === id) { sync(); return id; }
    let next = null;
    try {
      const pack = await entry.load?.();
      if (ticket !== revision) return id;
      if (pack) next = prepare(pack, isTouch, surfaces, env);
    } catch (err) {
      if (ticket === revision) { console.warn('Festival unavailable', err); sync(); }
      return id;
    }
    if (ticket !== revision) { next?.dispose(); return id; }
    // Apply before releasing the old resources so a failed activation can roll back.
    try {
      if (next) next.apply(scene, audio);
      else { env.setPalette(null); audio.setFestivalMusic(null); }
    } catch (err) {
      next?.dispose();
      if (active) active.apply(scene, audio);
      else { env.setPalette(null); audio.setFestivalMusic(null); }
      console.warn('Festival activation', err);
      sync();
      return id;
    }
    const previous = active;
    active = next;
    id = entry.id;
    previous?.dispose();
    sync();
    return id;
  }
  set(initial);
  return {
    get id() { return id; }, set,
    update(dt, camera, night, noon, dive) { active?.update?.(dt, camera, night, noon, dive); },
  };
}
