// Pure navigation + fixed-map projection logic for Sea Breeze Bay.
// No DOM / Three.js dependency so it can be imported directly in Node for self-tests.

export const MAP_BOUNDS = Object.freeze({ x0: -150, x1: 230, z0: -178, z1: 190 });   // must match park.js drawParkMap bounds
export const MAP_SIZE = 440;
const MAP_SPAN_X = MAP_BOUNDS.x1 - MAP_BOUNDS.x0;
const MAP_SPAN_Z = MAP_BOUNDS.z1 - MAP_BOUNDS.z0;

// Same projection as drawParkMap() in park.js (square backing canvas, north-up); used by route/pin/marker overlays and hit testing.
export function mapXY(wx, wz, size = MAP_SIZE) {
  const sc = size / MAP_SPAN_X;
  const ox = -MAP_BOUNDS.x0 * sc, oz = -MAP_BOUNDS.z0 * sc;
  const zoff = (size - MAP_SPAN_Z * sc) / 2;
  return { X: ox + wx * sc, Z: zoff + oz + wz * sc, sc };
}

// World -> client (viewport) coordinates for the fixed minimap canvas.
export function mapToClient(wx, wz, rect, size = MAP_SIZE) {
  const p = mapXY(wx, wz, size);
  const localX = p.X * rect.width / size, localY = p.Z * rect.height / size;
  return { x: rect.left + localX, y: rect.top + localY, localX, localY };
}

// Client coordinates -> minimap backing-canvas pixels.
export function clientToBacking(clientX, clientY, rect, size = MAP_SIZE) {
  return { x: (clientX - rect.left) * size / rect.width, y: (clientY - rect.top) * size / rect.height };
}

// Client coordinates -> world (x,z), inverse of mapXY().
export function clientToMapWorld(clientX, clientY, rect, size = MAP_SIZE) {
  const b = clientToBacking(clientX, clientY, rect, size);
  const sc = size / MAP_SPAN_X;
  const ox = -MAP_BOUNDS.x0 * sc, oz = -MAP_BOUNDS.z0 * sc;
  const zoff = (size - MAP_SPAN_Z * sc) / 2;
  return { x: (b.x - ox) / sc, z: (b.y - zoff - oz) / sc };
}

