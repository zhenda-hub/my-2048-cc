# Sea Breeze Bay 3D

**中文:** [README.md](README.md)

A third-person 3D seaside amusement park you can wander freely. No tickets, no coins, no daily quests: walk in, ride all seven attractions, take a jet ski, sailboat, speedboat or dinghy out to four islands, stretch out on a beach lounger, and wait for nightfall for a full light show. It plays with keyboard and mouse on desktop, and with touch controls on phones and tablets in landscape. Three.js is vendored locally, so it even works offline.

Play online: <https://zhenda-hub.github.io/my-2048-cc/#/game/seabreeze>

> This file is the **player-facing guide to what the park is and how to play it**. Engineering notes, coordinates, test measurements and the bugs we hit live in [docs/seabreeze.md](../../../docs/seabreeze.md) (Chinese).

---

## 1. What kind of park this is

- **A peninsula with sea on three sides**: land to the west, water to the east, north and south. The land is about 260 m × 230 m; the navigable sea is about 376 m × 404 m, with four landable islands offshore.
- **Everything is free**: there is no coin, ticket or payment system. Rides, balloons, snacks, coffee and fresh juice are all one interaction away. Food and drink give **no buffs** at all (no speed boost, no higher jump) — coffee and juice are simply placed on the little table at the beach lounge, next to two loungers, so you can enjoy the sea breeze.
- **Single-player free roam**: a third-person camera follows you around. There are no levels and no fail states; the only checklist is the eight-item Park Checklist board outside the gate, which ticks itself off as you go.
- **Three times of day**: the default is Golden Hour (dusk); press once for Night (street lamps, string lights, the Ferris wheel and lighthouse all light up; about 2 seconds later the night light show starts automatically), press again for Noon (bright sun, all park lights off).
- **A living park**: rides that keep running whether you ride them or not, strolling visitors, a pet dog that follows you, a fountain, waves and gulls, sailboats and cruising motorboats offshore, plus a **parade about every 90 seconds**.

---

## 2. What's in the park

### 2.1 The seven rides (all boardable)

| Ride | English name | Where | What to look for |
|---|---|---|---|
| **海风之眼 · 摩天轮** | Breeze Eye Ferris Wheel | Mechanical Ride Area | 57 m tall, 24 gondolas turning slowly; the top gives you the whole park and the sea |
| **怒海狂涛 · 过山车** | Raging Tide Coaster | West side of the Mechanical Ride Area | Steel coaster with a 26 m lift hill, drops, airtime hills and a 1.75-turn spiral dive |
| **海天极速 · 跳楼机** | Sky Drop Tower | Mechanical Ride Area | A 40 m steel truss tower: a slow lift to 33 m, a pause, then a 1.65 s free fall. The landing is a single damped dip (no bouncing), then a slow descent back to the station — about 11.5 s in total |
| **怒海摆锤** | Pendulum | Mechanical Ride Area | A 31 m A-frame with a 22 m arm and a 12-seat gondola. Idle swing is ±62°; when you ride it ramps up to ±79° and ends automatically after about 60 s |
| **海风旋转木马** | Carousel | Mechanical Ride Area | 18 m across, 12 painted horses rising and falling under a coral-striped canopy |
| **碰碰车** | Bumper Cars | Mechanical Ride Area | A 25 m × 16 m hall with 4 cars (yours + 3 NPC cars on patrol). Once seated **you drive**: `W/S` forward and reverse, `A/D` to steer (or push the joystick on touch). Walls, posts and other cars bounce you back along the normal — glancing hits deflect instead of spinning you around — and the bumper count goes up. Auto-ends after about 25 s; press interact to leave whenever you like |
| **海风号 · 摆渡船** | Sea Breeze Ferry | Sea Breeze Pier | Board at the pier for an **island grand tour**: out along the south side of the pier, around Coconut Isle's south-east water, north up the east sea past Gull Rock and the lighthouse cape, into the north sea for a full circuit of Tide Song Isle, then back along the north shore and down the east coast (past the beach stage) to the pier — about 1210 m / 2 min 51 s at 7.8 m/s; press `E` / Interact at any time to step off and return to the pier |

