import {
  AdditiveBlending, BufferGeometry, CatmullRomCurve3, Color, ConeGeometry, DoubleSide, ExtrudeGeometry, Group,
  InstancedMesh, Line, LineBasicMaterial, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Path,
  PlaneGeometry, Points, PointsMaterial, Quaternion, Shape, ShapeGeometry, SphereGeometry, Sprite, SpriteMaterial,
  TubeGeometry, Vector3,
} from "three";
import { layTable } from "./feast";
import { painted } from "./grill";
import { Kit } from "./kit";
import { slices } from "./stage";
import { brickTextures, clothTexture, glowTexture, plasterTexture, seeded } from "./textures";

/** Our rooftop: where it stands, and the height of the tablecloth. */
export const ROOF = { x: 0, y: 5, z: 22 };
export const CLOTH_Y = ROOF.y + 0.86;

const BRICKS = ["#c4694a", "#b55b40", "#cf7c58", "#a8533f", "#d08a62", "#bb6a55"];
const PLASTERS = ["#e3b98b", "#d79b7c", "#ecd0a4", "#c98a78", "#9fb3a8", "#e6bfae", "#d7a45f"];
const SHUTTERS = ["#2f7470", "#3b5f8a", "#a33b2c", "#d0922f", "#4c7a4a", "#7d3a5c"];
const CLOTHS = ["#e8502a", "#f5b83d", "#fbefc6", "#2f8a86", "#d8527a", "#f2f0ea", "#5a6fb0"];

function pointed(path: Path, w: number, h: number) {
  path.moveTo(-w / 2, 0);
  path.lineTo(w / 2, 0);
  path.lineTo(w / 2, h * 0.6);
  path.quadraticCurveTo(w / 2, h * 0.84, 0, h);
  path.quadraticCurveTo(-w / 2, h * 0.84, -w / 2, h * 0.6);
  path.lineTo(-w / 2, 0);
  return path;
}

const archShape = (w: number, h: number) => new ShapeGeometry(pointed(new Shape(), w, h) as Shape, 5);

/** A square surround with a pointed opening. */
function archFrame(w: number, h: number, border: number, depth: number) {
  const shape = new Shape();
  shape.moveTo(-w / 2 - border, -border * 0.6);
  shape.lineTo(w / 2 + border, -border * 0.6);
  shape.lineTo(w / 2 + border, h + border);
  shape.lineTo(-w / 2 - border, h + border);
  shape.holes.push(pointed(new Path(), w, h));
  return new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 4 });
}

/** A wire that hangs between two points, with evenly spaced lamp positions. */
function hang(from: Vector3, to: Vector3, sag: number, lamps: number) {
  const at = (t: number) => from.clone().lerp(to, t).setY(from.y + (to.y - from.y) * t - 4 * t * (1 - t) * sag);
  return {
    wire: Array.from({ length: 25 }, (_, i) => at(i / 24)),
    lamps: Array.from({ length: lamps }, (_, i) => at((i + 0.5) / lamps)),
  };
}

type Kinds = "brick" | "plaster" | "plain" | "metal" | "glossy";

export type City = {
  group: Group;
  /** 0 is late afternoon, 1 is every window and lamp glowing. */
  setLights: (amount: number) => void;
  update: (time: number) => void;
};

