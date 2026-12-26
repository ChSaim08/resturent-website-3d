import {
  BoxGeometry, type BufferGeometry, Color, CylinderGeometry, DataTexture, DataUtils, Group, HalfFloatType, IcosahedronGeometry, InstancedMesh, LinearFilter,
  Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, type MeshPhysicalMaterialParameters, MeshStandardMaterial, PlaneGeometry, Quaternion, RedFormat, RepeatWrapping, RGFormat, ShaderMaterial,
  TorusGeometry, Vector3, type Material,
} from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { seeded } from "./textures";

/** The charcoal tray: half its length and half its width. */
export const TRAY = { x: 6, z: 1.15, coals: 0.55, bars: 1.02 };

const NOISE = /* glsl */ `
  float hash3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  // Each spot of the picture holds two neighbouring layers, so one look-up replaces eight calculations.
  uniform sampler2D noiseMap;
  float noise3(vec3 x) {
    vec3 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    vec2 layers = textureLod(noiseMap, (i.xy + vec2(37.0, 17.0) * i.z + f.xy + 0.5) / 256.0, 0.0).rg;
    return mix(layers.x, layers.y, f.z);
  }
  float grain(vec3 p) { return noise3(p) * 0.55 + noise3(p * 2.3 + 7.1) * 0.3 + noise3(p * 5.1 + 3.7) * 0.15; }
  // Distance to the nearest of many scattered points, and that point's own number.
  vec2 cells(vec2 p) {
    vec2 i = floor(p), best = vec2(9.0, 0.0);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 c = i + vec2(x, y);
      vec2 at = c + 0.15 + 0.7 * vec2(hash3(vec3(c, 1.7)), hash3(vec3(c, 5.3)));
      float d = length(p - at);
      if (d < best.x) best = vec2(d, hash3(vec3(c, 9.1)));
    }
    return best;
  }
  // How close a point is to the crack between two scattered points: 0 on the crack.
  float gap2(vec2 p) {
    vec2 i = floor(p); float a = 9.0, b = 9.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 c = i + vec2(x, y);
      float d = length(p - c - 0.1 - 0.8 * vec2(hash3(vec3(c, 2.7)), hash3(vec3(c, 6.3))));
      if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    return b - a;
  }
  // Which way the flat piece under this pixel faces. Never zero, because one broken pixel would spread through the glow.
  vec3 facing(vec3 at) {
    vec3 way = cross(dFdx(at) * 100.0, dFdy(at) * 100.0);
    float long1 = length(way);
    return long1 > 1e-9 ? way / long1 : vec3(0.0, 1.0, 0.0);
  }
  // Tilts the surface by a height, so tiny bumps catch the light.
  vec3 bumped(vec3 n, vec3 at, float h, float depth) {
    vec3 dx = dFdx(at), dy = dFdy(at);
    vec3 a = cross(dy, n), b = cross(n, dx);
    float d = dot(dx, a);
    vec3 g = sign(d) * (dFdx(h) * a + dFdy(h) * b) * depth;
    vec3 tilted = abs(d) * n - g;
    float long1 = length(tilted);
    return long1 > 1e-12 ? tilted / long1 : n;
  }
`;

let noiseMap: DataTexture | undefined;

/** Random dots, softly blended. The second channel is the layer above the first. */
function noise() {
  if (noiseMap) return noiseMap;
  const size = 256;
  const random = seeded(83);
  const dots = Float32Array.from({ length: size * size }, random);
  const data = new Uint16Array(size * size * 2);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      data[(y * size + x) * 2] = DataUtils.toHalfFloat(dots[y * size + x]);
      data[(y * size + x) * 2 + 1] = DataUtils.toHalfFloat(dots[((y + 17) % size) * size + ((x + 37) % size)]);
    }
  noiseMap = new DataTexture(data, size, size, RGFormat, HalfFloatType);
  noiseMap.wrapS = noiseMap.wrapT = RepeatWrapping;
  noiseMap.minFilter = noiseMap.magFilter = LinearFilter;
  noiseMap.needsUpdate = true;
  return noiseMap;
}

type Uniforms = Record<string, { value: number }>;

type Paint = { colour: string; bump: string; glow?: string; rough?: string; finish?: string };