Boarding is the same everywhere: walk to the interaction point in front of the ride, wait for the prompt, then press `E` (on touch, tap "Interact" or the prompt pill at the top of the screen). Press `E` again to get off. The Ferris wheel, ferry, carousel, pendulum and bumper cars let you leave at any time; the coaster and drop tower need to finish their run first. Every ride has **idle animation** — they keep turning, swinging and driving even when nobody is on board.

### 2.2 Jet skis (three) + a sailboat, a speedboat and a dinghy (all free-roam)

One jet ski is moored at Golden Bay Beach, one at the North Beach and one at the South Beach, each with its own livery — and **each jet ski has one more boat moored right beside it** (about 13 m along the same beach, with its own painted ring, sign board and pennant pole):

| Boat | Type | Livery | Mooring | Right outside |
|---|---|---|---|---|
| **Sea Breeze Jet Ski · Coral** | Jet ski · up to 14 m/s | Coral red | East shore · Golden Bay waterline | East Sea: Coconut Isle and Gull Rock |
| **Sea Breeze Sailboat · White Sail** | Sailboat · up to 7 m/s (slowest, steadiest) | White hull, navy bottom, coral jib | East shore · beside Coral (Golden Bay) | East Sea: Coconut Isle and Gull Rock |
| **Sea Breeze Jet Ski · Teal** | Jet ski · up to 14 m/s | Teal | North Beach | North Sea: Tide Song Isle |
| **Sea Breeze Speedboat · Flying Fish** | Speedboat · up to 19 m/s (fastest, quickest off the mark) | Navy hull, mustard deck | North shore · beside Teal | North Sea: Tide Song Isle |
| **Sea Breeze Jet Ski · Gold** | Jet ski · up to 14 m/s | Mustard yellow | South Beach | South Sea: Coral Cay |
| **Sea Breeze Dinghy · Seashell** | Dinghy · up to 9 m/s (light wooden runabout) | White hull, mint gunwale, coral bottom | South shore · beside Gold | South Sea: Coral Cay |

- **Driving**: all six boats handle the same way — `W` throttle, `S` brake / reverse, `A/D` steering; let go and you coast down. Drag the mouse to look around; on touch, use the left joystick. Feel differs by boat: the sailboat is slow to answer the helm and barely leans, the speedboat accelerates hard and slides a little into turns, the dinghy sits in between.
- **On the water**: the hull rides the waves and banks into turns. Behind you are V-shaped foam arms and churned water at the stern (biggest on the speedboat, faintest on the sailboat), plus spray when the speedboat / dinghy accelerate. Each boat has its own sound on the sfx bus: the jet ski two-stroke, a louder brighter speedboat, a soft little outboard putter for the dinghy, and hull hum + wind in the sails (no engine) for the sailboat.
- **Night bow lamps (lit only while you are aboard)**: the speedboat has the bright headlight (about 15 m cone); the sailboat and dinghy carry small bow lamps (short and dim); the jet skis keep their original lamp. All lamps are dark when nobody is on board.
- **Collisions and limits**: hitting the pier, floating dock, ferry, buoys, decorative sailboats, fishing skiffs, cruising motorboats, an island shore — or **another moored jet ski / sailboat / speedboat / dinghy** (the toast names it) — bounces you off and tells you what you hit. Within 14 m of the navigable boundary or a shallow shore, a warning appears at the top of the screen with the remaining distance; the dashed outline on the map is the sea boundary, and it highlights while you are warned.
- **Landing on islands**: press `E` anywhere off a beach or an island shore and you step onto the nearest dry sand while the boat waits in the shallows. Press `E` again on the spot to get back on. All four islands can be visited this way.
- Prompts: 骑上摩托艇 (jet ski), 乘坐帆船 (sailboat), 乘坐快艇 (speedboat), 乘坐小艇 (dinghy). All six boats are listed in the map destination list under Rides.
- Pressing `R` to return to the entrance plaza also sends all six boats back to their moorings.

### 2.3 The four themed islands

They sit offshore and are reached by jet ski / sailboat / speedboat / dinghy (landing puts you on the island shore). Each has stone or plank paths, palms, flower beds, lamps that light up at night, a bilingual name board, a lifebuoy, flags, rocks — and real places to sit or lie down.

