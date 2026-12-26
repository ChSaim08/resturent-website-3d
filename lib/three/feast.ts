import {
  BufferAttribute, BufferGeometry, Color, CylinderGeometry, BoxGeometry, DoubleSide, Euler, Group, InstancedMesh, LatheGeometry,
  Material, Matrix4, MeshStandardMaterial, PlaneGeometry, Quaternion, ShaderMaterial, SphereGeometry, TorusGeometry, Vector2, Vector3,
} from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { chunk, painted } from "./grill";
import { seeded } from "./textures";

type Place = [x: number, y: number, z: number];
type Put = { turn?: Place; size?: number | Place; colour?: string };

/* ---------- Shapes ---------- */

/** A round or leaf-shaped sheet. `edge` is its outline and `height` lifts each spot. */
function sheet(rings: number, sides: number, edge: (turn: number) => number, height: (x: number, z: number, out: number) => number) {
  const spots = [0, height(0, 0, 0), 0];
  const faces: number[] = [];
  for (let ring = 1; ring <= rings; ring++)
    for (let i = 0; i < sides; i++) {
      const turn = (i / sides) * Math.PI * 2;
      const out = ring / rings;
      const x = Math.cos(turn) * edge(turn) * out;
      const z = Math.sin(turn) * edge(turn) * out;
      spots.push(x, height(x, z, out), z);
      const here = 1 + (ring - 1) * sides + i;
      const next = 1 + (ring - 1) * sides + ((i + 1) % sides);
      if (ring === 1) faces.push(0, next, here);
      else faces.push(here - sides, next - sides, here, here, next - sides, next);
    }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(spots), 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

const turned = (outline: number[][], sides = 64) => new LatheGeometry(outline.map(([r, h]) => new Vector2(r, h)), sides);

/** Moves every point, then smooths the surface again. */
function shaped(geometry: BufferGeometry, move: (p: Vector3) => void) {
  geometry.deleteAttribute("uv");
  geometry.deleteAttribute("normal");
  const position = geometry.getAttribute("position");
  const p = new Vector3();
  for (let i = 0; i < position.count; i++) {
    move(p.fromBufferAttribute(position, i));
    position.setXYZ(i, p.x, p.y, p.z);
  }
  const smooth = mergeVertices(geometry, 1e-4);
  smooth.computeVertexNormals();
  return smooth;
}

/** Naan: a teardrop with a thick edge and bubbles that rose in the oven. */
function naanShape(seed: number) {
  const random = seeded(seed);
  const bubbles = Array.from({ length: 20 }, () => {
    const turn = random() * 6.3;
    const out = Math.sqrt(random()) * 0.82;
    return [Math.cos(turn) * out * 0.53, Math.sin(turn) * out * 0.37, 0.022 + random() * 0.045, 0.012 + random() * 0.024];
  });
  return sheet(34, 84, (t) => (0.44 + 0.09 * Math.cos(2 * t) + 0.035 * Math.cos(t) + 0.011 * Math.sin(5 * t + seed) + 0.006 * Math.sin(11 * t)), (x, z, out) => {
    let y = 0.028 + 0.03 * Math.exp(-(((out - 0.86) / 0.09) ** 2)) + 0.007 * Math.sin(x * 13 + seed) * Math.sin(z * 15);
    for (const [bx, bz, r, h] of bubbles) y += h * Math.exp(-((x - bx) ** 2 + (z - bz) ** 2) / (r * r));
    return out > 0.93 ? y * Math.sqrt(Math.max(0, 1 - ((out - 0.93) / 0.07) ** 2)) : y;
  });
}

/** Seekh kebab: mince pressed onto a skewer by hand, so finger marks stay along it. */
const kebabShape = (seed: number) =>
  shaped(new SphereGeometry(1, 26, 64), (p) => {
    const along = Math.acos(Math.min(1, Math.max(-1, p.y))) / Math.PI - 0.5;
    const turn = Math.atan2(p.z, p.x);
    const press = Math.sin(along * 34 + seed) * 0.05 + Math.sin(along * 71 + turn * 2 + seed * 3) * 0.025 + Math.sin(turn * 3 + along * 9 + seed) * 0.035;
    const r = 0.066 * Math.sqrt(1 - Math.abs(along * 2) ** 9) * (1 + press);
    p.set(along * 0.7, Math.cos(turn) * r, Math.sin(turn) * r + Math.sin(along * 4 + seed) * 0.008);
  });

const chilliShape = () =>
  shaped(new CylinderGeometry(0.003, 0.019, 0.3, 12, 18), (p) => {
    const t = p.y / 0.3 + 0.5;
    const belly = Math.min(1, 0.55 + t * 3);
    p.set(p.y, p.z * belly, p.x * belly + (t - 0.4) ** 2 * 0.12);
  });

/** Coriander: three lobes with a toothed edge, cupped a little. */
const leafShape = (seed: number) =>
  sheet(5, 54, (t) => 0.052 * (0.42 + 0.58 * Math.abs(Math.cos(1.5 * (t + Math.sin(seed) * 0.12)))) * (1 + 0.13 * Math.cos(12 * t + seed)), (x, z, out) =>
    0.006 + out * out * 0.012 * Math.sin(x * 60 + seed) + 0.01 * out * Math.cos(z * 50 + seed * 2));

const PLATE = [[0, 0], [0.31, 0], [0.33, 0.012], [0.4, 0.03], [0.49, 0.058], [0.5, 0.066], [0.495, 0.074], [0.4, 0.05], [0.34, 0.03], [0.3, 0.024], [0, 0.022]];
const BOWL = [[0, 0], [0.1, 0], [0.11, 0.012], [0.165, 0.06], [0.195, 0.125], [0.2, 0.138], [0.192, 0.143], [0.183, 0.134], [0.15, 0.07], [0, 0.03]];
const PAN = [[0, 0], [0.28, 0.005], [0.4, 0.05], [0.48, 0.13], [0.52, 0.225], [0.535, 0.235], [0.535, 0.25], [0.51, 0.25], [0.495, 0.225], [0.45, 0.12], [0, 0.05]];
const BASKET = [[0, 0], [0.42, 0], [0.49, 0.03], [0.53, 0.075], [0.545, 0.085], [0.53, 0.1], [0.47, 0.05], [0.4, 0.026], [0, 0.024]];
const GLASS = [[0.066, 0], [0.09, 0.25], [0.094, 0.253], [0.096, 0.248], [0.074, 0]];

/* ---------- Surfaces ---------- */

// Fine grain fades out where it would be smaller than a pixel, so far-away food does not shimmer.
const NEAR = (scale: string) => `float near = 1.0 - smoothstep(0.3, 1.1, length(fwidth(${scale})));`;
const bump = (height: string, depth: number) => `normal = bumped(normal, -vViewPosition, ${height}, ${depth.toFixed(4)} * near);`;

/** `size` is how much bigger than on the table the food is shown. `juice` can stain the bread. */
export function surfaces(tint: string, size = 1, juice = "") {
  const look = (roughness: number, colour: string, height: string, depth: number, rough = "", extra = {}) =>
    painted({ color: tint, roughness, ...extra }, {}, { colour, bump: bump(height, depth * size), rough });
  return {
    // Red marinade, wet with butter, black where the corners met the fire
    tikka: look(0.34, /* glsl */ `
      vec3 q = vLocal * 8.0 + vSeed; ${NEAR("q * 3.0")}
      float flesh = grain(q * vec3(1.0, 1.0, 0.5));
      float fine = grain(q * 3.2);
      float edge = smoothstep(0.2, 0.275, length(vLocal));
      float burnt = smoothstep(0.62, 0.86, grain(q * 0.55 + 5.0) + edge * 0.34 + (fine - 0.5) * 0.3);
      vec3 meat = mix(vec3(0.5, 0.055, 0.008), vec3(0.95, 0.3, 0.035), smoothstep(0.28, 0.7, flesh));
      meat = mix(meat, vec3(0.98, 0.5, 0.13), smoothstep(0.6, 0.78, grain(q * 0.9 + 12.0)) * 0.55);
      meat = mix(meat, vec3(0.16, 0.06, 0.015), smoothstep(0.76, 0.82, noise3(q * 4.5)) * 0.7 * near);
      diffuseColor.rgb *= mix(meat, vec3(0.028, 0.012, 0.008), burnt * 0.9);`,
      "flesh * 0.8 + fine * 0.25", 0.03, "roughnessFactor = mix(0.24, 0.72, burnt);"),
    // Onion and tomato cooked down until the oil parts from it
    masala: look(0.4, /* glsl */ `
      vec3 q = vPlace * 13.0; ${NEAR("q * 2.0")}
      float thick = grain(q);
      float fine = grain(q * 3.4 + 2.0);
      float rim = smoothstep(0.3, 0.47, length(vLocal.xz));
      float oil = smoothstep(0.5, 0.62, grain(vPlace * 6.0 + 9.0) + rim * 0.2 - thick * 0.12);
      vec3 sauce = mix(vec3(0.24, 0.032, 0.006), vec3(0.66, 0.16, 0.022), smoothstep(0.25, 0.72, thick * 0.65 + fine * 0.35));
      sauce = mix(sauce, vec3(0.78, 0.3, 0.07), smoothstep(0.66, 0.74, noise3(q * 2.3 + 5.0)) * 0.55);
      sauce = mix(sauce, vec3(0.06, 0.02, 0.008), smoothstep(0.74, 0.8, noise3(q * 4.7)) * 0.75 * near);
      diffuseColor.rgb *= mix(sauce, vec3(0.52, 0.09, 0.004), oil * 0.85);`,
      "(thick * 0.6 + fine * 0.4) * (1.0 - oil)", 0.045, "roughnessFactor = mix(0.46, 0.09, oil);"),
    // Chicken from the pan: pale where the sauce has slid off the top
    coated: look(0.36, /* glsl */ `
      vec3 q = vLocal * 15.0 + vSeed; ${NEAR("q * 2.0")}
      float flesh = grain(q * vec3(1.0, 1.0, 0.45));
      float fine = grain(q * 2.8);
      float bare = smoothstep(0.5, 0.75, grain(q * 0.45 + 3.0));
      vec3 sauce = mix(vec3(0.3, 0.05, 0.008), vec3(0.7, 0.2, 0.03), smoothstep(0.3, 0.7, fine * 0.5 + flesh * 0.5));
      vec3 meat = mix(vec3(0.62, 0.27, 0.075), vec3(0.86, 0.52, 0.2), flesh);
      diffuseColor.rgb *= mix(sauce, meat, bare * 0.72) * (1.0 - 0.75 * smoothstep(0.68, 0.76, noise3(q * 1.9 + 8.0)) * near);`,
      "flesh * 0.6 + fine * 0.5", 0.035, "roughnessFactor = mix(0.2, 0.5, bare);"),
    // Coarse mince, browned in stripes where it lay on the bars
    mince: look(0.5, /* glsl */ `
      vec3 q = vLocal * 30.0 + vSeed; ${NEAR("q * 1.6")}
      float crumb = grain(q);
      float fine = grain(q * 2.6);
      float seared = smoothstep(0.34, 0.72, grain(vLocal * 9.0 + vSeed) + 0.16 * sin(vLocal.x * 46.0 + vSeed));
      vec3 meat = mix(vec3(0.3, 0.08, 0.018), vec3(0.68, 0.27, 0.07), smoothstep(0.3, 0.7, crumb));
      meat = mix(meat, vec3(0.055, 0.02, 0.01), seared * 0.82);
      float bit = noise3(q * 0.9 + 14.0);
      meat = mix(meat, vec3(0.11, 0.24, 0.03), smoothstep(0.76, 0.8, bit) * 0.9);
      meat = mix(meat, vec3(0.62, 0.05, 0.015), smoothstep(0.22, 0.18, bit) * 0.8);
      diffuseColor.rgb *= meat;`,
      "crumb * 0.7 + fine * 0.4", 0.024, "roughnessFactor = mix(0.34, 0.75, crumb);"),
    // Raised spots toast first; the butter gives a soft shine
    naan: look(0.55, /* glsl */ `
      vec3 q = vLocal * 16.0 + vSeed; ${NEAR("q * 2.0")}
      float flour = grain(q);
      float fine = grain(q * 3.0);
      float high = smoothstep(0.036, 0.075, vLocal.y + (flour - 0.5) * 0.02);
      vec2 blister = cells(vLocal.xz * 12.0 + vSeed);
      float spot = smoothstep(0.38, 0.08, blister.x + (fine - 0.5) * 0.24) * step(0.4, blister.y);
      vec2 freckle = cells(vLocal.xz * 27.0 + vSeed + 4.0);
      spot = max(spot, smoothstep(0.32, 0.1, freckle.x) * step(0.72, freckle.y) * 0.85);
      vec3 bread = mix(vec3(0.72, 0.42, 0.15), vec3(0.93, 0.68, 0.36), flour);
      bread = mix(bread, vec3(0.6, 0.23, 0.045), clamp(high * 0.8 + spot * 0.6, 0.0, 0.92));
      float burnt = smoothstep(0.55, 1.0, high * 0.75 + spot * 0.62 + (fine - 0.5) * 0.7);
      bread = mix(bread, vec3(0.075, 0.03, 0.014), burnt * 0.88);
      float butter = smoothstep(0.48, 0.66, grain(vLocal * 7.0 + vSeed + 5.0));
      ${juice}
      diffuseColor.rgb *= bread;`,
      "flour * 0.6 + fine * 0.3", 0.008, "roughnessFactor = mix(0.72, 0.3, butter);"),
    // Glazed clay with a hand-painted border
    glaze: look(0.2, /* glsl */ `
      vec3 q = vLocal * 40.0 + vSeed; ${NEAR("q")}
      float out1 = length(vLocal.xz) + (grain(vLocal * 14.0 + vSeed) - 0.5) * 0.006;
      float turn1 = atan(vLocal.z, vLocal.x) / 6.28318 * 40.0;
      float line = smoothstep(0.006, 0.003, abs(out1 - 0.482)) + smoothstep(0.004, 0.002, abs(out1 - 0.392));
      vec2 petal = vec2((fract(turn1) - 0.5) * 0.075, out1 - 0.436);
      line += smoothstep(1.0, 0.75, length(petal / vec2(0.012, 0.026)));
      float brush = 0.65 + 0.35 * grain(q * 0.6);
      vec3 clay = vec3(0.86, 0.8, 0.68) * (0.92 + 0.12 * grain(q * 0.2));
      clay = mix(clay, vec3(0.3, 0.18, 0.09), smoothstep(0.88, 0.92, noise3(q * 2.6)) * 0.4 * near);
      diffuseColor.rgb *= mix(clay, vec3(0.5, 0.06, 0.025), clamp(line, 0.0, 1.0) * brush);`,
      "grain(q * 0.2)", 0.006),
    // Black iron, dented by the hammer
    iron: look(0.42, /* glsl */ `
      vec3 q = vLocal * 22.0; ${NEAR("q")}
      vec2 dent = cells(vec2(atan(vLocal.z, vLocal.x) * 7.0, length(vLocal.xz) * 16.0 + vLocal.y * 12.0));
      float worn = grain(q * 0.6);
      diffuseColor.rgb *= mix(vec3(0.045, 0.036, 0.034), vec3(0.17, 0.13, 0.115), worn * 0.7 + smoothstep(0.5, 0.53, length(vLocal.xz)) * 0.4);`,
      "dent.x + worn * 0.2", 0.012, "", { metalness: 0.7 }),
    // Coiled straw, the tray that keeps bread warm
    straw: look(0.85, /* glsl */ `
      float out1 = length(vLocal.xz);
      float coil = out1 * 34.0;
      float stitch = atan(vLocal.z, vLocal.x) * floor(coil + 2.0) * 1.9 + floor(coil) * 1.7;
      ${NEAR("vec2(coil, stitch) * 0.7")}
      float round1 = sin(fract(coil) * 3.14159);
      float cord = 0.5 + 0.5 * sin(stitch * 2.0);
      float band = floor(coil);
      vec3 dye = band == 15.0 || band == 17.0 ? vec3(0.5, 0.05, 0.03) : band == 16.0 ? vec3(0.03, 0.22, 0.2) : vec3(0.66, 0.42, 0.16);
      diffuseColor.rgb *= dye * mix(0.75, (0.35 + 0.65 * round1) * (0.75 + 0.35 * cord), near);`,
      "round1 * 0.7 + cord * 0.4", 0.02),
    // Yoghurt and chutney, stirred with a spoon
    dip: look(0.24, /* glsl */ `
      vec3 q = vLocal * 34.0 + vSeed; ${NEAR("q * 2.0")}
      float thick = grain(q * 0.7);
      float fine = grain(q * 2.4);
      float green = step(diffuseColor.r * 1.15, diffuseColor.g);
      vec3 speck = mix(vec3(0.3, 0.1, 0.04), vec3(0.3, 0.42, 0.08), green);
      diffuseColor.rgb *= 0.86 + 0.2 * thick - green * 0.35 * fine;
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.15 + speck * 0.6, smoothstep(0.84, 0.88, noise3(q * 2.2)) * near * 0.8);`,
      "thick * 0.6 + fine * 0.1", 0.006),
    leaf: look(0.48, /* glsl */ `
      vec3 q = vLocal * 90.0 + vSeed; ${NEAR("q")}
      float turn1 = atan(vLocal.z, vLocal.x);
      float vein = smoothstep(0.86, 1.0, abs(cos(turn1 * 3.0))) * smoothstep(0.004, 0.02, length(vLocal.xz));
      diffuseColor.rgb *= mix(0.7, 1.15, grain(q * 0.5)) * (1.0 + vein * 0.55 * near);`,
      "vein + grain(q)", 0.003, "", { side: DoubleSide }),
    onion: look(0.28, /* glsl */ `
      vec3 q = vLocal * 60.0 + vSeed; ${NEAR("q")}
      float skin = smoothstep(0.35, 0.95, (length(vLocal.xz) - 0.1) / 0.013 + (grain(q * 0.3) - 0.5) * 0.7);
      diffuseColor.rgb *= mix(vec3(0.9, 0.76, 0.8), vec3(0.36, 0.035, 0.17), skin);`,
      "grain(q)", 0.002),
    lemon: look(0.26, /* glsl */ `
      vec3 q = vLocal * 70.0 + vSeed; ${NEAR("q")}
      float out1 = length(vLocal.xz) / 0.1;
      float part = abs(fract(atan(vLocal.z, vLocal.x) / 6.28318 * 9.0) - 0.5) * out1;
      float pulp = smoothstep(0.86, 0.8, out1) * smoothstep(0.1, 0.17, out1) * smoothstep(0.47 * out1, 0.47 * out1 - 0.06, part);
      vec3 fruit = mix(vec3(0.86, 0.62, 0.05), vec3(0.95, 0.78, 0.2), grain(vec3(vLocal.xz * 55.0, vSeed)));
      vec3 peel = mix(vec3(0.94, 0.88, 0.62), vec3(0.86, 0.52, 0.02), smoothstep(0.92, 0.96, out1));
      diffuseColor.rgb *= mix(peel, fruit, pulp);`,
      "pulp * 0.4", 0.0015),
    chilli: look(0.2, /* glsl */ `
      vec3 q = vLocal * 40.0 + vSeed; ${NEAR("q")}
      diffuseColor.rgb *= mix(vec3(0.05, 0.2, 0.015), vec3(0.14, 0.36, 0.03), grain(q * 0.35)) * mix(1.0, 0.5, smoothstep(-0.125, -0.14, vLocal.x));`,
      "grain(q * vec3(0.3, 1.0, 1.0))", 0.002),
    plain: new MeshStandardMaterial({ color: tint, roughness: 0.42 }),
    steel: new MeshStandardMaterial({ color: tint, roughness: 0.3, metalness: 0.9 }),
    glass: new MeshStandardMaterial({ color: "#ffffff", roughness: 0.06, transparent: true, opacity: 0.3, depthWrite: false }),
    // Shade where a dish meets the cloth
    shade: new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      vertexShader: "varying vec2 at; void main() { at = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }",
      fragmentShader: "varying vec2 at; void main() { float a = smoothstep(1.0, 0.62, length(at)); gl_FragColor = vec4(0.09, 0.02, 0.01, a * a * 0.62); }",
    }),
  } satisfies Record<string, Material>;
}

