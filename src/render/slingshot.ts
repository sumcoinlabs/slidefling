import * as THREE from "three";

export interface SlingshotView {
  group: THREE.Group;
  setPull: (pouchWorld: THREE.Vector3) => void;
}

export function createSlingshot(): SlingshotView {
  const group = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a32, roughness: 0.7 });
  const bandMat = new THREE.MeshStandardMaterial({ color: 0x3a2418, roughness: 0.45 });
  const ice = new THREE.MeshStandardMaterial({ color: 0xc9eef8, roughness: 0.25, metalness: 0.1 });

  const leftPost = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 3.4, 10), wood);
  const rightPost = leftPost.clone();
  leftPost.position.set(-1.35, 1.7, 0);
  rightPost.position.set(1.35, 1.7, 0);
  group.add(leftPost, rightPost);

  const leftCap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), ice);
  const rightCap = leftCap.clone();
  leftCap.position.set(-1.35, 3.4, 0);
  rightCap.position.set(1.35, 3.4, 0);
  group.add(leftCap, rightCap);

  const leftBand = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 8), bandMat);
  const rightBand = leftBand.clone();
  group.add(leftBand, rightBand);

  const pouch = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), bandMat);
  group.add(pouch);

  const placeBand = (mesh: THREE.Mesh, from: THREE.Vector3, to: THREE.Vector3) => {
    const dir = new THREE.Vector3().subVectors(to, from);
    const len = Math.max(0.05, dir.length());
    mesh.position.copy(from).add(to).multiplyScalar(0.5);
    mesh.scale.set(1, len, 1);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  };

  return {
    group,
    setPull: (pouchWorld) => {
      const local = pouchWorld.clone().sub(group.position);
      const left = new THREE.Vector3(-1.35, 3.25, 0);
      const right = new THREE.Vector3(1.35, 3.25, 0);
      placeBand(leftBand, left, local);
      placeBand(rightBand, right, local);
      pouch.position.copy(local);
    },
  };
}
