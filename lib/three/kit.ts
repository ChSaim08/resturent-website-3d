import {
  BoxGeometry, BufferAttribute, type BufferGeometry, Color, CylinderGeometry, Group, IcosahedronGeometry,
  LatheGeometry, type Material, Mesh, Vector2,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { WALL_TILE } from "./textures";

type Options = { low?: number; turn?: number };

/** Collects thousands of small pieces and welds them into one mesh per material. */
export class Kit<Kind extends string> {
  private parts = new Map<Kind, BufferGeometry[]>();

  /** `low` darkens the foot of a piece, which reads as shade gathering in the lanes. */
  add(kind: Kind, geometry: BufferGeometry, colour: string, low = 0.8) {
    const plain = geometry.index ? geometry.toNonIndexed() : geometry;
    plain.computeBoundingBox();
    const { min, max } = plain.boundingBox!;
    const position = plain.getAttribute("position");
    const colours = new Float32Array(position.count * 3);
    const base = new Color(colour);
    for (let i = 0; i < position.count; i++) {
      const t = (position.getY(i) - min.y) / Math.max(max.y - min.y, 0.001);
      const shade = low + (1 - low) * Math.min(1, t * 1.5);
      colours.set([base.r * shade, base.g * shade, base.b * shade], i * 3);
    }
    plain.setAttribute("color", new BufferAttribute(colours, 3));
    const list = this.parts.get(kind) ?? [];
    list.push(plain);
    this.parts.set(kind, list);
  }

  /** A box standing on `y`, with its texture kept at real size. */
  box(kind: Kind, [w, h, d]: number[], [x, y, z]: number[], colour: string, { low, turn = 0 }: Options = {}) {
    const geometry = new BoxGeometry(w, h, d);
    const uv = geometry.getAttribute("uv");
    const faces = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let i = 0; i < uv.count; i++) {
      const [across, up] = faces[Math.floor(i / 4)];
      uv.setXY(i, (uv.getX(i) * across + x) / WALL_TILE, (uv.getY(i) * up) / WALL_TILE);
    }
    if (turn) geometry.rotateY(turn);
    this.add(kind, geometry.translate(x, y + h / 2, z), colour, low);
  }

  pole(kind: Kind, top: number, bottom: number, h: number, [x, y, z]: number[], colour: string, sides = 10, low = 0.85) {
    this.add(kind, new CylinderGeometry(top, bottom, h, sides).translate(x, y + h / 2, z), colour, low);
  }

  /** Turned on a lathe: `outline` lists [radius, height] from the bottom up. */
  turned(kind: Kind, outline: number[][], [x, y, z]: number[], colour: string, sides = 24, low = 0.8) {
    this.add(kind, new LatheGeometry(outline.map(([r, h]) => new Vector2(r, h)), sides).translate(x, y, z), colour, low);
  }

  ball(kind: Kind, r: number, [x, y, z]: number[], colour: string, detail = 1, low = 0.7) {
    this.add(kind, new IcosahedronGeometry(r, detail).translate(x, y, z), colour, low);
  }

  /** An uneven piece, like leaves or grilled meat. `char` darkens patches of it. */
  lump(kind: Kind, r: number, [x, y, z]: number[], colour: string, { seed = 0, char = 0, rough = 0.16, detail = 2, squash = 1, low = 0.6 } = {}) {
    const geometry = new IcosahedronGeometry(r, detail);
    const position = geometry.getAttribute("position");
    const burnt: number[] = [];
    for (let i = 0; i < position.count; i++) {
      const [a, b, c] = [position.getX(i) / r, position.getY(i) / r, position.getZ(i) / r];
      const wave = Math.sin(a * 3.1 + seed) * Math.sin(b * 3.7 + seed * 1.7) + Math.sin(c * 4.3 + seed * 2.3) * 0.7;
      const out = 1 + wave * rough;
      position.setXYZ(i, a * r * out, b * r * out * squash, c * r * out);
      burnt.push(1 - char * Math.max(0, Math.sin(a * 5 + seed * 3) * Math.sin(c * 6 + seed) + 0.25));
    }
    this.add(kind, geometry.translate(x, y, z), colour, low);
    const colours = geometry.getAttribute("color");
    burnt.forEach((shade, i) => colours.setXYZ(i, colours.getX(i) * shade, colours.getY(i) * shade * shade, colours.getZ(i) * shade * shade));
  }

  /** One mesh per material. Pass `rest` to spread a big build over several moments. */
  async build(materials: Record<Kind, Material>, rest?: () => Promise<void>) {
    const group = new Group();
    for (const [kind, list] of this.parts) {
      // Welding in batches keeps each step short, and lets the camera skip batches it cannot see.
      for (let i = 0; i < list.length; i += 700) {
        await rest?.();
        const batch = list.slice(i, i + 700);
        const mesh = new Mesh(mergeGeometries(batch)!, materials[kind]);
        mesh.castShadow = mesh.receiveShadow = true;
        group.add(mesh);
        batch.forEach((one) => one.dispose());
      }
    }
    return group;
  }
}
