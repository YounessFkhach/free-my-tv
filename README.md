<div align="center">

<img src="docs/assets/icon-512.png" width="88" alt="Free My TV">

# Free My TV

**A fast, snappy, distraction-free home screen for Samsung Tizen TVs.**

Zero ads. Zero clutter. Instant D-pad focus, full-screen UHD wallpapers, built-in Task Manager, and a clean glass dock.

[Screenshots](#screenshots) · [Why it's fast](#why-its-fast) · [What's included](#whats-included) · [Build & Install](#build--install) · [Vetro Shard](#vetro-shard-task-manager--instant-home)

<br>

<img src="docs/screenshots/home.png" width="900" alt="Free My TV home screen with UHD wallpaper, minimal top-left clock, quick actions, and glass app dock">

</div>

## Why it's fast

Most TV launchers feel sluggish because they pack in carousels, recommendation rows, weather widgets, and heavy shadow/zoom animations that choke low-power TV chips. This fork strips all of that out:

- **Instant focus, zero lag.** Crisp white-border focus on every dock tile with no zoom animations, no blur-shadow repaints, and GPU-composited transitions.
- **Nothing unnecessary in the background.** No trending carousels, no TMDB/weather/crypto polling, no ad feeds. Just your apps, your inputs, and a clean clock.
- **Instant Home button (~43 ms).** Paired with the included [`fmtv-tasks`](vetro-shard/fmtv-tasks.vplugin) Vetro shard, pressing **Home** jumps straight back to Free My TV using `app_launcher -e` (`--direct-start`) — skipping Samsung's 4-dot loading animation completely.

## Screenshots

### Home Screen
Full-bleed 16:9 UHD photography (Bing Daily + Wallhaven landscape toplist on Tizen, cached locally up to 40 photos), a minimal floating clock in the top-left, four quick-action buttons in the top-right (Live TV, HDMI Inputs, Task Manager, Settings), and an accent-tinted dark glass dock along the bottom.

<img src="docs/screenshots/home.png" width="860" alt="Free My TV main home screen">

### Home Settings
Clean, minimal settings right on the TV — including independent background rotation intervals (**15s, 30s, 2m, 5m, 10m**) for both the main screen and screensaver mode.

<img src="docs/screenshots/settings.png" width="860" alt="Free My TV Home Settings">

### Task Manager
Inspect running apps and free memory at a glance, and close any background app with **OK** (or jump right into it with **→**).

<img src="docs/screenshots/tasks.png" width="860" alt="Free My TV Task Manager">

## What's included

- **Clean glass dock** — Accent-tinted dark glass tiles with instant white-border focus and an on-TV shelf editor to pick and reorder your apps.
- **Curated UHD wallpaper slideshow** — Automatically fetches 16:9 UHD photography from Bing Daily (Peapix) and Wallhaven's landscape toplist on Tizen, caches up to 40 photos locally for instant startup, and pauses when hidden to save CPU/RAM.
- **Matching photo screensaver** — Reuses the cached UHD wallpaper pool with the exact same minimal floating clock in the top-left and its own configurable rotation duration (`15s` / `30s` / `2m` / `5m` / `10m`).
- **Built-in Task Manager** — Lists running apps and free RAM, with one-click app termination via the loopback-only `fmtv-tasks` Vetro shard.
- **Quick top-right controls** — One press to Live TV (or a chosen HDMI input), Inputs drawer, Task Manager, or Home Settings.

## Build & Install

### Local browser preview

```bash
python3 tizen/build.py --preview
python3 -m http.server 8765 --bind 127.0.0.1 --directory out/tizen
```

Open `http://127.0.0.1:8765/` in your browser (use arrow keys + `Enter` / `Escape` to navigate, and `FreeMyTV.showSaver()` in DevTools console to preview screensaver mode).

### Build & install on Samsung Tizen TV

```bash
python3 tizen/build.py
apps2samsung-cli install FreeMyTV-tizen.wgt --tv <TV_IP> --partner --yes
```

## Vetro Shard (Task Manager & Instant Home)

On Samsung Tizen, web apps cannot call `tizen.application.kill()` directly (Platform privilege) and SMACK blocks loopback sockets between different packages. The included Vetro shard in [`vetro-shard/`](vetro-shard/) solves both cleanly:

- **[`vetro-shard/fmtv-tasks.vplugin`](vetro-shard/fmtv-tasks.vplugin)** (source in [`vetro-shard/index.js`](vetro-shard/index.js)):
  - Automatically loads a minimal bidirectional SMACK loopback rule (`User::Pkg::FreeMyTVio <-> User::Pkg::vetrotvapp`) on startup (survives TV reboots).
  - Runs a loopback-only endpoint (`127.0.0.1:8098/close`) that safely terminates user apps via `app_launcher` while protecting core system packages.
  - Intercepts `FreeMyTVio.FreeMyTV` launches with `app_launcher -e` (`--direct-start`) for an instant, loader-free Home button experience.

Install & enable the shard on a TV running [Vetro](https://github.com/andrearicci93/vetro):

```bash
curl -s -X POST http://<TV_IP>:8099/plugins/install \
  -H "Content-Type: application/json" \
  --data-binary @vetro-shard/fmtv-tasks.vplugin

curl -s -X POST http://<TV_IP>:8099/plugins/fmtv-tasks/enable
```

---

<sub>Forked from [simbasjungles/free-my-tv](https://github.com/simbasjungles/free-my-tv) and tailored for a fast, minimal Samsung Tizen experience.</sub>
