import {
  AdditiveBlending, AmbientLight, BoxGeometry, BufferGeometry, Color, CylinderGeometry, DirectionalLight, Group,
  InstancedMesh, Line, LineBasicMaterial, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, PerspectiveCamera,
  PointLight, Points, PointsMaterial, Scene, SphereGeometry, Vector3,
} from "three";
import { arrange, MAX_GUESTS, PLAN } from "@/lib/seating";
import { glowTexture } from "./textures";
import { joined } from "./letters";
import { createStage, ease } from "./stage";

export type RoofControls = { guests: number; pointerX: number; pointerY: number };

const SCALE = 1 / 26;
const W = PLAN.width * SCALE;
const D = PLAN.height * SCALE;
const CLOTHES = ["#f5b83d", "#fbefc6", "#cfe0ea", "#e2839a", "#f0905a", "#b7cf9a"];

/** The rooftop as a model you can lean around. Guests hop to their seats. */
export function roofScene(canvas: HTMLCanvasElement, controls: RoofControls) {
  const scene = new Scene();
  const camera = new PerspectiveCamera(26, 1, 1, 200);
  const roof = new Group();
  scene.add(roof);

  const lambert = (color: string) => new MeshLambertMaterial({ color });
  const add = (geometry: BufferGeometry, material: MeshLambertMaterial | MeshBasicMaterial, x = 0, y = 0, z = 0) => {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    roof.add(mesh);
    return mesh;
  };

  add(new BoxGeometry(W + 1.4, 2.6, D + 1.4), lambert("#6b2a4a"), 0, -1.32);
  add(new BoxGeometry(W + 0.6, 0.06, D + 0.6), lambert("#b5727a"), 0, 0);
  const wall = lambert("#8a3f63");
  for (const side of [-1, 1]) {
    add(new BoxGeometry(W + 1.4, 0.5, 0.3), wall, 0, 0.25, side * (D / 2 + 0.55));
    add(new BoxGeometry(0.3, 0.5, D + 1.4), wall, side * (W / 2 + 0.55), 0.25, 0);
    for (let i = 0; i <= 12; i++) add(new BoxGeometry(0.8, 0.45, 0.32), wall, (i / 12 - 0.5) * (W + 0.6), 0.7, side * (D / 2 + 0.55));
    for (let i = 1; i < 8; i++) add(new BoxGeometry(0.32, 0.45, 0.8), wall, side * (W / 2 + 0.55), 0.7, (i / 8 - 0.5) * (D + 0.6));
  }

  // Posts and lamps
  const lamps: Vector3[] = [];
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => new Vector3((x * (W + 0.8)) / 2, 5.2, (z * (D + 0.8)) / 2));
  for (const { x, z } of corners) add(new CylinderGeometry(0.1, 0.1, 5.2, 8), lambert("#2b1430"), x, 2.6, z);
  for (const [a, b] of [[0, 1], [1, 2], [3, 0], [0, 2], [1, 3]]) {
    const at = (t: number) => corners[a].clone().lerp(corners[b], t).setY(5.2 - 4 * t * (1 - t) * 1.3);
    roof.add(new Line(new BufferGeometry().setFromPoints(Array.from({ length: 21 }, (_, i) => at(i / 20))), new LineBasicMaterial({ color: "#8d6a8c" })));
    for (let i = 0; i < 11; i++) lamps.push(at((i + 0.5) / 11));
  }
  const bulbs = new InstancedMesh(new SphereGeometry(0.13, 10, 8), new MeshBasicMaterial({ color: "#ffd272" }), lamps.length);
  const matrix = new Matrix4();
  lamps.forEach(({ x, y, z }, i) => bulbs.setMatrixAt(i, matrix.makeTranslation(x, y - 0.12, z)));
  roof.add(bulbs, new Points(new BufferGeometry().setFromPoints(lamps), new PointsMaterial({
    map: glowTexture(), color: "#ffb648", size: 1.6, transparent: true, opacity: 0.6, depthWrite: false, blending: AdditiveBlending,
  })));

  // Tables stretch as they fill up
  const cloth = lambert("#e8502a");
  const tables = [0, 1, 2].map(() => {
    const table = add(new BoxGeometry(1, 0.9, 1.7), cloth, 0, 0.45);
    table.scale.x = 0.001;
    return table;
  });

  // Guests: a round head on a simple coat
  const body = joined([
    new CylinderGeometry(0.2, 0.42, 0.95, 14).translate(0, 0.75, 0),
    new CylinderGeometry(0.4, 0.4, 0.3, 14).translate(0, 0.15, 0),
  ]);
  const coats = new InstancedMesh(body, new MeshLambertMaterial(), MAX_GUESTS);
  const heads = new InstancedMesh(new SphereGeometry(0.29, 16, 12), new MeshLambertMaterial(), MAX_GUESTS);
  const plates = new InstancedMesh(new CylinderGeometry(0.26, 0.2, 0.05, 18), lambert("#fbefc6"), MAX_GUESTS);
  const skin = ["#8a5236", "#a8683f", "#c08457", "#6f3f2a"];
  for (let i = 0; i < MAX_GUESTS; i++) {
    coats.setColorAt(i, new Color(CLOTHES[(i * 5) % CLOTHES.length]));
    heads.setColorAt(i, new Color(skin[(i * 3) % skin.length]));
  }
  for (const mesh of [coats, heads, plates]) {
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    roof.add(mesh);
  }
  const guests = Array.from({ length: MAX_GUESTS }, () => ({ x: 0, z: 0, size: 0, speed: 0, side: 1 }));

  const sun = new DirectionalLight("#ffd9a8", 2.1);
  sun.position.set(-14, 24, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 70 });
  sun.shadow.normalBias = 0.05;
  const warm = new PointLight("#ffb066", 55, 30, 1.6);
  warm.position.set(0, 5, 0);
  scene.add(sun, warm, new AmbientLight("#c79ad0", 1.25));

  let turn = -0.9;
  let tilt = 0;
  const point = new Vector3();
  return createStage({
    canvas,
    scene,
    camera,
    shadowsUntil: Infinity,
    resize(width, height) {
      camera.aspect = width / height;
      const reach = Math.max(1.2, 1.8 / camera.aspect);
      camera.position.set(0, 27 * reach, 37 * reach);
      camera.lookAt(0, 0.6, 0);
      camera.updateProjectionMatrix();
    },
    frame(time, delta) {
      const plan = arrange(controls.guests);
      tables.forEach((table, i) => {
        const target = plan.tables[i];
        table.scale.x = ease(table.scale.x, target ? target.width * SCALE : 0.001, 7, delta);
        table.position.z = ease(table.position.z, target ? (target.y - PLAN.height / 2) * SCALE : 0, 7, delta);
        table.visible = table.scale.x > 0.05;
      });
      guests.forEach((guest, i) => {
        const seat = plan.seats[i];
        if (seat) {
          const x = (seat.x - PLAN.width / 2) * SCALE;
          const z = (seat.y - PLAN.height / 2) * SCALE;
          if (guest.size < 0.02) Object.assign(guest, { x, z });
          guest.x = ease(guest.x, x, 7, delta);
          guest.z = ease(guest.z, z, 7, delta);
          guest.side = i % 2 ? 1 : -1;
        }
        // A small spring, so people pop up instead of fading in.
        guest.speed += ((seat ? 1 : 0) - guest.size) * 190 * delta - guest.speed * 15 * delta;
        guest.size = Math.max(0, guest.size + guest.speed * delta);
        const nod = Math.sin(time * 1.6 + i * 1.9) * 0.035;
        const { x, z, size } = guest;
        coats.setMatrixAt(i, matrix.makeScale(size, size, size).setPosition(point.set(x, 0, z)));
        heads.setMatrixAt(i, matrix.makeScale(size, size, size).setPosition(point.set(x + nod, 1.42 * size, z)));
        plates.setMatrixAt(i, matrix.makeScale(size, size, size).setPosition(point.set(x, 0.93, z - guest.side * 0.85)));
      });
      for (const mesh of [coats, heads, plates]) mesh.instanceMatrix.needsUpdate = true;
      turn = ease(turn, -0.38 + controls.pointerX * 0.45 + Math.sin(time * 0.25) * 0.06, 2.5, delta);
      tilt = ease(tilt, controls.pointerY * 0.08, 2.5, delta);
      roof.rotation.set(tilt, turn, 0);
    },
  });
}