| Island | Where | Theme | Rest spots |
|---|---|---|---|
| **Coconut Isle** (椰风岛) | East Sea, south | **Palm pavilion**: an octagonal pavilion with a teal tile roof (you can walk up onto its stone base), two facing benches inside, a sea-view bench on the west slope, a plank ramp and stone path, 7 palms | 3 benches |
| **Gull Rock** (海鸥岛) | East Sea, north | **Bird lookout**: a raised wooden deck with a slatted canopy, white railings on the east, north and south sides (entrance from the west), two benches facing the sea, a brass telescope by the railing | 2 benches |
| **Tide Song Isle** (听潮岛) | North Sea | **Tide pavilion**: an octagonal pavilion with a red tile roof and a beacon lamp that lights up at night, two benches inside, a bench on the north slope facing the North Sea | 3 benches |
| **Coral Cay** (珊瑚岛) | South Sea | **Flower arbour**: white posts with timber slats and flowering vines, two loungers facing the South Sea with a small round table between them | 2 loungers |

### 2.4 Stalls, the drinks station and the beach lounge

- **16 stalls** across the park: 8 along Market Main Street (cotton candy, popcorn, fresh juice, bubble tea, grilled corn, coconut water, sun hats, takoyaki), and the rest scattered by the entrance forecourt, the beach, the promenade, the garden, the ride area, the pier and the lighthouse trail (Balloon Shop, Gelato, the Grilled Squid stall, ring toss, souvenirs, face painting, seaside photo studio, Sea Breeze hot dogs). **Only the Balloon Shop and the Grilled Squid stall can be interacted with**: the first hands you a bunch of 3 balloons that float beside you, the second serves grilled squid. The other 14 are decorative fronts.
- **Sea Breeze Drinks**: a standalone kiosk midway along Golden Bay Beach, facing the boardwalk, with two separate interaction points — "Buy a coffee" and "Get a fresh juice".
- **Beach lounge**: on the dry sand about 13 m southeast of the drinks kiosk, two sea-facing loungers with a small round wooden table between them. Every coffee or juice you buy is **placed on the table** (4 cup slots; a 5th purchase replaces the oldest cup), ready to enjoy from the loungers.
- Every stall and the drinks station can be found on the minimap / sidebar and navigated to.

### 2.5 Benches and loungers: sit a while, lie a while

- **80 rest spots** in total: 25 benches (including 8 on the four islands) and 55 loungers (even the decorative loungers under the beach umbrellas can all be used, including 2 at the beach lounge and 2 on Coral Cay).
- Walk up and the prompt says "Sit down to rest" / "Lie down to rest"; press `E` (or "Interact" on touch) to sit or lie down. Press `E` again, press jump, or push the joystick / a movement key to get up. Sitting and lying are dedicated character poses (lying down puts the whole body flat with the upper body slightly raised against the backrest). The camera can still orbit while you rest, and can tilt up to look at the sky.
- Boarding a ride, starting the cruise, returning to the entrance or teleporting all end the rest automatically.

### 2.6 The pet dog

A small dog follows you everywhere (cream coat, brown saddle patch, teal collar with a gold tag):

- **Following**: it trots when you walk, sprints when you run (up to about 8.4 m/s), and sits and wags its tail when you stop. On rides, during the cruise and on a jet ski it waits where it is; if it falls too far behind or gets stuck, it reappears at your side.
- **Petting**: the "Pet the dog" prompt only appears when you **walk up to the dog (within 1.9 m), face it and stop** — it never shows while you are walking or running with the dog trailing behind you (when you face it from close by, the dog stops and waits instead of circling behind you). Press interact: your character smoothly turns to face the dog (about 0.2 s), then crouches and pets its head for about one second. The dog sits, squints, wags faster and does happy little hops. You can pet it again after a second.
- Dog interactions are disabled while riding a ride, cruising or on a jet ski. The dog never blocks you and never pushes you.

### 2.7 Three times of day, the night light show and the stars