/**
 * A material whose colour, bumps, shine and inner glow are painted by a few lines of shader.
 * With a clear coat it becomes a physical material: the coat stays smooth over the bumps, like glaze or syrup.
 */
export function painted(options: MeshPhysicalMaterialParameters, uniforms: Uniforms, paint: Paint) {
  const material = options.clearcoat ? new MeshPhysicalMaterial(options) : new MeshStandardMaterial(options);
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, { noiseMap: { value: noise() } });
    const declared = `varying vec3 vLocal; varying vec3 vPlace; varying float vSeed;\n${Object.keys(uniforms).map((name) => `uniform float ${name};`).join("\n")}\n`;
    shader.vertexShader = declared + shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      vLocal = position;
      vec4 placed = vec4(position, 1.0);
      vSeed = 0.0;
      #ifdef USE_INSTANCING
        placed = instanceMatrix * placed;
        vSeed = fract(float(gl_InstanceID) * 0.618) * 31.0;
      #endif
      vPlace = (modelMatrix * placed).xyz;`,
    );
    shader.fragmentShader = declared + shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${NOISE}`)
      .replace("#include <color_fragment>", `#include <color_fragment>\n${paint.colour}`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>\n${paint.rough ?? ""}`)
      .replace("#include <opaque_fragment>", `${paint.finish ?? ""}\n#include <opaque_fragment>`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${paint.bump}`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n${paint.glow ?? ""}`);
  };
  // Lets a closed scene go. Scenes still running load the picture again by themselves.
  material.addEventListener("dispose", () => noiseMap?.dispose());
  material.customProgramCacheKey = () => Object.values(paint).join("|");
  return material;
}

/** A rounded lump. `square` pushes it towards a cube, `rough` makes it uneven. */
export function chunk(r: number, detail: number, square: number, rough: number, seed: number) {
  const geometry: BufferGeometry = new IcosahedronGeometry(1, detail);
  geometry.deleteAttribute("uv");
  geometry.deleteAttribute("normal");
  const position = geometry.getAttribute("position");
  const p = new Vector3();
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i);
    const cube = Math.pow(Math.abs(p.x) ** square + Math.abs(p.y) ** square + Math.abs(p.z) ** square, -1 / square);
    const wave = Math.sin(p.x * 3.3 + seed) * Math.sin(p.y * 2.9 + seed * 1.9) + Math.sin(p.z * 4.1 + seed * 2.7) * Math.sin(p.x * 5.3 + seed) * 0.6;
    p.multiplyScalar(cube * (1 + wave * rough) * r);
    position.setXYZ(i, p.x, p.y, p.z);
  }
  const smooth = mergeVertices(geometry, 1e-4);
  smooth.computeVertexNormals();
  return smooth;
}

/** A broken lump of charcoal: flat faces and hard corners, as if split with a hammer. */
function lump(r: number, detail: number, seed: number) {
  const random = seeded(seed);
  const cuts = Array.from({ length: 15 }, () => {
    const y = random() * 2 - 1;
    const turn = random() * Math.PI * 2;
    const flat = Math.sqrt(1 - y * y);
    return { way: new Vector3(Math.cos(turn) * flat, y, Math.sin(turn) * flat), deep: 0.66 + random() * 0.34 };
  });
  const geometry: BufferGeometry = new IcosahedronGeometry(1, detail);
  geometry.deleteAttribute("uv");
  geometry.deleteAttribute("normal");
  const position = geometry.getAttribute("position");
  const p = new Vector3();
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i).normalize();
    let near = 1.25;
    for (const { way, deep } of cuts) {
      const facing = p.dot(way);
      if (facing > 0.1) near = Math.min(near, deep / facing);
    }
    const chip = 1 + Math.sin(p.x * 9 + seed) * Math.sin(p.y * 11 + seed) * Math.sin(p.z * 10) * 0.035;
    p.multiplyScalar(near * chip * r);
    position.setXYZ(i, p.x, p.y, p.z);
  }
  const smooth = mergeVertices(geometry, 1e-4);
  smooth.computeVertexNormals();
  return smooth;
}