type Surface = keyof ReturnType<typeof surfaces>;

const SHAPES: Record<string, [Surface, () => BufferGeometry]> = {
  tikka0: ["tikka", () => chunk(0.205, 7, 3, 0.15, 3)],
  tikka1: ["tikka", () => chunk(0.205, 7, 3.4, 0.14, 8)],
  tikka2: ["tikka", () => chunk(0.205, 7, 2.8, 0.17, 13)],
  piece0: ["coated", () => chunk(0.1, 7, 2.9, 0.15, 4)],
  piece1: ["coated", () => chunk(0.1, 7, 3.4, 0.19, 11)],
  leg: ["coated", () => turned([[0, -0.13], [0.045, -0.125], [0.078, -0.09], [0.086, -0.045], [0.074, 0.01], [0.045, 0.07], [0.024, 0.115], [0, 0.12]], 28).rotateZ(Math.PI / 2)],
  bone: ["plain", () => turned([[0, 0.09], [0.012, 0.1], [0.011, 0.17], [0.02, 0.185], [0.018, 0.2], [0, 0.205]], 14).rotateZ(Math.PI / 2)],
  sauce: ["masala", () => sheet(30, 80, () => 0.475, (x, z) => 0.012 * Math.sin(x * 19 + 1) * Math.sin(z * 17) + 0.008 * Math.sin(x * 37 + z * 29))],
  kebab0: ["mince", () => kebabShape(1)],
  kebab1: ["mince", () => kebabShape(4.3)],
  naan0: ["naan", () => naanShape(3)],
  naan1: ["naan", () => naanShape(12)],
  naan2: ["naan", () => naanShape(29)],
  plate: ["glaze", () => turned(PLATE)],
  bowl: ["glaze", () => turned(BOWL, 48)],
  pan: ["iron", () => turned(PAN)],
  handle: ["iron", () => new TorusGeometry(0.1, 0.019, 12, 32).rotateX(Math.PI / 2)],
  basket: ["straw", () => turned(BASKET)],
  dip: ["dip", () => sheet(22, 56, () => 0.176, (x, z, out) => 0.0075 * Math.sin(out * 17 - Math.atan2(z, x)) * (1 - out * 0.5) * Math.min(1, out * 4))],
  leaf0: ["leaf", () => leafShape(1)],
  leaf1: ["leaf", () => leafShape(5)],
  onion: ["onion", () => shaped(new TorusGeometry(0.1, 0.013, 10, 56).rotateX(Math.PI / 2), (p) => { p.y = p.y * 1.5 + Math.sin(Math.atan2(p.z, p.x) * 2) * 0.006; })],
  lemon: ["lemon", () => new CylinderGeometry(0.1, 0.1, 0.022, 48)],
  chilli: ["chilli", chilliShape],
  ginger: ["plain", () => shaped(new BoxGeometry(0.13, 0.009, 0.011, 6, 1, 1), (p) => { p.y += p.x * p.x * -2.2; })],
  rod: ["steel", () => new BoxGeometry(1.08, 0.008, 0.02)],
  tumbler: ["glass", () => turned(GLASS, 40)],
  drink: ["dip", () => new CylinderGeometry(0.086, 0.066, 0.21, 36).translate(0, 0.11, 0)],
  shade: ["shade", () => new PlaneGeometry(2, 2).rotateX(-Math.PI / 2)],
};