- **Three times of day**: `N` or the "☼ Time" button at the top right cycles **Dusk → Night → Noon**. Dusk is the default golden hour. At night the street lamps, plaza lights, Ferris wheel, lighthouse point light and all the park bulbs come on, the lighthouse sweeps a rotating beam with a patch of light on the sea, and about 3,070 stars appear in the sky (1,150 main stars + 1,500 Milky Way band points + 420 soft Milky Way glow points, with twinkling, horizon extinction and cloud occlusion). At noon the sun is high and all the park lights go out.
- **Night light show**: about 2 seconds after you switch to Night it starts automatically (once per entry into Night). It loops every 72 s at 120 BPM, with a final 10 seconds of strobe:
  - the Sea Breeze Fountain's central jet, spill curtains, water arcs and glow shift color with the beat;
  - 72 rim bulbs around the Ferris wheel chase a rainbow around the rim;
  - the main-street and park string lights chase along the street while the nine night point lights breathe gently;
  - four spot beams, two SpotLights and a 14-point light strip sweep across the Seaside Stage;
  - the lighthouse beam speeds up and changes color;
  - the music bus plays a 120 BPM festival track (triangle melody, bass, pad, soft kick and off-beat hi-hat).
- **On, off, replay**: `V` or the "✦ Light Show" button. Press it in daytime and it switches to Night first, then starts immediately. Press it during the show and it stops (and stays off for that night); press again to replay. Switching back to Dusk or Noon fades it out smoothly and restores everything. The show never interrupts play — riding, jet skiing, navigation, the map and clean-screen mode all keep working.

### 2.8 The parade

- **11 members**: a leader (top hat and spinning baton), 2 flag bearers, a balloon vendor (3 bobbing balloons), a drummer, a clown (pointed hat and 3 juggling balls), 4 dancers, and a float at the end (coral body, striped canopy, golden star emblem, lights and 2 riders).
- **Route**: a closed 357 m loop — turn at the entrance plaza → down the west lane of Main Street → around the central garden fountain ring → back up the east lane → turn at the plaza.
- **Rhythm**: about 80 seconds per lap (about 4.46 m/s), then a 10-second rest before the next lap, so **about every 90 seconds**. The first lap starts automatically about 8 seconds after the page loads. The "♪ Parade" button or `P` starts or stops it immediately, with a fanfare and a toast when it sets off.
- The parade **has no collision**: you can walk straight through the procession, and it won't be blocked by you either.

### 2.9 Auto cruise

`C` or the "◎ Cruise" button: the camera flies a high-altitude loop around the whole park (a 66-second loop) while your character waits; press `C` or `E` to return to your character. A good way to see the park first without walking.

### 2.10 Minimap, enlarged guide map and walking navigation

- **Two map sizes**: the corner minimap and the centred big map with a park guide sidebar on the right. A single zoom toggle shows `+` beside the minimap and `−` inside the enlarged map; the mouse wheel on desktop, `F`, or a two-finger pinch on touch also switch.
- **The sidebar when enlarged**: a facility card (Chinese name, English name, description, live distance, end navigation) and a destination list grouped into Rides / Landmarks / Services / Stalls (including the drinks kiosk, the beach lounge and the 3 jet skis). The map canvas itself draws only the base map, roads, landmark dots and the player arrow — no text and no visitor dots — so it stays clean.
- **Starting navigation**: click a facility marker on the map, use the "Destinations" button / `L` on desktop, or pick an item in the sidebar list when enlarged. Routes are found with Dijkstra over the park's footpath graph; the map draws a gold polyline and pulses the destination, and the navigation bar shows an arrow (relative to the current camera heading) with the live distance. Walking into range ends it automatically. Pick the same item again, or press `×`, to cancel.
- **Keyboard** (with the big map or list open): `F` toggles the big map and puts focus on the sidebar list; `L` toggles the destination popup; `↑ ↓ Home End` move the highlighted row; `Enter` starts or cancels navigation; `Esc` closes the popup → list focus → big map in that order (it never exits the game). While the map is open, character movement, jumping and interaction are paused; `N / C / M / H` still work.
- On touch, the 1× minimap has no "Destinations" button: **tap a marker directly**, or zoom in with `+` / pinch and use the sidebar list.
- On a jet ski / sailboat / speedboat / dinghy the map draws a dashed sea boundary, highlighted while you are warned; the Rides group of the destination list includes the 3 jet skis plus the sailboat, speedboat and dinghy.

### 2.11 The park map and checklist boards outside the gate

