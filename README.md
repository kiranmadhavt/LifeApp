# LifeApp PWA

Phase 1 is an installable, offline-first personal planner built with React, TypeScript, and Vite. It is designed to be wrapped with Capacitor later so the same core can gain native iOS features.

## Phase 1 features

- Today and Plan screens with local task creation, completion, and deletion.
- Tasks saved in browser storage on this device; no login, analytics, or runtime server.
- Installable PWA with a cached app shell for offline use.
- Export timed tasks as calendar events. The .ics event includes a 10-minute alert.
- Search a place and hand off to Apple Maps.
- Responsive layout for iPhone and desktop.

## Install on iPhone

1. Open the published LifeApp URL in Safari while online.
2. Tap Share, then Add to Home Screen.
3. Launch LifeApp from its Home Screen icon. Open it once online so the offline app files are cached.
4. To test offline use, enable Airplane Mode and reopen the app.

The GitHub Actions workflow builds the site and publishes it to GitHub Pages. GitHub Pages must be enabled for the repository with Settings → Pages → Build and deployment → GitHub Actions. The expected project URL is https://kiranmadhavpt.github.io/LifeApp/.

## Platform boundaries

- iOS PWA notifications are not implemented in Phase 1. Timed task alerts can be exported to Apple Calendar; the later native app can add on-device notifications.
- HealthKit requires the later native iOS app.
- Places opens Apple Maps for search and directions; the PWA does not request location permission.
- Tasks are stored locally in this browser. They do not sync between devices and can be lost if browser site data is cleared.
- Do not store sensitive information in the public repository or browser tasks.

## Development

Use Node.js 22 or later.

    npm install
    npm run dev
    npm run build
    npm run preview