// ---------------------------------------------------------------------------
// Walkway graph: nodes sit on the real paving (plaza / main street / garden paths / promenade / boardwalk / ramps / pier /
// mechanical ring road), so the route polyline never crosses buildings, fences, the fountain basin or open water.
// ---------------------------------------------------------------------------
const RAW_NODES = [
  // entrance, forecourt & plaza
  ['p_spawn', 0, 122], ['p_steps', 0, 114], ['p_gate', 0, 103.5], ['p_plaza_e', 10, 102.35], ['p_plaza_n', 0, 96.2],
  ['fc_west', -31.8, 122.2],   // west forecourt in front of the south rental bay
  // main street (x = 0 is clear between the two stall rows)
  ['m92', 0, 92], ['m80', 0, 80], ['m68', 0, 68], ['m56', 0, 56], ['m44', 0, 44], ['m32', 0, 32], ['m20', 0, 20], ['m8', 0, 8], ['m_m4', 0, -4], ['m15', 0, -15],
  // east-west garden path at z = -18 + gate openings
  ['g_cross_mid', 2, -18], ['g_cross_w', -25, -18], ['g_cross_e', 30, -18],
  // octagonal ring around the fountain basin (radius 14.5 m on the paving disc)
  ['fs', 2, -30.5], ['fsw', -8.25, -34.75], ['fw', -12.5, -45], ['fnw', -8.25, -55.25], ['fn', 2, -59.5],
  ['fne', 12.25, -55.25], ['fe', 16.5, -45], ['fse', 12.25, -34.75],
  // west / east garden gates
  ['g_west_gate', -25, -45], ['g_east_gate', 30, -45],
  // north path to the lookout (pergola centre x = 2, sign bypass x = 3.6)
  ['g_north1', 2, -74], ['g_north2', 2, -90], ['g_north3', 3.6, -99.5], ['g_lookout', 2, -104.5],
  // promenade spine (x = 37)
  ['prom_m100', 37, -100], ['prom_m80', 37, -80], ['prom_m60', 37, -60], ['prom_m45', 37, -45], ['prom_m40', 37, -40], ['prom_m18', 37, -18],
  ['prom_0', 37, 0], ['prom_20', 37, 20], ['prom_40', 37, 40], ['prom_60', 37, 60], ['prom_80', 37, 80], ['prom_100', 37, 100],
  // boardwalk (x = 48) + beach access ramps at z = -80 / -40 / 40
  ['bw_m80', 48, -80], ['bw_m40', 48, -40], ['bw_20', 48, 20], ['bw_40', 48, 40],
  // beach: lighthouse approach, stage, surf shack
  ['be_m80', 59, -80], ['be_lh1', 70, -80], ['be_lh2', 82, -77], ['be_lh3', 92, -75], ['lh_pt', 92, -86.8],
  ['be_m40', 59, -40], ['be_stage1', 67, -48], ['stage_pt', 73, -56.5], ['be_surf', 54.2, -32],
  // beach: pier approach from the z = 40 ramp
  ['be_40', 59, 40], ['be_p1', 67, 47], ['be_p2', 84, 45], ['be_p3', 96, 36], ['be_pier_in', 99, 24],
  ['be_jet', 102.5, 44],   // jet ski berth on the Jinwan beach waterline
  ['north_beach', 2, -116], ['south_beach', 0, 133],   // north / south shore beaches (jet ski berths 青浪号 / 金浪号)
  // pier ramp + deck (kiosk sits at z ~18.4, so deck nodes stay on the south half)
  ['pier_ramp', 104, 20], ['pier_start', 108, 21.2], ['pier_mid', 130, 20], ['pier_end', 144, 20],
  // mechanical zone ring road (matches the rectangle drawn on the map)
  ['ring_ne', -34, -22], ['ring_e1', -34, 6], ['ring_se', -34, 64],
  ['ring_s_east', -48, 64], ['ring_s_mid', -62, 64], ['ring_s_pend', -78, 64], ['ring_s_drop', -108, 64],
  ['ring_sw', -118, 64], ['ring_w1', -118, 22], ['ring_nw', -118, -22], ['ring_n_bumper', -104, -22],
  // mechanical attractions (spokes from the ring road to their entrance / interactable anchors)
  ['ferris_e', -41, 6], ['ferris_se', -45, 20.5], ['ferris_queue', -62, 23], ['ferris_pt', -62, 19.4],
  ['coaster_pt', -104, -28.4], ['drop_pt', -108, 56.6], ['pend_pt', -78, 58.2], ['carousel_pt', -48, 58.4],
  ['bumper_pt', -102, 0],
];