At the spawn point (the entrance forecourt), one board stands on each side of the arch, both facing visitors walking in:

- **West · Park Map**: a plan of the peninsula, the three-sided sea and the four islands.
- **East · Park Checklist**: double-sided, with eight lines — Ride all 7 rides / Get a bunch of balloons / Try the grilled squid / Coffee & fresh juice at the beach bar / Lounge on the beach and watch the sea / Ride a jet ski out to sea / Land on one of the four islands / See the park lights at night. **Finish an item and its line ticks itself off**, the Chinese gets struck through and the English lights up ("Ride all 7 rides" needs all seven rides).
- The boards are plain 3D signs in the world: there is no close-up or auto-zoom camera of any kind. Camera collision is height-aware, so standing next to a board or a low flower bed doesn't cause a mysterious zoom-in.

### 2.12 Facility info and area labels

- The first time you walk into a facility's range, a **passive name capsule** ("ⓘ facility name") appears at the top of the screen for a few seconds, then hides. It is not clickable.
- For the full description, **click or tap the facility in the scene**: an info card opens (top-centre on desktop, a bottom drawer on touch) with the category, Chinese name, English name and a short description. It stays pinned until you press `×`. It closes automatically when you board a ride or start the cruise.
- The area capsule at the top left changes with your location across 22 named areas (Entrance Plaza · Forecourt, Market Main Street, each ride area, Sea Breeze Pier, Golden Bay Beach, Lighthouse Point, the four islands, Outer Sea, North / South Beach, Seaside Boardwalk, Promenade, Central Garden, and so on).

### 2.13 Clean-screen photo mode and fullscreen

