# Task Planner

A fast, private to-do list built with **vanilla HTML, CSS and JavaScript** — no framework, no build step, no dependencies. Everything is saved in your browser.

**Live demo:** https://plan-task-app.netlify.app/

![Task Planner in dark mode](docs/screenshot.png)

## Features

- Add, complete, **edit inline** (double-click, the pencil button, or `F2`) and delete tasks
- **Undo** after deleting a task or clearing completed ones
- Filters (All / Active / Done), live **Total / Active / Completed** counters and a progress bar
- **Auto-saved** to `localStorage` — corrupt or blocked storage can't break the app
- **Dark / light theme** that follows your system and remembers your choice
- Accessible: labelled controls, `aria-pressed` filters, live-region announcements, visible focus, skip link, `prefers-reduced-motion` support

## Run locally

Open `index.html` in a browser, or serve the folder:

```bash
npx serve .
```

## Architecture

State is a single array; every change goes through `commit()` (persist → re-render). List interactions use one delegated listener rather than per-item handlers. The stored task shape (`{ text, uniqueNo, isChecked }`) is unchanged from v1, so existing tasks carry over.

## What changed from v1

- Removed Bootstrap, jQuery, Popper and the Font Awesome kit (about four render-blocking third-party scripts) in favour of ~10 KB of first-party CSS and inline SVG icons
- Added the missing `lang` attribute, label/ARIA wiring and focus management
- Added inline editing, undo, progress, dark mode and safe storage parsing

## Tech

HTML5 · CSS3 (custom properties) · JavaScript (ES2020) · `localStorage`

## Author

[Neelima Akkiraju](https://github.com/neelimaakkiraju)
