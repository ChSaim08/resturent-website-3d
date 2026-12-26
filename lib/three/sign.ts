import { Color, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry, type Vector2 } from "three";
import { Kit } from "./kit";
import { LATIN } from "./lettering";
import { solidLetters, toShapes } from "./letters";
import { slices } from "./stage";

const DEPTH = 2.6;
const SPACING = 0.98;

function inside({ x, y }: { x: number; y: number }, outline: Vector2[]) {
  let within = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const a = outline[i];
    const b = outline[j];
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) within = !within;
  }
  return within;
}

/** Room for a bulb: the point and its neighbours must all be on the letter. */
const fits = (x: number, y: number, outlines: Vector2[][], r: number) =>
  outlines.some((outline) =>
    [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].every(([dx, dy]) => inside({ x: x + dx, y: y + dy }, outline)),
  );

/** SHAAM as an old cinema sign: painted steel letters, brass edges and rows of bulbs. */
export async function buildSign(width: number) {
  const scale = width / LATIN.width;
  const face = new MeshStandardMaterial({ color: "#5a1526", roughness: 0.42, metalness: 0.15 });
  const edge = new MeshStandardMaterial({ color: "#eda843", roughness: 0.3, metalness: 0.75 });
  const group = new Group();
  const geometries = solidLetters(LATIN, width, DEPTH, 0.07);
  const rest = slices();
  const letters: { letter: Group; material: MeshBasicMaterial; stand: (tall: number) => void }[] = [];
  for (const [order, { x, y, d }] of LATIN.glyphs.entries()) {
    await rest();
    const letter = new Group();
    const solid = new Mesh(geometries[order], [face, edge]);
    solid.castShadow = solid.receiveShadow = true;
    const outlines = toShapes(d).map((shape) => shape.getPoints(10));
    const spots: [number, number][] = [];
    const xs = outlines.flat().map((point) => point.x);
    const ys = outlines.flat().map((point) => point.y);
    const step = SPACING / scale;
    // Each row finds its own way along the stroke, so bulbs follow the curves.
    for (let py = Math.min(...ys) + step * 0.6; py < Math.max(...ys); py += step) {
      let start: number | null = null;
      for (let px = Math.min(...xs); px <= Math.max(...xs) + step; px += step / 12) {
        const good = fits(px, py, outlines, 0.36 / scale);
        if (good && start === null) start = px;
        if (!good && start !== null) {
          const room = px - start;
          const count = Math.max(1, Math.round(room / step) + (room > step * 0.6 ? 1 : 0));
          for (let i = 0; i < count; i++) spots.push([count === 1 ? start + room / 2 : start + (room * i) / (count - 1), py]);
          start = null;
        }
      }
    }
    const material = new MeshBasicMaterial();
    const bulbs = new InstancedMesh(new SphereGeometry(0.2, 10, 8), material, spots.length);
    const matrix = new Matrix4();
    // Bulbs stay round however tall the letters are.
    const stand = (tall: number) => {
      spots.forEach(([px, py], i) =>
        bulbs.setMatrixAt(i, matrix.makeScale(1, 1 / tall, 1).setPosition((x + px - LATIN.width / 2) * scale, (y + py) * scale, DEPTH + 0.12)));
      bulbs.instanceMatrix.needsUpdate = true;
    };
    stand(1);
    letter.add(solid, bulbs);

    // Struts that hold the letter up from behind
    const struts = new Kit<"steel">();
    const middle = (x + (Math.min(...xs) + Math.max(...xs)) / 2 - LATIN.width / 2) * scale;
    for (const side of [-1.6, 1.6]) {
      struts.box("steel", [0.18, 16, 0.18], [middle + side, 0, -1.2], "#4a2a2c");
      struts.box("steel", [0.18, 0.18, 3.4], [middle + side, 5, -1.4], "#4a2a2c");
      struts.box("steel", [0.18, 0.18, 3.4], [middle + side, 11, -1.4], "#4a2a2c");
    }
    letter.add(await struts.build({ steel: new MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }) }));
    group.add(letter);
    letters.push({ letter, material, stand });
  }

  const off = new Color("#f3d9b0");
  const on = new Color(3.4, 1.9, 0.62);
  return {
    group,
    letters: letters.map(({ letter }) => letter),
    /** Stretches the letters upwards, for tall screens. */
    stretch(tall: number) {
      group.scale.y = tall;
      letters.forEach(({ stand }) => stand(tall));
    },
    /** Switches letters on from left to right as `amount` goes from 0 to 1. */
    light(amount: number, time: number) {
      letters.forEach(({ material }, i) => {
        const lit = Math.min(1, Math.max(0, amount * 6 - i));
        // Filaments warm up: slow at first, then bright, with the faintest shimmer afterwards
        material.color.lerpColors(off, on, lit * lit * (3 - 2 * lit) * (0.97 + 0.03 * Math.sin(time * 2.1 + i * 1.7)));
      });
    },
  };
}