/** Chicken: `cook` goes from wet red marinade to charred, with fat shining on it. */
const chicken = (cook: { value: number }) => painted({ color: "#ffffff", roughness: 0.34 }, { cook }, {
  colour: /* glsl */ `
    vec3 q = vLocal * 9.0 + vSeed;
    // Meat pulls apart along its fibres
    float fibre = grain(q * vec3(0.8, 2.6, 0.9) + noise3(q * 0.7) * 1.4);
    float fine = grain(q * 3.4);
    float edge = smoothstep(0.2, 0.29, length(vLocal));
    float patch1 = grain(q * 0.5 + 5.0);
    float burnt = smoothstep(0.6, 0.76, patch1 * 0.75 + edge * 0.42 + (fine - 0.5) * 0.4) * cook;
    vec3 raw = mix(vec3(0.5, 0.06, 0.012), vec3(0.88, 0.22, 0.05), fibre);
    raw = mix(raw, vec3(0.9, 0.42, 0.2), smoothstep(0.58, 0.74, grain(q * 0.8 + 2.0)) * 0.5);
    vec3 done = mix(vec3(0.56, 0.075, 0.008), vec3(0.92, 0.25, 0.025), smoothstep(0.26, 0.7, fibre * 0.7 + fine * 0.3));
    done = mix(done, vec3(0.98, 0.55, 0.17), smoothstep(0.56, 0.76, grain(q * 0.85 + 12.0)) * 0.6);
    vec3 meat = mix(raw, done, cook);
    // A brown halo around each burn, then black
    meat = mix(meat, vec3(0.17, 0.045, 0.01), smoothstep(0.47, 0.7, patch1 * 0.75 + edge * 0.42 + (fine - 0.5) * 0.4) * cook * 0.7);
    meat = mix(meat, vec3(0.016, 0.01, 0.009), burnt * 0.94);
    float spice = noise3(q * 10.0 + 3.0);
    meat = mix(meat, vec3(0.1, 0.035, 0.01), smoothstep(0.8, 0.87, spice) * 0.6);
    meat = mix(meat, vec3(0.16, 0.26, 0.04), smoothstep(0.12, 0.09, spice) * 0.6);
    diffuseColor.rgb *= meat;
    float wet = smoothstep(0.4, 0.62, grain(q * 1.1 + 21.0)) * (1.0 - burnt);`,
  bump: "normal = bumped(normal, -vViewPosition, fibre * 0.75 + fine * 0.1 + burnt * 0.1, 0.05); roughnessFactor = mix(mix(0.5, 0.17, wet), 0.9, burnt);",
});

export type Grill = ReturnType<typeof buildGrill>;

