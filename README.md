# G1035 – Gondalo Heliostat

Gondola Heliostat is a four-level, browser-based alpine solar-tracking game built with HTML, CSS, SVG, and plain JavaScript. Aim mirrors mounted on mountain tramway sheaves to reflect sunlight onto moving cable collectors while managing crosswind gusts, rising station water, and a shifting zenith sun.

## Play Game

[CLICK HERE TO PLAY](https://monikagunasekaran1405-cpu.github.io/G1035-Gondalo-Heliostat/)

Or open `index.html` locally in any modern browser — no build step or third-party packages are required.

## Levels

| Level | Name | Duration | Lanes | Goal | Highlights |
| --- | --- | --- | --- | --- | --- |
| 1 | **Dawn Calibration** | 01:00 | 1 | 65% | Calm morning air, generous ±8° tolerance, `+1.0s` reticle |
| 2 | **Alpine Crosswind** | 01:30 | 2 | 65% each | Moderate gusts, rising meltwater up to 54%, `+1.4s` reticle |
| 3 | **Gale Tramway** | 02:00 | 2 | 70% each | Fast twin collectors, gale-force gusts, full 4%–100% flood cycle, `+1.8s` reticle |
| 4 | **Zenith Finale** | 02:00 | 2 | 75% each | High-speed lanes, storm surges, 8s flood cycle, and a **moving zenith sun arc** |

## Controls

| Action | Control |
| --- | --- |
| Select lane / mirror | **1** / **2**, or click a lane button, mirror, or sheave |
| Rotate selected mirror | Hold **Q / E** or **← / →** (hold **Shift** for faster slew) |
| Drag to aim | Drag directly on either mirror mount |
| Pause / Resume | **P** / **Escape**, or the header Pause button |
| Mute / Unmute audio | **M**, or the header Sound button |

### Lower Control Levers

- **Transfer Gate** *(floods at 44%)* — stabilizes Lane 1 sway by 28% while engaged.
- **Cable Brake** *(floods at 62%)* — slows both collector lanes by 20% while engaged.
- **Drain Pump** *(floods at 80%)* — drops station water by 10% on engagement and slows further rise.

## Project Architecture

- `index.html` — SVG alpine tramway scene, HUD, four-level progress bar, level-select overlay, pause menu, and mission results modal.
- `style.css` — Responsive styling, Level 4 zenith theme accents, wind-streak and dual-lock animations, and glass overlays.
- `js/levels.js` — Data definitions for all 4 levels, wind curves, water cycles, and sun-arc paths.
- `js/state.js` — Shared `window.HelioGame` namespace, DOM bindings, math helpers, and runtime state factory.
- `js/storage.js` — `localStorage` persistence for cleared levels, best scores, and accuracy.
- `js/audio.js` — Procedural Web Audio synthesizer for gear ticks, beam locks, levers, warnings, victory chimes, and wind ambience.
- `js/optics.js` — Sun position, reflection angle calculation, beam alignment evaluation, and SVG beam updates.
- `js/simulation.js` — Crosswind gust modeling, tramway lane motion, mirror drift, and lever multipliers.
- `js/water.js` — Station water cycle simulation, drain pump impulse, flood warnings, and lever availability.
- `js/render-scene.js` — SVG rendering for sun arc, wind streaks, cables, gondolas, collectors, prediction reticles, and mirrors.
- `js/hud.js` — Telemetry updates, clickable level progress dots, tutorial prompts, and level-select cards.
- `js/controls.js` — Pointer drag aiming, smooth continuous keyboard rotation, lever clicks, and hotkeys.
- `js/engine.js` — Level loader, pause/menu transitions, campaign summary, and `requestAnimationFrame` loop.

## Technologies Used

- HTML5 & inline SVG
- CSS3 animations & responsive layout
- Vanilla JavaScript & Web Audio API
