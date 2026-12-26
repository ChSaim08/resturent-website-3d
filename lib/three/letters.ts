import { type BufferGeometry, ExtrudeGeometry, ShapePath } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Lettering } from "./lettering";

export function toShapes(d: string) {
  const path = new ShapePath();
  for (const [, command, rest] of d.matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
    const n = (rest.match(/-?[\d.]+/g) ?? []).map(Number);
    if (command === "M") path.moveTo(n[0], n[1]);
    if (command === "L") path.lineTo(n[0], n[1]);
    if (command === "Q") path.quadraticCurveTo(n[0], n[1], n[2], n[3]);
    if (command === "C") path.bezierCurveTo(n[0], n[1], n[2], n[3], n[4], n[5]);
  }
  return path.toShapes();
}

/** Solid letters, centred on x, standing on y = 0. One geometry per glyph. */
export function solidLetters({ glyphs, width }: Lettering, targetWidth: number, depth: number, bevel = 0): BufferGeometry[] {
  const scale = targetWidth / width;
  return glyphs.map(({ x, y, d }) => {
    const geometry = new ExtrudeGeometry(toShapes(d), {
      depth: depth / scale,
      curveSegments: 14,
      bevelEnabled: bevel > 0,
      bevelSize: bevel / scale,
      bevelThickness: bevel / scale,
      bevelSegments: 3,
    });
    return geometry.translate(x - width / 2, y, 0).scale(scale, scale, scale);
  });
}

export const joined = (geometries: BufferGeometry[]) => mergeGeometries(geometries)!;
