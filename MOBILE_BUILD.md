# SlideFling mobile build

This project is a Vite web game wrapped with Capacitor. The web build is the source of truth. Native projects are only shells that load the built web assets.

Do **not** produce store binaries from this document unless you are on your own machine with the matching native tools. This repository is configured so you can open the native projects and load the game onto a device or simulator.

## Prerequisites

- Node.js 22+
- For iOS: a Mac with Xcode and CocoaPods
- For Android: Android Studio and an Android SDK

## 1. Build the web game and sync Capacitor

```bash
npm install
npm run build
npm run cap:sync
```

`npm run cap:sync` rebuilds `dist/` and copies it into the iOS and Android projects.

If the native folders are missing, add them once:

```bash
npx cap add ios
npx cap add android
npm run cap:sync
```

App identity:

- App name: `SlideFling`
- App ID: `com.slidefling.game`
- Web directory: `dist`

## 2. Load onto iOS with Xcode

```bash
npx cap open ios
```

In Xcode:

1. Select the `App` target and your signing team.
2. Choose a simulator or a connected iPhone.
3. Press Run. Xcode installs and launches SlideFling.

The game uses the synced `dist` files. After web changes, run `npm run cap:sync` and Run again.

## 3. Load onto Android with Android Studio

```bash
npx cap open android
```

In Android Studio:

1. Let Gradle sync finish.
2. Choose an emulator or a connected Android phone.
3. Press Run. Android Studio installs and launches SlideFling.

After web changes, run `npm run cap:sync` and Run again.

## Notes

- Capacitor loads the local production web build. No remote game server is required.
- Touch controls, safe-area insets, and `viewport-fit=cover` are already set for phones.
- Keep `capacitor.config.ts` `appName` and `appId` unchanged unless you are intentionally renaming the native app.