const RAW_EDGES = [
  // entrance + main street
  ['p_spawn', 'p_steps'], ['p_steps', 'p_gate'], ['p_spawn', 'south_beach'], ['p_spawn', 'fc_west'], ['p_gate', 'p_plaza_e'], ['p_gate', 'p_plaza_n'], ['p_plaza_n', 'm92'],
  ['m92', 'm80'], ['m80', 'm68'], ['m68', 'm56'], ['m56', 'm44'], ['m44', 'm32'], ['m32', 'm20'], ['m20', 'm8'], ['m8', 'm_m4'], ['m_m4', 'm15'],
  ['m15', 'g_cross_mid'], ['g_cross_mid', 'g_cross_w'], ['g_cross_mid', 'g_cross_e'], ['g_cross_mid', 'fs'],
  // fountain ring
  ['fs', 'fsw'], ['fsw', 'fw'], ['fw', 'fnw'], ['fnw', 'fn'], ['fn', 'fne'], ['fne', 'fe'], ['fe', 'fse'], ['fse', 'fs'],
  ['fw', 'g_west_gate'], ['fe', 'g_east_gate'], ['g_east_gate', 'prom_m45'], ['g_cross_e', 'prom_m18'],
  // north path
  ['fn', 'g_north1'], ['g_north1', 'g_north2'], ['g_north2', 'g_north3'], ['g_north3', 'g_lookout'], ['g_lookout', 'north_beach'],
  // promenade spine + boardwalk
  ['prom_m100', 'prom_m80'], ['prom_m80', 'prom_m60'], ['prom_m60', 'prom_m45'], ['prom_m45', 'prom_m40'], ['prom_m40', 'prom_m18'], ['prom_m18', 'prom_0'],
  ['prom_0', 'prom_20'], ['prom_20', 'prom_40'], ['prom_40', 'prom_60'], ['prom_60', 'prom_80'], ['prom_80', 'prom_100'],
  ['prom_m80', 'bw_m80'], ['prom_m40', 'bw_m40'], ['prom_20', 'bw_20'], ['bw_20', 'bw_40'], ['prom_40', 'bw_40'],
  // beach -80 (lighthouse)
  ['bw_m80', 'be_m80'], ['be_m80', 'be_lh1'], ['be_lh1', 'be_lh2'], ['be_lh2', 'be_lh3'], ['be_lh3', 'lh_pt'],
  // beach -40 (stage + surf shack)
  ['bw_m40', 'be_m40'], ['be_m40', 'be_stage1'], ['be_stage1', 'stage_pt'], ['be_m40', 'be_surf'],
  // beach + pier
  ['bw_40', 'be_40'], ['be_40', 'be_p1'], ['be_p1', 'be_p2'], ['be_p2', 'be_p3'], ['be_p3', 'be_pier_in'],
  ['be_p2', 'be_jet'], ['be_jet', 'be_p3'],
  ['be_pier_in', 'pier_ramp'], ['pier_ramp', 'pier_start'], ['pier_start', 'pier_mid'], ['pier_mid', 'pier_end'],
  // mechanical ring
  ['ring_ne', 'ring_e1'], ['ring_e1', 'ring_se'],
  ['ring_se', 'ring_s_east'], ['ring_s_east', 'ring_s_mid'], ['ring_s_mid', 'ring_s_pend'], ['ring_s_pend', 'ring_s_drop'],
  ['ring_s_drop', 'ring_sw'], ['ring_sw', 'ring_w1'], ['ring_w1', 'ring_nw'], ['ring_nw', 'ring_n_bumper'], ['ring_n_bumper', 'ring_ne'],
  // west gates into mechanical zone (through the fence openings at z ~ -18 and z ~ -45)
  ['g_cross_w', 'ring_ne'], ['g_west_gate', 'ring_ne'],
  // mechanical spokes
  ['ring_e1', 'ferris_e'], ['ferris_e', 'ferris_se'], ['ferris_se', 'ferris_queue'], ['ferris_queue', 'ferris_pt'], ['ferris_queue', 'ring_s_mid'],
  ['ring_n_bumper', 'coaster_pt'], ['ring_n_bumper', 'bumper_pt'],
  ['ring_s_drop', 'drop_pt'], ['ring_s_pend', 'pend_pt'], ['ring_s_east', 'carousel_pt'],
];

export const NAV_NODES = RAW_NODES.map(([id, x, z]) => Object.freeze({ id, x, z }));
const NODE_BY_ID = new Map(NAV_NODES.map((n) => [n.id, n]));
export const NAV_EDGES = RAW_EDGES.map(([a, b]) => Object.freeze({ a, b }));
const ADJ = new Map(NAV_NODES.map((n) => [n.id, []]));
for (const { a, b } of NAV_EDGES) {
  const na = NODE_BY_ID.get(a), nb = NODE_BY_ID.get(b);
  if (!na || !nb) throw new Error(`mapnav: bad edge ${a}-${b}`);
  ADJ.get(a).push({ id: b, d: Math.hypot(na.x - nb.x, na.z - nb.z) });
  ADJ.get(b).push({ id: a, d: Math.hypot(na.x - nb.x, na.z - nb.z) });
}