export async function buildCity({ night }: { night: boolean }): Promise<City> {
  const rest = slices();
  const random = seeded(night ? 77 : 41);
  const between = (a: number, b: number) => a + random() * (b - a);
  const pick = <T,>(list: T[]) => list[Math.floor(random() * list.length)];
  const group = new Group();
  const kit = new Kit<Kinds>();
  const windows: { at: Vector3; when: number; shutter: Color; open: number }[] = [];
  const lamps: Vector3[] = [];
  const wires: Vector3[][] = [];

  const string = (from: Vector3, to: Vector3, sag: number, count: number) => {
    const found = hang(from, to, sag, count);
    wires.push(found.wire);
    lamps.push(...found.lamps);
  };

  /* ---- Pieces people leave on a roof ---- */
  function plant(x: number, y: number, z: number, size = 1) {
    kit.turned("plain", [[0, 0], [0.16, 0], [0.24, 0.34], [0.27, 0.36], [0.2, 0.33]].map(([r, h]) => [r * size, h * size]), [x, y, z], "#b4552f", 12);
    for (let i = 0; i < 5; i++)
      kit.ball("plain", between(0.17, 0.27) * size, [x + between(-0.2, 0.2) * size, y + between(0.5, 0.95) * size, z + between(-0.2, 0.2) * size], pick(["#4c7a35", "#5f8f3d", "#3c6630"]), z < 4 ? 0 : 1, 0.6);
  }
  function laundry(x: number, y: number, z: number, length: number) {
    for (const side of [0, 1]) kit.pole("plain", 0.04, 0.05, 1.9, [x + side * length, y, z], "#6b4630", 6);
    wires.push([new Vector3(x, y + 1.8, z), new Vector3(x + length, y + 1.8, z)]);
    for (let at = 0.25; at < length - 0.5; ) {
      const w = between(0.4, 0.95);
      const h = between(0.6, 1.25);
      kit.box("plain", [w, h, 0.03], [x + at + w / 2, y + 1.8 - h, z], pick(CLOTHS), { low: 0.85, turn: between(-0.12, 0.12) });
      at += w + 0.12;
    }
  }
  function charpai(x: number, y: number, z: number, turn: number) {
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    kit.box("plain", [1.7, 0.1, 0.9], [x, y + 0.36, z], pick(["#e9d5a8", "#d99a5a"]), { turn });
    for (const [a, b] of [[-0.8, -0.4], [0.8, -0.4], [0.8, 0.4], [-0.8, 0.4]])
      kit.pole("plain", 0.05, 0.06, 0.5, [x + a * cos + b * sin, y, z - a * sin + b * cos], "#6e3f22", 6);
  }
  function tank(x: number, y: number, z: number) {
    for (const [a, b] of [[-0.35, -0.35], [0.35, -0.35], [0.35, 0.35], [-0.35, 0.35]]) kit.pole("plain", 0.05, 0.05, 0.6, [x + a, y, z + b], "#5b4034", 5);
    kit.turned("plain", [[0, 0], [0.55, 0], [0.55, 0.95], [0.42, 1.1], [0.15, 1.16], [0, 1.16]], [x, y + 0.6, z], pick(["#3d6f9c", "#e2dccf", "#7f8c8b"]), 16);
  }
  function balcony(x: number, y: number, z: number) {
    const wood = pick(["#7a4528", "#8a5530", "#2f6a66", "#6a3a2a"]);
    kit.box("plain", [2.3, 0.14, 0.95], [x, y, z + 0.47], wood);
    for (const side of [-1, 0, 1]) kit.box("plain", [0.14, 0.34, 0.6], [x + side * 0.9, y - 0.34, z + 0.3], wood, { low: 0.5 });
    kit.box("plain", [2.2, 0.62, 0.08], [x, y + 0.14, z + 0.88], wood, { low: 0.75 });
    for (let i = 0; i < 4; i++) kit.box("plain", [0.09, 1.35, 0.09], [x - 1.05 + i * 0.7, y + 0.7, z + 0.88], wood);
    for (const side of [-1, 1]) kit.box("plain", [0.08, 1.9, 0.85], [x + side * 1.08, y + 0.14, z + 0.45], wood, { low: 0.6 });
    kit.box("plain", [2.55, 0.12, 1.15], [x, y + 2.05, z + 0.5], wood);
    kit.add("plain", new ConeGeometry(1.72, 0.62, 4).rotateY(Math.PI / 4).scale(1, 1, 0.48).translate(x, y + 2.46, z + 0.5), wood, 0.7);
    for (let i = 0; i < 3; i++) windows.push({ at: new Vector3(x - 0.7 + i * 0.7, y + 0.72, z + 0.78), when: random() * 0.5, shutter: new Color(wood), open: -1 });
  }

  /* ---- The old city, row behind row ---- */
  for (let z = -76; z <= 62; z += 7.2) {
    await rest();
    for (let x = -88 + between(0, 4); x < 88; ) {
      const w = between(4.4, 8);
      const d = between(5.6, 7);
      const cx = x + w / 2;
      const cz = z + between(-0.7, 0.7);
      x += w + (random() < 0.2 ? between(1, 2.4) : 0.04);
      if (Math.abs(cx - ROOF.x) < 9.6 + w / 2 && Math.abs(cz - ROOF.z) < 6.6 + d / 2) continue;
      const nearPath = Math.abs(cx) < 24 && z > 5;
      const h = nearPath ? between(1.9, 3.9) : z > -4 ? between(3, 6.2) : between(4, 9.8);
      const far = z < -44;
      const kind: Kinds = random() < 0.58 ? "brick" : "plaster";
      const colour = pick(kind === "brick" ? BRICKS : PLASTERS);
      const trim = pick(["#e9cfa4", "#d9b088", "#c98f6c"]);
      const front = cz + d / 2;

      kit.box(kind, [w, h, d], [cx, 0, cz], colour, { low: 0.42 });
      kit.box("plaster", [w - 0.3, 0.05, d - 0.3], [cx, h, cz], pick(["#cf9f7f", "#b98a72", "#d8b18a"]), { low: 1 });
      kit.box("plaster", [w + 0.16, 0.16, d + 0.16], [cx, h - 0.2, cz], trim, { low: 0.9 });
      for (const side of [-1, 1]) kit.box(kind, [0.2, 0.62, d], [cx + side * (w / 2 - 0.1), h, cz], colour, { low: 0.85 });
      kit.box(kind, [w, 0.62, 0.2], [cx, h, cz - d / 2 + 0.1], colour, { low: 0.85 });

      // The front parapet is pierced, so light comes through it
      if (far) kit.box(kind, [w, 0.62, 0.2], [cx, h, front - 0.1], colour, { low: 0.85 });
      else {
        kit.box(kind, [w, 0.16, 0.2], [cx, h, front - 0.1], colour);
        kit.box("plaster", [w + 0.08, 0.13, 0.28], [cx, h + 0.6, front - 0.1], trim);
        const posts = Math.round(w / 0.5);
        for (let i = 0; i <= posts; i++) kit.box(kind, [0.17, 0.46, 0.16], [cx - w / 2 + 0.1 + (i * (w - 0.2)) / posts, h + 0.15, front - 0.1], colour);
      }

      const columns = Math.max(1, Math.floor((w - 0.5) / 1.55));
      const floors = Math.max(1, Math.floor((h - 0.3) / 2.35));
      const shutter = new Color(pick(SHUTTERS));
      const hung = !far && !nearPath && floors > 1 && w > 5.2 && random() < 0.5;
      for (let f = 0; f < floors; f++) {
        const sill = h - 2 - f * 2.35;
        if (f > 0) kit.box("plaster", [w + 0.12, 0.12, 0.14], [cx, sill + 1.8, front + 0.04], trim);
        if (hung && f === 0) {
          balcony(cx, sill - 0.3, front);
          continue;
        }
        for (let c = 0; c < columns; c++)
          windows.push({ at: new Vector3(cx + (c - (columns - 1) / 2) * 1.55, sill, front + 0.03), when: random(), shutter, open: random() });
      }
      if (far) continue;

      // Roof life
      if (random() < 0.42) {
        kit.box(kind, [1.8, 1.9, 1.9], [cx - w / 4, h, cz - d / 5], colour);
        kit.box("plaster", [2.05, 0.12, 2.15], [cx - w / 4, h + 1.9, cz - d / 5], trim);
        kit.box("plain", [0.7, 1.3, 0.05], [cx - w / 4, h, cz - d / 5 + 0.97], pick(SHUTTERS));
      }
      if (random() < 0.34) tank(cx + w / 3.4, h, cz - d / 4);
      if (random() < 0.4) laundry(cx - w / 2 + 0.6, h, cz + between(0, 1.4), w - 1.2);
      else if (random() < 0.45) charpai(cx + between(-0.6, 0.8), h, cz + 0.8, between(-0.5, 0.5));
      if (random() < 0.55) for (let i = 0; i < 3; i++) plant(cx + w / 2 - 0.55 - i * 0.62, h, front - 0.6, between(0.7, 1.15));
      if (random() < 0.13) {
        const cloth = pick(["#e8502a", "#2f8a86", "#d0922f"]);
        for (let i = 0; i < 6; i++) kit.box("plain", [0.42, 0.05, 2.2], [cx - 1.05 + i * 0.42, h + 2.05, cz + 0.6], i % 2 ? "#f4e7cc" : cloth, { low: 1 });
        for (const [a, b] of [[-1.2, -0.4], [1.2, -0.4], [1.2, 1.6], [-1.2, 1.6]]) kit.pole("plain", 0.04, 0.04, 2.05, [cx + a, h, cz + b], "#6b4630", 6);
      }
    }
  }

  await rest();

  /* ---- Domes and minarets of no particular place ---- */
  const marble = "#f3e2cd";
  const rose = "#d98a6b";
  const dome = (r: number, x: number, y: number, z: number, colour: string) => {
    kit.pole("plaster", r * 1.02, r * 1.04, r * 0.5, [x, y, z], rose, 28);
    kit.turned("plaster", [[1.06, 0], [1.1, 0.06], [1, 0.1], [1.07, 0.3], [1.05, 0.55], [0.86, 0.88], [0.5, 1.16], [0.17, 1.36], [0.07, 1.46]].map(([a, b]) => [a * r, b * r]), [x, y + r * 0.5, z], colour, 36);
    kit.turned("metal", [[0.07, 0], [0.13, 0.07], [0.04, 0.15], [0.1, 0.23], [0.03, 0.31], [0.05, 0.37], [0, 0.62]].map(([a, b]) => [a * r, b * r]), [x, y + r * 1.95, z], "#f2b544", 12, 1);
  };
  const minaret = (x: number, z: number, height: number) => {
    const r = 0.66;
    kit.pole("brick", r * 0.82, r * 1.05, height, [x, 0, z], rose, 12, 0.6);
    for (const at of [0.42, 0.72, 1]) {
      kit.turned("plaster", [[r * 0.9, 0], [r * 1.65, 0.45], [r * 1.65, 0.62], [r * 0.9, 0.62]], [x, height * at - 0.3, z], marble, 14);
      kit.add("plaster", new TubeGeometry(new CatmullRomCurve3([0, 1, 2, 3, 4, 5].map((i) => new Vector3(x + Math.cos(i * 1.047) * r * 1.5, height * at + 0.6, z + Math.sin(i * 1.047) * r * 1.5)), true), 18, 0.045, 5, true), marble, 1);
    }
    for (let i = 0; i < 6; i++) kit.pole("plaster", 0.08, 0.08, 1.4, [x + Math.cos(i * 1.047) * r * 0.75, height + 0.3, z + Math.sin(i * 1.047) * r * 0.75], marble, 6);
    dome(r * 0.95, x, height + 1.6, z, marble);
  };
  for (const [x, z, r] of [[-31, -20, 4.3], [33, -25, 5.1], [-54, -38, 5.8], [58, -42, 5], [5, -54, 6.4], [47, 0, 2.5], [-44, 3, 2.3]]) {
    const wide = r * 3;
    kit.box("brick", [wide, 7.6, r * 2.4], [x, 0, z], rose, { low: 0.45 });
    kit.box("plaster", [wide + 0.4, 0.35, r * 2.4 + 0.4], [x, 7.4, z], marble);
    // A tall arched gate with smaller arches beside it
    const gate = z + r * 1.2;
    kit.box("plaster", [r * 1.15, 8.6, 0.5], [x, 0, gate + 0.2], marble, { low: 0.6 });
    kit.add("plain", archShape(r * 0.8, 6.6).translate(x, 0.5, gate + 0.47), "#7a3b34", 0.6);
    for (const side of [-1, 1]) {
      kit.add("plain", archShape(r * 0.42, 4.2).translate(x + side * r * 1.02, 1.6, gate + 0.03), "#7a3b34", 0.6);
      dome(r * 0.42, x + side * r * 1.05, 7.6, z, marble);
      minaret(x + side * r * 1.75, z + r, r * 3.4 + 2);
    }
    dome(r, x, 7.6, z, marble);
  }

  /* ---- Trees between the houses ---- */
  for (const [x, z, s] of [[-17, 1, 1.25], [21, -2, 1.45], [-34, -8, 1.7], [38, -12, 1.8], [-24, 18, 0.9], [25, 21, 1], [-8, -30, 2], [17, -34, 2.1], [-14, 40, 0.85], [18, 44, 0.8]]) {
    kit.pole("plain", 0.2 * s, 0.4 * s, 5 * s, [x, 0, z], "#5a3b28", 8);
    for (let i = 0; i < 46; i++) {
      // Leaves gather around the outside of the crown
      const around = random() * Math.PI * 2;
      const high = between(-0.55, 1);
      const out = Math.sqrt(1 - Math.min(0.96, high * high)) * between(1.3, 2.1);
      kit.lump("plain", between(0.38, 0.78) * s, [x + Math.cos(around) * out * s, (5.6 + high * 1.7) * s, z + Math.sin(around) * out * s], pick(["#4c6b2f", "#5e7d38", "#3d5a2b", "#738c40"]), { seed: random() * 20, rough: 0.3, detail: 1, low: 0.4 });
    }
  }

  await rest();

  /* ---- Our own rooftop ---- */
  const { x: rx, y: ry, z: rz } = ROOF;
  const W = 18;
  const D = 12;
  kit.box("brick", [W, ry, D], [rx, 0, rz], "#c4694a", { low: 0.4 });
  for (let i = 0; i < W; i++) for (let j = 0; j < D; j++) kit.box("plaster", [0.98, 0.06, 0.98], [rx - W / 2 + 0.5 + i, ry, rz - D / 2 + 0.5 + j], (i + j) % 2 ? "#e9c79c" : "#c06a48", { low: 1 });
  for (const side of [-1, 1]) {
    kit.box("brick", [W, 0.22, 0.26], [rx, ry, rz + side * (D / 2 - 0.13)], "#c4694a");
    kit.box("plaster", [W + 0.2, 0.15, 0.4], [rx, ry + 0.86, rz + side * (D / 2 - 0.13)], "#ecd0a4");
    kit.box("brick", [0.26, 0.86, D], [rx + side * (W / 2 - 0.13), ry, rz], "#c4694a");
    kit.box("plaster", [0.4, 0.15, D + 0.2], [rx + side * (W / 2 - 0.13), ry + 0.86, rz], "#ecd0a4");
    for (let i = 0; i <= 34; i++) kit.box("brick", [0.2, 0.68, 0.2], [rx - W / 2 + 0.15 + (i * (W - 0.3)) / 34, ry + 0.2, rz + side * (D / 2 - 0.13)], "#c4694a");
    for (let i = 0; i < 6; i++) plant(rx + side * (W / 2 - 0.75), ry + 0.05, rz - 4.6 + i * 1.75, 1.25);
  }
  // A woven rug under the table
  kit.box("plain", [13.4, 0.03, 7.4], [rx, ry + 0.06, rz], "#7d2430", { low: 1 });
  kit.box("plain", [12.8, 0.035, 6.8], [rx, ry + 0.065, rz], "#d9a24a", { low: 1 });
  kit.box("plain", [12.4, 0.04, 6.4], [rx, ry + 0.07, rz], "#a3342c", { low: 1 });
  const wood = "#7c4526";
  for (let i = 0; i < 7; i++)
    for (const side of [-1, 1]) {
      const x = rx - 4.5 + i * 1.5;
      const z = rz + side * 2.45;
      kit.box("plain", [0.82, 0.09, 0.78], [x, ry + 0.52, z], wood);
      kit.box("plain", [0.74, 0.1, 0.7], [x, ry + 0.61, z], i % 2 ? "#2f8a86" : "#e8502a");
      for (const leg of [-1, 1]) {
        kit.box("plain", [0.08, 1.45, 0.08], [x + leg * 0.36, ry + 0.06, z + side * 0.36], wood);
        kit.box("plain", [0.08, 0.5, 0.08], [x + leg * 0.36, ry + 0.06, z - side * 0.34], wood);
      }
      for (const rail of [0.86, 1.1, 1.36]) kit.box("plain", [0.72, 0.11, 0.05], [x, ry + rail, z + side * 0.36], wood);
    }

  // The grill, with skewers across it
  const gx = rx + 7.2;
  const gz = rz - 3.9;
  kit.box("metal", [2.4, 0.4, 1], [gx, ry + 0.65, gz], "#3d3432");
  for (const [a, b] of [[-1, -0.35], [1, -0.35], [1, 0.35], [-1, 0.35]]) kit.pole("metal", 0.05, 0.05, 0.7, [gx + a, ry, gz + b], "#3d3432", 6);
  for (let i = 0; i < 7; i++) {
    kit.box("metal", [0.03, 0.03, 1.4], [gx - 0.95 + i * 0.32, ry + 1.12, gz], "#d8d2c6");
    for (let j = 0; j < 4; j++) kit.ball("glossy", 0.1, [gx - 0.95 + i * 0.32, ry + 1.14, gz - 0.33 + j * 0.2], j % 2 ? "#c8431b" : "#a93414", 1);
  }

  /* ---- Materials ---- */
  await rest();
  const brick = brickTextures();
  await rest();
  const surface = { vertexColors: true, roughness: 0.92 };
  const materials: Record<Kinds, MeshStandardMaterial> = {
    brick: new MeshStandardMaterial({ ...surface, ...brick, bumpScale: 1.6 }),
    plaster: new MeshStandardMaterial({ ...surface, map: plasterTexture() }),
    plain: new MeshStandardMaterial({ ...surface, side: DoubleSide }),
    metal: new MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.85 }),
    glossy: new MeshStandardMaterial({ vertexColors: true, roughness: 0.34 }),
  };
  if (night) for (const material of Object.values(materials)) material.color.set("#a9a3c4");
  group.add(await kit.build(materials, rest));
  group.add(await layTable([rx, CLOTH_Y, rz], night, rest));
  await rest();

  const streets = new Mesh(new PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new MeshStandardMaterial({ color: night ? "#4a2f45" : "#a0674f", roughness: 1 }));
  streets.receiveShadow = true;
  const weave = clothTexture(night ? "#3f1d47" : "#f5b83d", night ? "#8a4d7a" : "#c9541f", night ? "#f5b83d" : "#fbefc6");
  const cloth = new Mesh(
    new PlaneGeometry(12, 4).rotateX(-Math.PI / 2).translate(rx, CLOTH_Y, rz),
    painted({ map: weave, roughness: 0.95 }, {}, {
      // Crossing threads up close, and soft creases where the cloth was folded
      colour: /* glsl */ `
        vec2 thread = vPlace.xz * 210.0;
        float near = 1.0 - smoothstep(0.5, 1.8, length(fwidth(thread)));
        float over = sin(thread.x) * sin(thread.y);
        float slub = grain(vec3(vPlace.x * 3.0, 0.0, vPlace.z * 70.0)) + grain(vec3(vPlace.x * 70.0, 4.0, vPlace.z * 3.0));
        float crease = grain(vec3(vPlace.x * 1.1, 2.0, vPlace.z * 1.7));
        diffuseColor.rgb *= 1.0 + (over * 0.055 + (slub - 1.0) * 0.12) * near;`,
      bump: "normal = bumped(normal, -vViewPosition, crease, 0.1);",
    }),
  );
  cloth.receiveShadow = true;
  const drape = new MeshStandardMaterial({ color: night ? "#2f1538" : "#d9962a", roughness: 0.95, side: DoubleSide });
  for (const side of [-1, 1]) {
    const long = new Mesh(new PlaneGeometry(12, 0.55).translate(rx, CLOTH_Y - 0.275, rz + side * 2), drape);
    const short = new Mesh(new PlaneGeometry(4, 0.55).rotateY(Math.PI / 2).translate(rx + side * 6, CLOTH_Y - 0.275, rz), drape);
    long.castShadow = short.castShadow = true;
    group.add(long, short);
  }
  const coals = new Mesh(new PlaneGeometry(2.2, 0.8).rotateX(-Math.PI / 2).translate(gx, ry + 1.03, gz), new MeshBasicMaterial({ color: new Color(3, 0.75, 0.14) }));
  group.add(streets, cloth, coals);

  /* ---- Windows: a surround, two shutters and a pane that lights up ---- */
  const matrix = new Matrix4();
  const still = new Quaternion();
  const swing = new Quaternion();
  const up = new Vector3(0, 1, 0);
  const one = new Vector3(1, 1, 1);
  const open = windows.filter(({ open, at }) => open >= 0 && at.z > -52);
  const panes = new InstancedMesh(archShape(0.74, 1.42), new MeshBasicMaterial(), windows.length);
  windows.forEach(({ at }, i) => panes.setMatrixAt(i, matrix.makeTranslation(at.x, at.y, at.z)));
  const frames = new InstancedMesh(archFrame(0.74, 1.42, 0.13, 0.12), new MeshStandardMaterial({ color: "#ecd3ac", roughness: 0.9 }), open.length);
  const leaf = new PlaneGeometry(0.36, 1.02);
  const leaves = new InstancedMesh(leaf, new MeshStandardMaterial({ roughness: 0.8, side: DoubleSide }), open.length * 2);
  const place = new Vector3();
  open.forEach(({ at, shutter, open: ajar }, i) => {
    frames.setMatrixAt(i, matrix.makeTranslation(at.x, at.y, at.z - 0.02));
    for (const side of [0, 1]) {
      const way = side ? 1 : -1;
      // Closed, half open, or folded back against the wall
      const angle = ajar < 0.3 ? 0.05 : ajar < 0.65 ? 1.1 : 2.7;
      swing.setFromAxisAngle(up, way * angle);
      place.set(at.x + way * (0.37 - Math.cos(angle) * 0.18), at.y + 0.5, at.z + 0.13 + Math.sin(angle) * 0.18);
      leaves.setMatrixAt(i * 2 + side, matrix.compose(place, swing, one));
      leaves.setColorAt(i * 2 + side, shutter);
    }
  });
  frames.castShadow = frames.receiveShadow = leaves.castShadow = leaves.receiveShadow = true;
  group.add(panes, frames, leaves);

  /* ---- Strings of lamps ---- */
  const post = ry + 4.7;
  const corners = [[-8.8, -5.8], [8.8, -5.8], [8.8, 5.8], [-8.8, 5.8]].map(([x, z]) => new Vector3(rx + x, post, rz + z));
  const posts = new Kit<"plain">();
  for (const { x, z } of corners) posts.pole("plain", 0.07, 0.09, 4.9, [x, ry, z], "#4a2a1c", 8);
  group.add(await posts.build({ plain: materials.plain }));
  string(corners[0], corners[1], 1.1, 15);
  string(corners[2], corners[3], 1.1, 15);
  string(corners[0], corners[3], 1, 11);
  string(corners[1], corners[2], 1, 11);
  for (let i = 0; i < (night ? 36 : 14); i++) {
    const x = between(-60, 60);
    const z = between(-40, 10);
    if (Math.abs(x) < 16 && z > 1) continue;
    const y = between(7, 10);
    string(new Vector3(x, y, z), new Vector3(x + between(9, 17), y + between(-1, 1), z + between(-4, 4)), between(0.9, 1.8), 10);
  }
  const wireMaterial = new LineBasicMaterial({ color: night ? "#7d5478" : "#4a2a2c" });
  for (const wire of wires) group.add(new Line(new BufferGeometry().setFromPoints(wire), wireMaterial));

  const bulbMaterial = new MeshBasicMaterial();
  const bulbs = new InstancedMesh(new SphereGeometry(0.12, 8, 6), bulbMaterial, lamps.length);
  lamps.forEach((at, i) => bulbs.setMatrixAt(i, matrix.compose(place.set(at.x, at.y - 0.1, at.z), still, one)));
  const glow = glowTexture();
  const halo = new PointsMaterial({
    color: "#ffae45", map: glow, size: 1.35, transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: 0,
  });
  group.add(bulbs, new Points(new BufferGeometry().setFromPoints(lamps), halo));

  /* ---- Smoke from the grill ---- */
  const smoke = Array.from({ length: 9 }, (_, i) => {
    const puff = new Sprite(new SpriteMaterial({ map: glow, color: night ? "#b98a9a" : "#fff0df", transparent: true, depthWrite: false, opacity: 0 }));
    group.add(puff);
    return { puff, from: i / 9 };
  });

  /* ---- Kites and birds, by day only ---- */
  const kites: { mesh: Group; x: number; y: number; z: number; pace: number }[] = [];
  const birds = new InstancedMesh(
    new BufferGeometry().setFromPoints([[0, 0, 0], [-1, 0.32, 0.25], [-0.25, 0, 0.4], [0, 0, 0], [0.25, 0, 0.4], [1, 0.32, 0.25]].map((p) => new Vector3(...p))),
    new MeshBasicMaterial({ color: "#4a2540", side: DoubleSide }),
    26,
  );
  birds.frustumCulled = false;
  if (!night) {
    group.add(birds);
    const places: [number, number, number, string, string, number][] = [
      [-32, 17, -6, "#e8502a", "#fbefc6", 1.5], [14, 27, -20, "#2f8a86", "#f5b83d", 1.5], [33, 19, 0, "#d8527a", "#fbefc6", 1.3], [-13, 26, -32, "#f5b83d", "#a33b2c", 1.5], [-40, 27, -26, "#3b5f8a", "#fbefc6", 1.7],
    ];
    for (const [x, y, z, colour, second, size] of places) {
      const mesh = new Group();
      const half = (points: [number, number][], tint: string) =>
        new Mesh(new BufferGeometry().setFromPoints(points.map(([a, b]) => new Vector3(a * size, b * size, 0))), new MeshBasicMaterial({ color: tint, side: DoubleSide }));
      const tail = Array.from({ length: 12 }, (_, i) => new Vector3(Math.sin(i * 0.9) * 0.24 * size, -size - i * 0.24, 0));
      const thread = Array.from({ length: 16 }, (_, i) => {
        const t = i / 15;
        return new Vector3(t * 8 + Math.sin(t * 3) * 1.4, -size * 0.2 - t * (y - 5) - Math.sin(t * 3.14) * 2, t * 5);
      });
      mesh.add(
        half([[0, 1], [-0.85, 0], [0, 0], [0, 0], [0.85, 0], [0, -1]], colour),
        half([[0, 1], [0, 0], [0.85, 0], [0, 0], [-0.85, 0], [0, -1]], second),
        new Mesh(new TubeGeometry(new CatmullRomCurve3(tail), 24, 0.045 * size, 5), new MeshBasicMaterial({ color: colour })),
        new Line(new BufferGeometry().setFromPoints(thread), new LineBasicMaterial({ color: "#4a2a2c", transparent: true, opacity: 0.5 })),
      );
      group.add(mesh);
      kites.push({ mesh, x, y, z, pace: between(0.5, 0.9) });
    }
  }

  const dark = new Color(night ? "#1d1030" : "#3a2030");
  // Brighter than white, so the glow filter picks these up and nothing else.
  const lit = night ? new Color(2.3, 1.15, 0.3) : new Color(2.1, 1.12, 0.34);
  const unlitBulb = new Color("#ffe2a8");
  const colour = new Color();
  let shown = -1;
  function setLights(amount: number) {
    if (Math.abs(amount - shown) < 0.004) return;
    shown = amount;
    windows.forEach(({ when }, i) => {
      const on = Math.min(1, Math.max(0, (amount * 0.62 - when) * 12 + 0.5));
      panes.setColorAt(i, colour.lerpColors(dark, lit, on));
    });
    panes.instanceColor!.needsUpdate = true;
    bulbMaterial.color.lerpColors(unlitBulb, lit, Math.min(1, 0.35 + amount));
    halo.opacity = 0.05 + Math.min(1, amount) * (night ? 0.3 : 0.2);
  }
  setLights(0.1);

  return {
    group,
    setLights,
    update(time) {
      for (const { puff, from } of smoke) {
        const t = (time * 0.13 + from) % 1;
        puff.position.set(gx + Math.sin(t * 5 + from * 9) * 0.5 - t * 2.2, ry + 1.3 + t * 6.5, gz);
        puff.scale.setScalar(1 + t * 4.2);
        (puff.material as SpriteMaterial).opacity = Math.sin(t * Math.PI) * 0.2;
      }
      for (const { mesh, x, y, z, pace } of kites) {
        mesh.position.set(x + Math.sin(time * pace) * 1.6, y + Math.sin(time * pace * 1.7) * 0.9, z);
        mesh.rotation.set(-0.15, Math.sin(time * pace * 0.9) * 0.35, Math.sin(time * pace * 1.3) * 0.24);
      }
      if (night) return;
      for (let i = 0; i < birds.count; i++) {
        const turn = time * 0.16 + i * 0.11 + (i % 5) * 0.05;
        place.set(Math.cos(turn) * (28 + (i % 7) * 1.7), 25 + Math.sin(i * 2.3) * 2.4 + Math.sin(turn * 2) * 2, -30 + Math.sin(turn) * 17);
        swing.setFromAxisAngle(up, -turn);
        birds.setMatrixAt(i, matrix.compose(place, swing, new Vector3(0.6, 0.6 * Math.sin(time * 9 + i * 1.7) * 1.5, 0.6)));
      }
      birds.instanceMatrix.needsUpdate = true;
    },
  };
}
