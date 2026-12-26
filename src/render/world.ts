import * as THREE from "three";
import { terrainHeight } from "../core/levels";
import type { CourseDef } from "../core/types";

export interface WorldView {
  group: THREE.Group;
  rings: THREE.Group[];
  setCollected: (index: number) => void;
  update: (time: number) => void;
  dispose: () => void;
}

function makeFish(): THREE.Group {
  const fish = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xffb14a, roughness: 0.4 }),
  );
  body.scale.set(1.4, 0.7, 0.6);
  const tail = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.28, 8),
    new THREE.MeshStandardMaterial({ color: 0xff8a3d }),
  );
  tail.rotation.z = Math.PI / 2;
  tail.position.x = -0.38;
  fish.add(body, tail);
  return fish;
}

function makeSnowman(): THREE.Group {
  const snowman = new THREE.Group();
  const snow = new THREE.MeshStandardMaterial({ color: 0xf7fdff, roughness: 0.7 });
  const base = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 10), snow);
  const mid = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), snow);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), snow);
  base.position.y = 0.7;
  mid.position.y = 1.55;
  head.position.y = 2.2;
  const nose = new THREE.Mesh(
    new THREE.ConeGeometry(0.07, 0.28, 8),
    new THREE.MeshStandardMaterial({ color: 0xff8a3d }),
  );
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 2.2, 0.34);
  snowman.add(base, mid, head, nose);
  return snowman;
}

function makeIceberg(radius: number, height: number): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.ConeGeometry(radius, height, 6),
    new THREE.MeshStandardMaterial({
      color: 0xb9e7f5,
      roughness: 0.22,
      metalness: 0.12,
      transparent: true,
      opacity: 0.92,
    }),
  );
  mesh.position.y = height * 0.5;
  mesh.rotation.y = Math.random() * Math.PI;
  return mesh;
}

export function createWorld(course: CourseDef): WorldView {
  const group = new THREE.Group();
  const width = 52;
  const length = course.finishZ + 90;
  const segsX = 46;
  const segsZ = 120;
  const geo = new THREE.PlaneGeometry(width, length, segsX, segsZ);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const snow = new THREE.Color(course.snowColor);
  const ice = new THREE.Color(course.iceColor);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i) + length * 0.28;
    const y = terrainHeight(x, z, course);
    pos.setY(i, y);
    pos.setZ(i, z);
    const mix = Math.min(1, Math.abs(x) / 18);
    const color = snow.clone().lerp(ice, mix * 0.55 + (y < 1.2 ? 0.2 : 0));
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.02 }),
  );
  ground.receiveShadow = true;
  group.add(ground);

  const skyGeo = new THREE.SphereGeometry(420, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      top: { value: new THREE.Color(course.skyTop) },
      bottom: { value: new THREE.Color(course.skyBottom) },
    },
    vertexShader: `
      varying vec3 vPos;
      void main() {
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 top;
      uniform vec3 bottom;
      varying vec3 vPos;
      void main() {
        float h = clamp(normalize(vPos).y * 0.5 + 0.5, 0.0, 1.0);
        gl_FragColor = vec4(mix(bottom, top, h), 1.0);
      }
    `,
  });
  group.add(new THREE.Mesh(skyGeo, skyMat));

  const mountainMat = new THREE.MeshStandardMaterial({ color: 0xeaf7fc, roughness: 0.86 });
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(10 + (i % 4) * 3, 18 + (i % 5) * 4, 5), mountainMat);
    const side = i % 2 === 0 ? -1 : 1;
    m.position.set(side * (22 + (i % 3) * 6), 6, 30 + i * 28);
    group.add(m);
  }

  const rings: THREE.Group[] = [];
  course.rings.forEach((ring) => {
    const holder = new THREE.Group();
    holder.position.set(ring.x, ring.y, ring.z);
    const torus = new THREE.Mesh(
      new THREE.TorusGeometry(ring.radius, 0.16, 10, 28),
      new THREE.MeshStandardMaterial({
        color: 0xffd24a,
        emissive: 0xffb020,
        emissiveIntensity: 0.7,
        roughness: 0.3,
      }),
    );
    const fish = makeFish();
    holder.add(torus, fish);
    group.add(holder);
    rings.push(holder);
  });

  course.obstacles.forEach((obstacle) => {
    const y = terrainHeight(obstacle.x, obstacle.z, course);
    if (obstacle.kind === "snowman") {
      const snowman = makeSnowman();
      snowman.position.set(obstacle.x, y, obstacle.z);
      group.add(snowman);
    } else {
      const berg = makeIceberg(obstacle.radius, obstacle.height);
      berg.position.set(obstacle.x, y, obstacle.z);
      group.add(berg);
    }
  });

  const arch = new THREE.Group();
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x9ad7ea, roughness: 0.3, metalness: 0.15 });
  const left = new THREE.Mesh(new THREE.BoxGeometry(0.7, 8, 0.7), pillarMat);
  const right = left.clone();
  left.position.set(-6.2, 4, 0);
  right.position.set(6.2, 4, 0);
  const top = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.48, 10, 24, Math.PI), new THREE.MeshStandardMaterial({
    color: 0xffd24a,
    emissive: 0xaa7700,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  }));
  top.rotation.z = Math.PI;
  top.position.y = 8;
  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(6.4, 1.1, 0.12),
    new THREE.MeshStandardMaterial({ color: 0xff8a3d, emissive: 0x662200, emissiveIntensity: 0.25 }),
  );
  banner.position.set(0, 7.1, 0);
  arch.add(left, right, top, banner);
  arch.position.set(0, terrainHeight(0, course.finishZ, course), course.finishZ);
  group.add(arch);

  if (course.id === 3) {
    for (let i = 0; i < 3; i++) {
      const ribbon = new THREE.Mesh(
        new THREE.TorusGeometry(40 + i * 8, 1.1, 8, 40, Math.PI),
        new THREE.MeshBasicMaterial({
          color: i === 1 ? 0x7dffb3 : 0x8a7dff,
          transparent: true,
          opacity: 0.28,
        }),
      );
      ribbon.position.set(0, 28 + i * 3, 180);
      ribbon.rotation.x = 1.2;
      group.add(ribbon);
    }
  }

  const snowCount = 700;
  const snowPos = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 50;
    snowPos[i * 3 + 1] = Math.random() * 24;
    snowPos[i * 3 + 2] = Math.random() * length;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPos, 3));
  const flakes = new THREE.Points(
    snowGeo,
    new THREE.PointsMaterial({ color: 0xffffff, size: 0.18, transparent: true, opacity: 0.85 }),
  );
  group.add(flakes);

  return {
    group,
    rings,
    setCollected: (index) => {
      const ring = rings[index];
      if (ring) ring.visible = false;
    },
    update: (time) => {
      rings.forEach((ring, i) => {
        ring.rotation.z = Math.sin(time * 1.4 + i) * 0.08;
        ring.children[1].rotation.y = time * 2;
      });
      const positions = flakes.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < snowCount; i++) {
        let y = positions.getY(i) - 0.035;
        if (y < 0) y = 22;
        positions.setY(i, y);
      }
      positions.needsUpdate = true;
    },
    dispose: () => {
      group.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
      });
    },
  };
}