export function nearestNode(x, z) {
  let best = NAV_NODES[0], bd = Infinity;
  for (const n of NAV_NODES) {
    const d = (n.x - x) ** 2 + (n.z - z) ** 2;
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}

// Dijkstra over the walkway graph; returns the ordered node objects from startId to goalId.
export function planRoute(startId, goalId) {
  if (startId === goalId) return NODE_BY_ID.has(startId) ? [NODE_BY_ID.get(startId)] : [];
  const dist = new Map(), prev = new Map(), done = new Set();
  for (const n of NAV_NODES) dist.set(n.id, Infinity);
  if (!NODE_BY_ID.has(startId) || !NODE_BY_ID.has(goalId)) return [];
  dist.set(startId, 0);
  while (true) {
    let u = null, ud = Infinity;
    for (const [id, d] of dist) if (!done.has(id) && d < ud) { ud = d; u = id; }
    if (u === null) break;
    if (u === goalId) break;
    done.add(u);
    for (const e of ADJ.get(u)) {
      if (done.has(e.id)) continue;
      const nd = ud + e.d;
      if (nd < dist.get(e.id)) { dist.set(e.id, nd); prev.set(e.id, u); }
    }
  }
  if (!prev.has(goalId) && startId !== goalId) return [];
  const ids = [];
  for (let cur = goalId; cur !== undefined; cur = prev.get(cur)) { ids.push(cur); if (cur === startId) break; }
  if (ids[ids.length - 1] !== startId) return [];
  return ids.reverse().map((id) => NODE_BY_ID.get(id));
}

// Build a visual route from (px,pz) to a destination endpoint: [start/intermediate nodes..., endpoint].
export function buildRoute(px, pz, tx, tz) {
  const s = nearestNode(px, pz), e = nearestNode(tx, tz);
  const direct = Math.hypot(tx - px, tz - pz);
  if (s.id === e.id) {
    if (direct <= 16 || Math.hypot(px - s.x, pz - s.z) <= 3) return { waypoints: [[tx, tz]], nodes: [] };
    return { waypoints: [[s.x, s.z], [tx, tz]], nodes: [s] };
  }
  const nodes = planRoute(s.id, e.id);
  if (!nodes.length) return { waypoints: [[tx, tz]], nodes: [] };
  return { waypoints: nodes.map((n) => [n.x, n.z]).concat([[tx, tz]]), nodes };
}

export function routeLength(points) {
  let d = 0;
  for (let i = 1; i < points.length; i += 1) d += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  return d;
}

// Non-interactable facilities use hand-placed accessible endpoints (outside their collider / on their entrance side).
const NAV_OVERRIDES = {
  gate: { x: 0, z: 104.5, arrive: 5.5 },
  ticket: { x: 17, z: 102.6, arrive: 4.2 },
  fountain: { x: 2, z: -34.5, arrive: 4.5 },
  pier: { x: 130, z: 20, arrive: 5.5 },
  surf: { x: 54.2, z: -32, arrive: 4.8 },
  stage: { x: 73, z: -56.5, arrive: 5.0 },
  lighthouse: { x: 92, z: -86.8, arrive: 5.0 },
  pendulum: { x: -78, z: 58.2, arrive: 5.0 },
  bumper: { x: -102, z: 9.6, arrive: 5.0 },
  drinks: { x: 56.8, z: 16, arrive: 4.5 },
  rest: { x: 63.8, z: 5.0, arrive: 4.0 },
  'rental-south': { x: -31.8, z: 121.4, arrive: 3.2 },   // forecourt in front of the south rental bay
  'rental-north': { x: 3.4, z: -100.6, arrive: 3.0 },    // north lookout path beside the north rental bay
};

// Resolve a facility to its navigation endpoint + arrival radius.
// Rides / stalls with a matching interactable target use the interactable anchor (where you actually board / buy);
// landmarks and non-interactive rides use NAV_OVERRIDES or their own coordinates.
export function navEndpoint(facility, interactables = []) {
  const inter = interactables.find((it) => it.id === facility.id) || interactables.find((it) => it.name === facility.name);
  if (inter) return { x: inter.x, z: inter.z, arrive: Math.max(4.2, inter.r + 1.4), interactive: true, endpoint: inter.id };
  const ov = NAV_OVERRIDES[facility.id];
  if (ov) return { x: ov.x, z: ov.z, arrive: ov.arrive, interactive: false, endpoint: facility.id };
  const arrive = Math.min(6.5, Math.max(4, facility.r * 0.75));
  return { x: facility.x, z: facility.z, arrive, interactive: false, endpoint: facility.id };
}

// Navigable targets for map markers + destination list (the wide "zone" landmark dot at (-82,20) is omitted to avoid overlap).
export function buildNavTargets(facilities, interactables = []) {
  const order = { ride: 0, landmark: 1, shop: 2, service: 3 };
  return facilities
    .filter((f) => f.icon !== 'zone' && f.kind !== 'zone')
    .map((f) => {
      const ep = navEndpoint(f, interactables);
      return {
        id: f.id, name: f.name, kind: f.kind, icon: f.icon,
        x: f.x, z: f.z, ex: ep.x, ez: ep.z, arriveR: ep.arrive, interactive: ep.interactive,
      };
    })
    .sort((a, b) => (order[a.kind] ?? 9) - (order[b.kind] ?? 9) || a.name.localeCompare(b.name, 'zh-Hans-CN'));
}

export function isNavGraphConnected() {
  const root = NAV_NODES[0].id, seen = new Set([root]), q = [root];
  while (q.length) {
    const u = q.shift();
    for (const e of ADJ.get(u)) if (!seen.has(e.id)) { seen.add(e.id); q.push(e.id); }
  }
  return seen.size === NAV_NODES.length;
}