/** Collects pieces of food, then makes one mesh for each kind. */
export class Spread {
  /** Where the current dish stands. Pieces are placed relative to it. */
  readonly base = new Matrix4();
  private pools = new Map<string, { matrix: Matrix4; colour?: string }[]>();
  private turning = new Quaternion();

  dish([x, y, z]: Place, turn = 0, size = 1) {
    this.base.compose(new Vector3(x, y, z), this.turning.setFromEuler(new Euler(0, turn, 0)), new Vector3(size, size, size));
  }

  put(name: string, at: Place, { turn = [0, 0, 0], size = 1, colour }: Put = {}) {
    const scale = typeof size === "number" ? new Vector3(size, size, size) : new Vector3(...size);
    const matrix = new Matrix4().compose(new Vector3(...at), this.turning.setFromEuler(new Euler(...turn)), scale).premultiply(this.base);
    const pool = this.pools.get(name) ?? [];
    pool.push({ matrix, colour });
    this.pools.set(name, pool);
  }

  async build(materials: ReturnType<typeof surfaces>, rest: () => Promise<void>) {
    const group = new Group();
    const colour = new Color();
    for (const [name, items] of this.pools) {
      await rest();
      const [surface, shape] = SHAPES[name];
      const mesh = new InstancedMesh(shape(), materials[surface], items.length);
      items.forEach((item, i) => {
        mesh.setMatrixAt(i, item.matrix);
        if (item.colour) mesh.setColorAt(i, colour.set(item.colour));
      });
      mesh.castShadow = mesh.receiveShadow = surface !== "shade" && surface !== "glass";
      group.add(mesh);
    }
    return group;
  }
}