- **Clean screen**: `U` or the "▣ Clean" button hides every interface element (brand, area / time capsules, buttons, prompts, toasts, minimap, joystick, key panel, back link, vignette) and leaves only the 3D scene for screenshots. You can still drag to turn the view and use the wheel to zoom the camera, but character actions and facility picking are paused; clicking the scene won't bring the HUD back. There are exactly two ways to restore it: the "Show UI" toggle that stays in the top-right corner, or `U` again.
- **Fullscreen**: the "⛶ Fullscreen" button at the top right enters and exits it (it becomes "⤢ Exit" while fullscreen; `Esc` or the phone's back gesture also exits). Closing the opening help with "Start playing" requests fullscreen once automatically (desktop and touch alike); on touch it also tries to lock landscape. iPhone Safari has no web fullscreen API — tapping fullscreen there shows a hint to use Share → Add to Home Screen instead, and doesn't pretend to enter fullscreen.

---

## 3. Controls

### Desktop (keyboard and mouse)

| Input | Action |
|---|---|
| `W A S D` / arrow keys | Move relative to the camera (walking: 3 m/s) |
| `Shift` | Hold to run (about 6.6 m/s) |
| `Space` | Jump (disabled on rides) |
| Hold left mouse button and drag | Turn the camera (**no pointer lock** — just drag): drag up to look at the sky, drag down to look down; drag to look around while on a ride or jet ski |
| Mouse wheel | Zoom the camera in / out (2.4–14 m, on foot) |
| Click a facility in the scene | Open its info card (pinned until you press `×`) |
| `E` | Interact: board / leave rides, take balloons, eat snacks, buy coffee / juice, mount / leave a jet ski, sailboat, speedboat or dinghy, sit / lie / stand up, pet the dog, exit the cruise |
| `R` | Return to the entrance plaza (also returns the jet skis / sailboat / speedboat / dinghy to their moorings and ends any ride, rest or cruise) |
| `N` / `C` / `M` / `H` | Time of day / auto cruise / mute / help |
| `V` / `P` | Night light show on / off / replay; parade start / stop |
| `F` / `L` / `↑ ↓ Home End` / `Enter` / `Esc` | Map: enlarge / destination list / select in list / go / close one level |
| `U` | Clean screen / restore the UI |
| In a bumper car: `W S A D` (or arrows) | Forward / reverse / steer |
| On a jet ski / sailboat / speedboat / dinghy: `W S A D` | Throttle / brake-reverse / steer |

### Phone and tablet (landscape, `body.touch`)

- **Left joystick**: push a little to walk slowly, past halfway for full walking speed (3 m/s), all the way to run automatically (6.6 m/s); release to stop. On a jet ski / sailboat / speedboat / dinghy: push up = throttle (analogue), pull down = brake / reverse, left / right = steer.
- **Drag anywhere on the scene**: turn the camera; look around while on a ride. A short tap picks a facility to show its info card.
- **Tablets in landscape** (touch with viewport ≥ 900×600): the joystick and the three action buttons are lifted by 4.8`--s`, about 12% of the viewport height off the bottom edge (≈96 px at 1024×768) so they are comfortable to reach while holding the tablet; phone landscape positions are unchanged.
- **Action buttons at the bottom right**: "Jump" (left, bottom-aligned) and "Interact" (right, raised 1.3`--s` above Jump for easy tapping; pulses gold when something is interactable) — two same-size round buttons in an arc. There is no separate Run button: push the joystick all the way to run (6.6 m/s).
- **Reminders at the top**: prompts, toasts, warnings and the facility name capsule stack in a centred column at the top, automatically avoiding the top bar and the minimap. **Prompts stay for about 3 seconds and then fade out** so they never block the view; while visible you can also tap the prompt itself.
- **Top-right buttons**: a tidy 6-column grid — top row Time / Cruise / Sound / Help / Fullscreen / Clean (Show UI), with ✦ Light Show and ♪ Parade on the second row flush right under the last two columns. The fps readout is no longer shown (debug `__park.stats.fps` stays); keyboard hints are hidden on touch. The enlarged map has no separate close button: use the zoom toggle, `F` or `Esc`.
- An external keyboard works too (`WASD`, `Shift`, `Space`, `E`, `F`, `L`, `U`, `V`, `P`, and so on).
- In portrait a hint asks you to rotate the device; you can tap "Continue in portrait" to play anyway (landscape is recommended).
- Touch has no camera-distance zoom (the minimap has its two-level pinch toggle instead).

### Opening guide and help

After the loading overlay ("Building a 260 m × 232 m seaside park…") fades out, the "How to play" guide opens automatically (touch controls on touch devices, the key table on desktop, plus a recommended route). Close it with "Start playing", `H` or `Esc`; reopen it any time with `H` or the "? Help" button. The help dialog is modal: movement, jump, interaction and map keys don't respond while it is open. A welcome toast at the start reminds you that every ride is free — no ticket needed.

---

## 4. Design and technical notes

| Topic | How it's done |
|---|---|
| **Files** | `index.html` (HUD structure) + `css/style.css` + `js/*.js` (`main`: renderer, input, state machine, camera; `park`: static park geometry; `rides`: rides; `jetski`: all rideable watercraft (jet skis, sailboat, speedboat, dinghy share one driving system); `sea`: sea dressing; `islands`: the four islands; `dog`: pet dog; `character`: the player; `show`: light show; `parade`: parade; `fountain`: fountain; `environment`: sky, sea, terrain; `npc`: visitors; `world`: colliders and terrain height; `mapnav`: pure-function pathfinding; `textures`: materials and signs; `audio`: procedural audio) + `js/vendor/` (Three.js r183 local module build) |
| **Standalone page** | Opened as a full page, never in an iframe; ships its own `#backlib` link back to the game library. `public/` is static, so after edits just refresh — no HMR |
| **Single-scale responsive layout** | `:root { --s: clamp(11.3px, 1.9vmin, 16px); --fs: calc(var(--s) * 1.5) }`. Every HUD font size, spacing, radius, minimap, joystick and button is `calc(var(--s) * n)`; media queries only switch layout. Touch targets are at least 44 px; uses `viewport-fit=cover` and `env(safe-area-inset-*)` |
| **Browser-translation friendly** | Changing text is always split into a label written once plus a value node, or a pool of static nodes that only toggles an `.on` class — `textContent` is never rewritten every frame. Hidden text nodes avoid `display:none` so translators still see them; long text has no `nowrap` + ellipsis, so mixed Chinese / English never gets clipped |
| **Procedural low-poly art** | Every model, texture and sign is generated in code (no external models, images or audio files). Static geometry is merged into per-material buckets with `GeoBuilder`, and dynamic elements use `InstancedMesh` / `Points` (240 wake quads in one draw call, the foam ring in one, 7 instanced parade body parts) to keep draw calls down |
| **3D sign typography** | Every plaque, stall sign, island name board and map board goes through `drawSignText`: it measures the text, shrinks it to fit, lays out Chinese and English on two lines and keeps it inside a safe box. `__park.signAudit` audits them one by one (about 103 signs) |
| **Audio** | Everything is synthesised with WebAudio. Bus layout: `master → music / sfx / amb`; music connects only to `music`, effects only to `sfx`, ambience only to `amb`, never crossing and never straight to `destination`. `M` mutes |
| **Performance** | Adaptive pixel ratio: touch starts at `min(dpr, 2.25)` with a ceiling of `min(dpr, 3)`, desktop ceiling 2, floor 1.5. fps is sampled once a second: two samples below 42 drop a step, two above 55 raise one, and 42–55 is a dead zone against flapping. Override with `?dpr=2.5` or `__park.setPixelRatio()`. No geometry, material or particle objects are created per frame |
| **State machine** | `game.mode`: `walk` / `riding` (a ride or a jet ski) / `cruise`. Resting is separate state under walking: `resting: null | 'sit' | 'lie'`. Every ride implements `board() / canExit() / exit() / update(dt, t, inp) / camera(pos, look)`; the main loop skips the active ride so it isn't stepped twice. Prompts come from a static template pool keyed by `promptKey` |
| **Third-person camera** | Orbit camera with exponential smoothing; drag pitch spans −0.85 to 1.25 rad (you can look up at the sky). Collision pulls the camera in along the view ray and is **height-aware**: low flower beds, fences and bins don't block it when it is flying above them, so there's no mysterious zoom-in. Jet skis use a chase camera; the drop tower and pendulum cameras follow the seat |
| **Pathfinding** | `mapnav.js` is a pure-function module (no DOM or Three dependency; importable straight in Node): map projection, Dijkstra over the park's footpath graph, and the destination table. The navigation arrow uses the real camera view direction |
| **Debug API** | `window.__park`: `state` (mode, position, area, time of day, prompt, info card, resting state…), `stats` (fps, draw calls, pixel ratio…), `rides` / `jetski` / `jetskis` / `boats` / `sailboat` / `speedboat` / `dinghy`, `dog`, `show` / `parade`, `map` / `nav`, `guideBoard`, `signAudit`, `teleport()` / `setTime()` / `setCam()` / `hideHud` / `fullscreen` and more, used by the automated checks |

For deeper engineering notes, the numbers behind each change and the pitfalls we hit, see [docs/seabreeze.md](../../../docs/seabreeze.md) (Chinese).

---

## 5. Running it locally

Needs Node.js 20+. From the repository root:

```bash
npm install
npm run build
node node_modules/vite/bin/vite.js preview --port 5900 --strictPort --host 127.0.0.1
```

Then open one of:

- From the game library: `http://127.0.0.1:5900/my-2048-cc/#/game/seabreeze`
- The game page directly: `http://127.0.0.1:5900/my-2048-cc/games/seabreeze/index.html`

You can also run `npm run dev` for the dev server; the path prefix is still `/my-2048-cc/`. Add `?dpr=2.5` to the URL to pin the render pixel ratio (useful for checking quality / performance).

Because `public/games/*` is static, after editing `index.html`, the CSS or the JS just refresh the page. After any change, at least run:

```bash
npm run check:games   # syntax of scripts under public/games (vue-tsc can't see them)
npm run build
```

---

## 6. Known trade-offs

- Touch has no camera-distance zoom (the camera uses its default distance; the minimap has a two-level pinch toggle).
- Very high DPR screens (e.g. 3.5) are not driven at native resolution: touch is capped at 3.0 and desktop at 2.0, favouring frame rate.
- The game itself has no light / dark theme toggle (following the project convention); the HUD keeps its fixed seaside-poster palette.
- In portrait or very narrow landscape (e.g. 568×320) the top-right buttons and the area capsule get crowded; landscape is recommended on phones.
- iPhone Safari has no web fullscreen API; the game only suggests Share → Add to Home Screen as an alternative.
- In clean-screen mode on touch, all character actions are paused — you can only turn and zoom the camera — and you restore the UI with the "Show UI" toggle in the top-right corner or an external keyboard's `U`.
