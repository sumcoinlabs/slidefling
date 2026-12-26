# SlideFling

A 3D slingshot penguin evolution game. Drag the icy slingshot, glide down a snowy valley, collect fish rings, and evolve a bare penguin piece by piece.

## Play

```bash
npm install
npm run dev
```

- Desktop: mouse drag to launch, WASD or arrow keys to pitch and steer
- Phone: drag back to launch, drag in flight to pitch and steer

## Scripts

- `npm run dev` — local Vite server
- `npm run build` — typecheck and production web build
- `npm test` — unit tests for physics, upgrades, evolution, and save
- `npm run cap:sync` — build the web game and sync Capacitor native projects

See [MOBILE_BUILD.md](./MOBILE_BUILD.md) for iOS and Android loading steps.

## Courses

1. Penguin Bay — Wooden Gear
2. Glacier Ridge — Aviator Penguin
3. Aurora Peaks — Turbo Polar Penguin

Each course starts with a bare penguin. Penguin upgrades attach Belly Sled / Ice Skis, Left Flipper Glider Wing, Right Flipper Glider Wing, then Snow-Jet Pack.