/* ---------- Dishes ---------- */

export const LEAVES = ["#4c8a22", "#3a7319", "#69a332"];

/** Lays the table. The middle stays clear, because a headline is written there. `rest` spreads the work out. */
export async function layTable([x, y, z]: Place, night: boolean, rest: () => Promise<void>) {
  const random = seeded(19);
  const between = (a: number, b: number) => a + random() * (b - a);
  const spread = new Spread();
  const { base } = spread;
  const dish = (at: Place, turn: number) => spread.dish(at, turn);
  const put = (...piece: Parameters<Spread["put"]>) => spread.put(...piece);
  const shade = (r: number) => put("shade", [0, 0.004, 0], { size: r * 1.32 });
  const leaves = (count: number, spread: number, height: number, [cx, cz] = [0, 0]) => {
    for (let i = 0; i < count; i++) {
      const turn = between(0, 6.3);
      const out = spread * Math.sqrt(random());
      put(`leaf${i % 2}`, [cx + Math.cos(turn) * out, height + between(0, 0.02), cz + Math.sin(turn) * out], {
        turn: [between(-0.4, 0.4), between(0, 6.3), between(-0.4, 0.4)], size: between(0.65, 1.15), colour: LEAVES[i % 3],
      });
    }
  };

  function tikka(at: Place) {
    dish(at, between(-0.12, 0.12));
    shade(0.5);
    put("plate", [0, 0, 0], { turn: [0, between(0, 6), 0] });
    for (let s = 0; s < 3; s++) {
      const line = (s - 1) * 0.178 - 0.03;
      const lean = between(-0.05, 0.05);
      put("rod", [0.03, 0.118, line], { turn: [0, lean, 0], colour: "#d8d2c6" });
      for (let i = 0; i < 5; i++) {
        const along = -0.3 + i * 0.146;
        put(`tikka${(i + s) % 3}`, [along, 0.115 + between(-0.006, 0.01), line - along * lean + between(-0.01, 0.01)], {
          turn: [(i * 2 + s) * 1.57 + between(-0.35, 0.35), between(-0.3, 0.3), between(-0.25, 0.25)],
          size: [between(0.38, 0.43), between(0.38, 0.46), between(0.4, 0.47)],
        });
      }
    }
    for (let i = 0; i < 3; i++) put("onion", [-0.12 + i * 0.075, 0.05 + i * 0.014, 0.315 - i * 0.02], { turn: [between(-0.2, 0.2), i, between(-0.15, 0.15)], size: 0.95 - i * 0.16 });
    put("lemon", [0.2, 0.062, 0.32], { turn: [0.16, 0.4, 0.1], size: 0.92 });
    put("lemon", [0.3, 0.078, 0.24], { turn: [0.1, 1.2, -0.2], size: 0.86 });
    leaves(9, 0.26, 0.2);
    leaves(5, 0.1, 0.08, [-0.27, 0.27]);
  }

  function karahi(at: Place, size = 1) {
    dish(at, between(-0.25, 0.25));
    base.scale(new Vector3(size, size, size));
    shade(0.5);
    put("pan", [0, 0, 0]);
    for (const side of [-1, 1]) put("handle", [side * 0.6, 0.225, 0], { turn: [0, 0, side * 0.25] });
    put("sauce", [0, 0.165, 0], { turn: [0, between(0, 6), 0] });
    for (let i = 0; i < 15; i++) {
      const turn = i * 2.4 + 0.5;
      const out = 0.37 * Math.sqrt((i + 0.5) / 15);
      put(`piece${i % 2}`, [Math.cos(turn) * out, 0.175 + between(0, 0.025), Math.sin(turn) * out], {
        turn: [between(-0.6, 0.6), between(0, 6.3), between(-0.6, 0.6)], size: [between(0.75, 1.25), between(0.5, 0.75), between(0.6, 0.95)],
      });
    }
    for (const [lx, lz, turn] of [[0.17, 0.14, 0.7], [-0.2, -0.08, 3.6]]) {
      const way: Put = { turn: [0, turn, 0.08], size: 1.12 };
      put("leg", [lx, 0.222, lz], way);
      put("bone", [lx, 0.222, lz], { ...way, colour: "#ecd9b4" });
    }
    for (let i = 0; i < 14; i++) {
      const turn = between(0, 6.3);
      const out = 0.24 * Math.sqrt(random());
      put("ginger", [Math.cos(turn) * out, 0.285 + between(0, 0.02), Math.sin(turn) * out], { turn: [0, between(0, 6.3), between(-0.25, 0.25)], size: between(0.7, 1.05), colour: "#f3dc93" });
    }
    put("chilli", [-0.09, 0.275, 0.2], { turn: [0, 0.5, 0.05] });
    put("chilli", [0.13, 0.28, -0.17], { turn: [0, 2.5, -0.05], size: 0.9 });
    leaves(17, 0.33, 0.265);
  }

  function naan(at: Place) {
    dish(at, between(-0.2, 0.2));
    shade(0.54);
    put("basket", [0, 0, 0]);
    for (let i = 0; i < 4; i++)
      put(`naan${i % 3}`, [between(-0.04, 0.04), 0.035 + i * 0.044, between(-0.04, 0.04)], {
        turn: [between(-0.03, 0.03), 0.95 - i * 0.42 + (i % 2) * 2.7, between(-0.03, 0.03)], size: 0.98 - i * 0.02,
      });
    leaves(5, 0.2, 0.235);
  }

  function kebabs(at: Place) {
    dish(at, between(0.3, 0.6));
    shade(0.5);
    put("plate", [0, 0, 0], { colour: "#4b5f63" });
    for (let i = 0; i < 4; i++)
      put(`kebab${i % 2}`, [between(-0.02, 0.02), 0.088, -0.21 + i * 0.138], { turn: [i * 1.9, between(-0.05, 0.05), 0], size: [between(0.96, 1.04), 1, 1] });
    put("kebab0", [0.01, 0.2, -0.06], { turn: [2.2, 0.13, 0] });
    for (let i = 0; i < 4; i++) put("onion", [-0.17 + i * 0.085, 0.052 + (i % 2) * 0.018, 0.335 - (i % 2) * 0.03], { turn: [between(-0.25, 0.25), i, between(-0.2, 0.2)], size: 0.98 - i * 0.13 });
    put("lemon", [0.24, 0.07, 0.3], { turn: [0.2, 0.3, -0.1], size: 0.86 });
    put("chilli", [-0.02, 0.17, 0.13], { turn: [0, 0.25, 0] });
    leaves(9, 0.25, 0.17);
  }

  function bowl(at: Place, green: boolean) {
    dish(at, between(0, 6));
    shade(0.18);
    put("bowl", [0, 0, 0]);
    put("dip", [0, 0.108, 0], { colour: green ? "#6d9a35" : "#fbf4e4" });
    leaves(green ? 2 : 4, 0.07, 0.115);
    if (green) put("onion", [0.03, 0.12, 0.02], { size: 0.5 });
  }

  function glass(at: Place, tea: boolean) {
    dish(at, between(0, 6));
    shade(0.095);
    put("drink", [0, 0, 0], { colour: tea ? "#b9713a" : "#fbecca" });
    put("tumbler", [0, 0, 0]);
    if (!tea) leaves(1, 0.03, 0.218);
  }

  const back = z - 1.28;
  const front = z + 1.3;
  const courses = [karahi, naan, tikka, kebabs];
  for (let i = -4; i <= 4; i++) {
    const at = x + i * 1.24;
    courses[(i + 8) % 4]([at, y, back + (i % 2) * 0.06]);
    courses[(i + 6) % 4]([at + 0.1, y, front - (i % 2) * 0.05]);
    bowl([at + 0.62, y, back + 0.4], i % 2 === 0);
    glass([at + 0.62, y, back - 0.4], i % 2 === 0);
    glass([at + 0.72, y, front + 0.36], i % 2 !== 0);
  }
  for (const side of [-1, 1]) {
    karahi([x + side * 3.75, y, z], 1.2);
    naan([x + side * 5.1, y, z]);
    bowl([x + side * 2.8, y, z - 0.1], false);
  }

  return spread.build(surfaces(night ? "#a9a3c4" : "#ffffff"), rest);
}
