import * as THREE from "three";
import { gearLoadout } from "../core/evolution";
import type { ThemeId } from "../core/types";

export interface PenguinView {
  group: THREE.Group;
  setGear: (count: number) => void;
  setTheme: (theme: ThemeId) => void;
  update: (time: number, flying: boolean, speed: number) => void;
}

interface ThemePalette {
  sled: number;
  wing: number;
  jet: number;
  accent: number;
}

const PALETTES: Record<ThemeId, ThemePalette> = {
  wooden: { sled: 0xb5793a, wing: 0xd9b27a, jet: 0x8a5a2b, accent: 0xf0d2a0 },
  aviator: { sled: 0x6b4a32, wing: 0xc4a574, jet: 0x3d4a55, accent: 0xd8c39a },
  turbo: { sled: 0x8fd4ea, wing: 0xd7f4ff, jet: 0x3ec6e0, accent: 0xff8a3d },
};

function mat(color: number, extras: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.08, ...extras });
}

export function createPenguin(theme: ThemeId): PenguinView {
  const group = new THREE.Group();
  const bodyMat = mat(0x151c24, { roughness: 0.42 });
  const bellyMat = mat(0xf4fbff, { roughness: 0.5 });
  const beakMat = mat(0xff8a3d, { roughness: 0.4 });
  const eyeWhite = mat(0xffffff);
  const eyeBlack = mat(0x111111);
  const footMat = mat(0xff9a3d);

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.62, 22, 16), bodyMat);
  body.scale.set(0.92, 1.12, 0.86);
  body.position.y = 0.08;
  group.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 14), bellyMat);
  belly.scale.set(0.82, 1.05, 0.62);
  belly.position.set(0, 0.02, 0.28);
  group.add(belly);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 20, 16), bodyMat);
  head.position.set(0, 0.72, 0.08);
  group.add(head);

  const face = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), bellyMat);
  face.scale.set(0.9, 0.78, 0.55);
  face.position.set(0, 0.66, 0.28);
  group.add(face);

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.28, 10), beakMat);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.62, 0.5);
  group.add(beak);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), eyeWhite);
    eye.position.set(side * 0.14, 0.78, 0.32);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), eyeBlack);
    pupil.position.set(side * 0.14, 0.78, 0.38);
    group.add(eye, pupil);

    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), footMat);
    foot.scale.set(1.15, 0.38, 1.45);
    foot.position.set(side * 0.2, -0.58, 0.12);
    group.add(foot);
  }

  const leftFlipper = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), bodyMat);
  leftFlipper.scale.set(0.28, 0.85, 0.55);
  leftFlipper.position.set(-0.58, 0.08, 0.02);
  leftFlipper.rotation.z = 0.45;
  const rightFlipper = leftFlipper.clone();
  rightFlipper.position.x = 0.58;
  rightFlipper.rotation.z = -0.45;
  group.add(leftFlipper, rightFlipper);

  const sled = new THREE.Group();
  const leftSki = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 1.35), mat(PALETTES[theme].sled));
  const rightSki = leftSki.clone();
  leftSki.position.set(-0.2, -0.62, 0.08);
  rightSki.position.set(0.2, -0.62, 0.08);
  const bellyBoard = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.95), mat(PALETTES[theme].accent));
  bellyBoard.position.set(0, -0.56, 0.05);
  sled.add(leftSki, rightSki, bellyBoard);
  group.add(sled);

  const leftWing = new THREE.Group();
  const leftWingMesh = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.06, 0.48), mat(PALETTES[theme].wing));
  leftWingMesh.position.set(-0.95, 0.18, 0.02);
  leftWingMesh.rotation.z = 0.18;
  leftWing.add(leftWingMesh);
  group.add(leftWing);

  const rightWing = new THREE.Group();
  const rightWingMesh = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.06, 0.48), mat(PALETTES[theme].wing));
  rightWingMesh.position.set(0.95, 0.18, 0.02);
  rightWingMesh.rotation.z = -0.18;
  rightWing.add(rightWingMesh);
  group.add(rightWing);

  const jet = new THREE.Group();
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.28), mat(PALETTES[theme].jet, { metalness: 0.35 }));
  pack.position.set(0, 0.18, -0.52);
  const nozzleL = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.22, 10), mat(0x2a2f36, { metalness: 0.5 }));
  const nozzleR = nozzleL.clone();
  nozzleL.rotation.x = Math.PI / 2;
  nozzleR.rotation.x = Math.PI / 2;
  nozzleL.position.set(-0.12, 0.08, -0.7);
  nozzleR.position.set(0.12, 0.08, -0.7);
  const flameL = new THREE.Mesh(
    new THREE.ConeGeometry(0.07, 0.28, 8),
    new THREE.MeshBasicMaterial({ color: 0xffb14a }),
  );
  const flameR = flameL.clone();
  flameL.rotation.x = -Math.PI / 2;
  flameR.rotation.x = -Math.PI / 2;
  flameL.position.set(-0.12, 0.08, -0.92);
  flameR.position.set(0.12, 0.08, -0.92);
  jet.add(pack, nozzleL, nozzleR, flameL, flameR);
  group.add(jet);

  const goggles = new THREE.Mesh(
    new THREE.TorusGeometry(0.16, 0.03, 8, 16),
    mat(0x2b2118, { metalness: 0.3 }),
  );
  goggles.position.set(0, 0.8, 0.3);
  goggles.rotation.x = 0.2;
  group.add(goggles);

  let currentTheme = theme;

  const applyTheme = (next: ThemeId) => {
    currentTheme = next;
    const palette = PALETTES[next];
    (leftSki.material as THREE.MeshStandardMaterial).color.setHex(palette.sled);
    (rightSki.material as THREE.MeshStandardMaterial).color.setHex(palette.sled);
    (bellyBoard.material as THREE.MeshStandardMaterial).color.setHex(palette.accent);
    (leftWingMesh.material as THREE.MeshStandardMaterial).color.setHex(palette.wing);
    (rightWingMesh.material as THREE.MeshStandardMaterial).color.setHex(palette.wing);
    (pack.material as THREE.MeshStandardMaterial).color.setHex(palette.jet);
    goggles.visible = next !== "wooden";
  };

  const setGear = (count: number) => {
    const loadout = gearLoadout(count);
    sled.visible = loadout.sled;
    leftWing.visible = loadout.leftWing;
    rightWing.visible = loadout.rightWing;
    jet.visible = loadout.jet;
    leftFlipper.visible = !loadout.leftWing;
    rightFlipper.visible = !loadout.rightWing;
  };

  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), bodyMat);
  tail.scale.set(0.7, 0.45, 1.1);
  tail.position.set(0, -0.18, -0.52);
  group.add(tail);

  group.scale.setScalar(1.18);
  applyTheme(theme);
  setGear(0);

  return {
    group,
    setGear,
    setTheme: applyTheme,
    update: (time, flying, speed) => {
      const flap = flying ? Math.sin(time * (8 + speed * 0.08)) * 0.28 : Math.sin(time * 2) * 0.05;
      leftFlipper.rotation.z = 0.45 + flap;
      rightFlipper.rotation.z = -0.45 - flap;
      leftWing.rotation.z = flap * 0.7;
      rightWing.rotation.z = -flap * 0.7;
      const flame = 0.7 + Math.sin(time * 28) * 0.25 + Math.min(0.6, speed / 50);
      flameL.scale.setScalar(flame);
      flameR.scale.setScalar(flame);
      flameL.visible = currentTheme.length > 0;
      flameR.visible = true;
    },
  };
}