export function buildGrill() {
  const random = seeded(61);
  const between = (a: number, b: number) => a + random() * (b - a);
  const group = new Group();
  const matrix = new Matrix4();
  const turn = new Quaternion();
  const place = new Vector3();
  const size = new Vector3();
  const tilt = (x: number, y: number, z: number) => turn.set(x, y, z, 1).normalize();

  /* ---- Coals: `spread` is how far the fire has travelled, `ash` how grey they have turned ---- */
  const fire = { spread: { value: 0 }, ash: { value: 0 }, time: { value: 0 } };
  const coal = painted({ color: "#ffffff", roughness: 0.8 }, fire, {
    colour: /* glsl */ `
      vec3 face = abs(facing(vLocal));
      vec3 out1 = facing(vPlace);
      out1 *= sign(dot(out1, cameraPosition - vPlace));
      vec2 side = face.x > max(face.y, face.z) ? vLocal.yz : face.y > face.z ? vLocal.xz : vLocal.xy;
      vec3 q = vLocal * 6.0 + vSeed;
      float soft = grain(q);
      float fine = grain(q * 5.0);
      // Wood grain, and the small square splits charcoal gets as it burns
      float line = noise3(vec3(vLocal.x * 5.0, vLocal.y * 48.0 + soft * 6.0, vLocal.z * 48.0 + vSeed));
      float split1 = gap2(side * vec2(5.5, 4.0) + vSeed + (soft - 0.5) * 1.6);
      float crack = smoothstep(0.16, 0.0, split1) * smoothstep(0.42, 0.6, grain(q * 0.8 + 17.0));

      float lit = smoothstep(0.0, 1.6, spread - abs(vPlace.x + 1.4) - grain(vPlace * 1.7) * 2.2);
      float up = smoothstep(-0.12, 0.5, vPlace.y - ${(TRAY.coals - 0.22).toFixed(2)});
      float corner = smoothstep(0.2, 0.3, length(vLocal));
      float powder = grain(q * 1.3 + 4.0);
      float dust = smoothstep(0.58, 0.84, powder * 0.75 + max(out1.y, 0.0) * 0.4 + corner * 0.16 + (fine - 0.5) * 0.3) * (0.25 + 0.75 * ash) * lit;
      vec3 black = mix(vec3(0.002), vec3(0.021, 0.02, 0.022), soft * 0.5 + line * 0.5);
      vec3 grey = mix(vec3(0.15, 0.145, 0.15), vec3(0.5, 0.49, 0.5), fine * 0.6 + powder * 0.4);
      diffuseColor.rgb *= mix(black * (1.0 - crack * 0.7), grey, dust * 0.88);`,
    bump: "normal = bumped(normal, -vViewPosition, soft * 0.55 + line * 0.24 + fine * 0.1 - crack * 0.2, 0.06); roughnessFactor = mix(0.62 + soft * 0.3, 1.0, dust);",
    glow: /* glsl */ `
      float breath = 0.86 + 0.14 * sin(time * 1.3 + vSeed * 2.0 + vPlace.x) * sin(time * 0.8 + vPlace.z * 3.0);
      // Hottest low down between the lumps, on sides that face each other, and inside the splits
      float heat = (1.0 - up) * 0.95 + (1.0 - max(out1.y, 0.0)) * 0.16 + (grain(q * 0.32 + 11.0) - 0.5) * 2.0 - 0.27;
      heat += crack * smoothstep(0.1, 0.45, heat) * 0.18;
      heat = clamp(heat * 1.12, 0.0, 1.0) * lit * breath;
      // Flakes of ash and soot sit on the glow
      heat *= mix(mix(0.45, 1.0, smoothstep(0.3, 0.62, line * 0.45 + soft * 0.55)), 1.0, heat) * (1.0 - dust * 0.6);
      totalEmissiveRadiance += vec3(2.3 * pow(heat, 1.4), 0.95 * pow(heat, 2.6), 0.26 * pow(heat, 5.0));`,
  });
  const kinds = [0, 1, 2, 3].map((i) => lump(0.29, 6, i * 7 + 2));
  const each = 105;
  for (const geometry of kinds) {
    const pile = new InstancedMesh(geometry, coal, each);
    for (let i = 0; i < each; i++) {
      // Big lumps, and broken bits that fall between them
      const s = i % 4 === 3 ? between(0.3, 0.55) : between(0.72, 1.12);
      const layer = i % 3;
      place.set(between(-TRAY.x + 0.4, TRAY.x - 0.4), TRAY.coals - 0.35 + layer * 0.205 + between(-0.05, 0.06), between(-TRAY.z + 0.46, TRAY.z - 0.46));
      pile.setMatrixAt(i, matrix.compose(place, tilt(between(-0.35, 0.35), between(-0.75, 0.75), between(-0.3, 0.3)), size.set(s * between(1.15, 2), s * between(0.66, 0.9), s * between(0.75, 1))));
    }
    group.add(pile);
  }
  const bed = new Mesh(new PlaneGeometry(TRAY.x * 2, TRAY.z * 2).rotateX(-Math.PI / 2).translate(0, 0.16, 0), coal);
  group.add(bed);

  /* ---- The steel tray ---- */
  const steel = painted({ color: "#3d3537", roughness: 0.6, metalness: 0.3 }, fire, {
    colour: /* glsl */ `
      float worn = grain(vPlace * vec3(1.4, 5.0, 5.0));
      float rust = smoothstep(0.5, 0.7, grain(vPlace * vec3(2.2, 6.0, 6.0) + 8.0));
      float scratch = smoothstep(0.74, 0.8, noise3(vPlace * vec3(5.0, 60.0, 60.0)));
      diffuseColor.rgb *= mix(vec3(0.3 + worn * 0.9), vec3(0.85, 0.36, 0.17) * (0.5 + worn), rust * 0.75) + scratch * 0.35;`,
    bump: "normal = bumped(normal, -vViewPosition, worn + rust * 0.2, 0.05); roughnessFactor = mix(0.42, 0.9, rust);",
    // The fire shines on the inner wall and on the underside of the lip
    glow: /* glsl */ `
      float warm = smoothstep(0.0, 2.0, spread - abs(vPlace.x + 1.4) - 1.0);
      float inner = smoothstep(${(TRAY.z + 0.01).toFixed(2)}, ${(TRAY.z - 0.09).toFixed(2)}, abs(vPlace.z)) * step(abs(vPlace.x), ${TRAY.x.toFixed(1)});
      totalEmissiveRadiance += vec3(0.42, 0.075, 0.01) * warm * inner * (0.45 + worn * 0.8) * smoothstep(0.95, 0.35, vPlace.y);`,
  });
  const solid = (geometry: BufferGeometry, material: Material, x: number, y: number, z: number) => {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  for (const side of [-1, 1]) {
    solid(new BoxGeometry(TRAY.x * 2 + 0.2, 1.15, 0.08), steel, 0, 0.36, side * TRAY.z);
    solid(new BoxGeometry(TRAY.x * 2 + 0.34, 0.07, 0.24), steel, 0, 0.93, side * (TRAY.z + 0.04));
    solid(new BoxGeometry(0.08, 1.15, TRAY.z * 2), steel, side * (TRAY.x + 0.06), 0.36, 0);
  }
  // Air holes along the front, which show the fire inside
  const holes = 25;
  const vents = new InstancedMesh(new CylinderGeometry(0.075, 0.075, 0.02, 20).rotateX(Math.PI / 2), new MeshBasicMaterial(), holes);
  const ventX = (i: number) => -TRAY.x + 0.35 + (i * (TRAY.x * 2 - 0.7)) / (holes - 1);
  for (let i = 0; i < holes; i++) vents.setMatrixAt(i, matrix.makeTranslation(ventX(i), 0.3, TRAY.z + 0.045));
  group.add(vents);

  const pieces = [0, 1, 2, 3, 4].map((i) => chunk(0.2, 11, 2.5 + (i % 3) * 0.45, 0.2 + (i % 2) * 0.05, i * 5 + 3));
  const rod = new MeshStandardMaterial({ color: "#a9a6a6", roughness: 0.36, metalness: 0.92 });
  const PER = 5;

  /** One skewer lying along z, with its handle to the front. */
  function skewer(material: Material, seed: number, long = 4.1) {
    const whole = new Group();
    const blade = new Mesh(new BoxGeometry(0.055, 0.016, long), rod);
    blade.position.z = 0.35;
    blade.castShadow = true;
    const ring = new Mesh(new TorusGeometry(0.1, 0.018, 8, 24).rotateX(Math.PI / 2), rod);
    ring.position.z = 0.35 + long / 2 + 0.09;
    whole.add(blade, ring);
    for (let i = 0; i < PER; i++) {
      const piece = new Mesh(pieces[(i * 2 + seed) % 5], material);
      piece.position.set(between(-0.03, 0.03), between(-0.02, 0.02), -0.82 + i * 0.41);
      piece.rotation.set(between(-0.25, 0.25), between(-0.2, 0.2), (i + seed) * 1.57 + between(-0.35, 0.35));
      piece.scale.set(between(0.92, 1.12), between(0.88, 1.05), between(0.76, 0.92));
      piece.castShadow = piece.receiveShadow = true;
      whole.add(piece);
    }
    return whole;
  }

  const cook = { value: 0 };
  const raw = chicken(cook);
  const skewers = Array.from({ length: 11 }, (_, i) => {
    const one = skewer(raw, i);
    one.position.x = -4.3 + i * 0.93;
    group.add(one);
    return one;
  });

  const ember = new Color();
  return {
    group,
    skewers,
    skewer: () => skewer(chicken({ value: 0.82 }), Math.floor(random() * 9), 3.4),
    set(time: number, spread: number, ash: number, cooked: number) {
      fire.time.value = time;
      fire.spread.value = spread;
      fire.ash.value = ash;
      cook.value = cooked;
      for (let i = 0; i < holes; i++) {
        const lit = Math.min(1, Math.max(0, (spread - 1.2 - Math.abs(ventX(i) + 1.4)) / 1.4));
        vents.setColorAt(i, ember.setRGB(0.02 + lit * (1.0 + Math.sin(time * 2 + i) * 0.35), 0.01 + lit * 0.2, 0.01 + lit * 0.05));
      }
      vents.instanceColor!.needsUpdate = true;
    },
  };
}

/** Repeating soft noise, used to tear holes into the smoke. */
function cloudTexture() {
  const size = 128;
  const random = seeded(17);
  const data = new Uint8Array(size * size);
  const grids = [4, 8, 16, 32].map((cells) => ({ cells, dots: Array.from({ length: cells * cells }, random) }));
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      let value = 0;
      grids.forEach(({ cells, dots }, i) => {
        const gx = (x / size) * cells;
        const gy = (y / size) * cells;
        const [ix, iy] = [Math.floor(gx), Math.floor(gy)];
        const soft = (t: number) => t * t * (3 - 2 * t);
        const [fx, fy] = [soft(gx - ix), soft(gy - iy)];
        const dot = (a: number, b: number) => dots[(b % cells) * cells + (a % cells)];
        value += (0.53 / 2 ** i) * ((dot(ix, iy) * (1 - fx) + dot(ix + 1, iy) * fx) * (1 - fy) + (dot(ix, iy + 1) * (1 - fx) + dot(ix + 1, iy + 1) * fx) * fy);
      });
      data[y * size + x] = value * 255;
    }
  const texture = new DataTexture(data, size, size, RedFormat);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

type Column = { count: number; from: Vector3; spread: Vector3; rise: number; drift: number; size: number; pace: number };

/** Smoke that curls as it rises, lit orange from below. */
export function buildSmoke({ count, from, spread, rise, drift, size, pace }: Column) {
  const uniforms = { time: { value: 0 }, amount: { value: 0 }, heat: { value: 1 }, cloud: { value: cloudTexture() } };
  const material = new ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      uniform float time;
      varying vec2 vUv; varying float vAge; varying float vSeed;
      float r(float n) { return fract(sin(n * 91.7) * 43758.5); }
      void main() {
        float i = float(gl_InstanceID);
        vSeed = r(i + 1.0);
        vAge = fract(time * ${pace.toFixed(3)} * (0.8 + vSeed * 0.4) + i / ${count.toFixed(1)});
        vec3 at = vec3(${from.x.toFixed(2)}, ${from.y.toFixed(2)}, ${from.z.toFixed(2)})
          + (vec3(r(i + 20.0), r(i + 40.0), r(i + 60.0)) - 0.5) * vec3(${spread.x.toFixed(2)}, ${spread.y.toFixed(2)}, ${spread.z.toFixed(2)});
        at.y += vAge * ${rise.toFixed(2)};
        at.x += pow(vAge, 1.5) * ${drift.toFixed(2)} + sin(vAge * 7.0 + vSeed * 9.0 + time * 0.2) * 0.3 * vAge;
        vec4 seen = viewMatrix * vec4(at, 1.0);
        float turn = vSeed * 6.3 + time * 0.12 * (vSeed - 0.5);
        vec2 corner = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * position.xy;
        seen.xy += corner * ${size.toFixed(2)} * (0.5 + vAge * 1.5);
        vUv = position.xy + 0.5;
        gl_Position = projectionMatrix * seen;
      }`,
    fragmentShader: /* glsl */ `
      uniform float time, amount, heat; uniform sampler2D cloud;
      varying vec2 vUv; varying float vAge; varying float vSeed;
      void main() {
        vec2 p = vUv * 0.55 + vSeed * 3.0;
        float bend = texture2D(cloud, p * 0.6 + time * 0.012).r;
        float wisp = texture2D(cloud, p + bend * 0.5 + vec2(0.0, -time * 0.03)).r;
        float round = smoothstep(0.5, 0.05, length(vUv - 0.5));
        float a = round * smoothstep(0.32, 0.7, wisp) * smoothstep(0.0, 0.18, vAge) * smoothstep(1.0, 0.45, vAge) * amount;
        vec3 colour = mix(vec3(0.95, 0.36, 0.12) * (0.4 + heat * 0.6), vec3(0.52, 0.4, 0.4), smoothstep(0.02, 0.5, vAge));
        gl_FragColor = vec4(colour, a);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new InstancedMesh(new PlaneGeometry(1, 1), material, count);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  return { mesh, uniforms };
}
