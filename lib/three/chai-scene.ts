import {
  AdditiveBlending, BoxGeometry, BufferGeometry, CatmullRomCurve3, CircleGeometry, Color, CylinderGeometry, DirectionalLight,
  DoubleSide, Euler, Group, HemisphereLight, InstancedMesh, LatheGeometry, Line, LineBasicMaterial, type Material, Matrix4, Mesh,
  MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, Object3D, PerspectiveCamera, PlaneGeometry, PointLight, Points,
  PointsMaterial, Scene, SphereGeometry, SplineCurve, SpotLight, Sprite, SpriteMaterial, type Texture, TorusGeometry, TubeGeometry,
  Vector2, Vector3,
} from "three";
import { buildSmoke, chunk, painted } from "./grill";
import { exact } from "./sky";
import { createStage, ease, follow, Glide, slices, smooth } from "./stage";
import { studio } from "./studio";
import { glowTexture, kettleTexture, potteryTexture, seeded } from "./textures";

export type ChaiControls = { progress: number; pointerX: number; pointerY: number };

const GLASS = { height: 1.75, low: 0.46, high: 0.62, wall: 0.05, base: 0.16 };
const FULL = 1.5;
const BOWL = new Vector3(3.5, 0, 0.1);
const LAMP = new Vector3(1.6, 4.5, -2);

/** Outside and inside of the glass, which gets wider towards the top. */
const outside = (y: number) => GLASS.low + (GLASS.high - GLASS.low) * (y / GLASS.height);
const inside = (y: number) => outside(y) - GLASS.wall;
/** The glass bends light, so from the side chai seems to fill it right to the outside. */
const seeming = (y: number) => outside(y) - 0.022;

const turned = (outline: number[][], sides = 72) =>
  // The join faces away from us
  new LatheGeometry(outline.map(([r, y]) => new Vector2(r, y)), sides).rotateY(Math.PI);
/** Rounds an outline off and spaces its points evenly, so a painted pattern wraps without stretching. */
const thrown = (outline: number[][], points: number) => {
  const even = new SplineCurve(outline.map(([r, y]) => new Vector2(r, y))).getSpacedPoints(points);
  return turned(even.map(({ x, y }) => [Math.max(0, x), y]), 120);
};

function buildGlass() {
  const group = new Group();
  const { height, wall, base } = GLASS;
  const side = Array.from({ length: 26 }, (_, i) => 0.07 + (i / 25) * (height - 0.11));
  const shell = turned([
    [0, 0.02], [0.3, 0.015], [outside(0) - 0.05, 0], [outside(0) - 0.012, 0.018], ...side.map((y) => [outside(y), y]),
    [outside(height) - 0.008, height - 0.012], [outside(height) - wall / 2, height], [inside(height) + 0.008, height - 0.012],
    ...side.filter((y) => y > base + 0.05).reverse().map((y) => [inside(y), y]), [inside(base) - 0.05, base], [0, base - 0.02],
  ], 168);
  // Pressed flutes around the lower half, like the glasses in every tea stall
  const position = shell.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const r = Math.hypot(x, z);
    const outer = smooth(r, outside(y) - wall * 0.7, outside(y) - 0.008);
    const flute = 1 - 0.055 * (1 - Math.abs(Math.cos(Math.atan2(z, x) * 7))) * smooth(y, 0.03, 0.12) * (1 - smooth(y, 0.82, 0.98)) * outer;
    position.setXYZ(i, x * flute, y, z * flute);
  }
  shell.computeVertexNormals();
  const glass = new Mesh(shell, painted({ color: "#0b0f14", roughness: 0.03, clearcoat: 0.01, transparent: true, premultipliedAlpha: true, depthWrite: false, side: DoubleSide, specularIntensity: 1 }, {}, {
    colour: "",
    bump: "",
    // Clear where we look straight through it, bright where it turns away. Reflections stay at full strength.
    finish: /* glsl */ `
      float turn = 1.0 - abs(dot(normal, normalize(vViewPosition)));
      float rim = pow(turn, 3.2);
      float thick = smoothstep(0.2, 0.02, vLocal.y) * 0.12 + smoothstep(1.7, 1.75, vLocal.y) * 0.14;
      vec3 light = totalSpecular + (rim * 0.3 + thick) * vec3(0.52, 0.62, 0.7) + smoothstep(0.2, 0.1, vLocal.y) * vec3(0.03, 0.014, 0.007) * (0.5 + turn * 2.0);
      diffuseColor.a = clamp(rim * 0.34 + thick * 0.6 + smoothstep(0.2, 0.1, vLocal.y) * 0.4 + max(light.r, max(light.g, light.b)) * 0.8, 0.015, 1.0);
      outgoingLight = light / diffuseColor.a;`,
  }));
  glass.material.forceSinglePass = false;
  glass.renderOrder = 3;
  group.add(glass);

  const level = { value: 0 };
  const time = { value: 0 };
  const stir = { value: 0 };
  const tea = new Mesh(
    turned([[0, base + 0.01], [seeming(base) - 0.05, base + 0.01], [seeming(base), base + 0.05], ...side.filter((y) => y > base + 0.1).map((y) => [seeming(y), y])], 96),
    painted({ color: "#ffffff", roughness: 0.42, side: DoubleSide }, { level, time, stir }, {
      colour: /* glsl */ `
        if (vLocal.y > level) discard;
        float below = level - vLocal.y;
        float swirl = grain(vec3(vLocal.xz * 2.2, vLocal.y * 1.6 - time * 0.09) + grain(vLocal * 2.0 + time * 0.05) * 1.6);
        // Milk rising through strong tea
        vec3 brew = mix(vec3(0.2, 0.082, 0.036), vec3(0.4, 0.205, 0.105), smoothstep(0.25, 0.8, swirl * 0.8 + smoothstep(1.3, 0.0, below) * 0.3));
        // The skin leaves a pale line where it touches the glass
        brew = mix(brew, vec3(0.68, 0.46, 0.28), smoothstep(0.075, 0.0, below + swirl * 0.03) * 0.8);
        // The pressed ridges bend what we see through them into bright and dark bars
        float ridge = abs(cos(atan(vLocal.z, vLocal.x) * 7.0));
        float pressed = smoothstep(0.98, 0.8, vLocal.y);
        brew *= mix(1.0, 0.7 + 0.5 * smoothstep(0.1, 0.95, ridge), pressed);
        diffuseColor.rgb = brew;`,
      bump: "",
      // Milky chai lets lamp light through, more where the glass is narrow
      glow: `float facing = abs(dot(normal, normalize(vViewPosition)));
        totalEmissiveRadiance += brew * vec3(0.42, 0.33, 0.25) * (0.25 + 0.75 * facing);`,
    }),
  );
  tea.castShadow = true;
  // The top: a skin of milk that wrinkles, and bubbles gathered along the glass
  const top = new Mesh(new CircleGeometry(1, 96).rotateX(-Math.PI / 2), painted({ color: "#ffffff", roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.12 }, { time, stir }, {
    colour: /* glsl */ `
      float r = length(vLocal.xz);
      float ripple = sin(r * 30.0 - time * 10.0) * stir * (1.0 - r) * smoothstep(0.05, 0.2, r);
      vec2 drift = vLocal.xz + (grain(vec3(vLocal.xz * 1.7, time * 0.03)) - 0.5) * 0.5;
      float skin = grain(vec3(drift * vec2(2.4, 5.5), 1.0));
      vec3 cream = mix(vec3(0.27, 0.115, 0.052), vec3(0.5, 0.285, 0.155), smoothstep(0.25, 0.75, skin));
      vec2 big = cells(vLocal.xz * 13.0);
      vec2 tiny = cells(vLocal.xz * 34.0 + 3.0);
      float shore = smoothstep(0.7, 0.97, r + (skin - 0.5) * 0.3);
      float size = 0.2 + big.y * 0.26;
      float has = step(1.0 - shore * 0.85 - stir * 0.12, big.y);
      float bubble = has * smoothstep(size, size - 0.07, big.x);
      float wall = has * smoothstep(0.09, 0.0, abs(big.x - size));
      float froth = shore * smoothstep(0.5, 0.2, tiny.x);
      diffuseColor.rgb = mix(cream, vec3(0.7, 0.5, 0.32), froth * 0.55 + shore * 0.25);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.7, 0.5), wall * 0.65);
      diffuseColor.rgb *= 1.0 - smoothstep(0.965, 1.0, r) * 0.35;`,
    bump: "normal = bumped(normal, -vViewPosition, ripple * 0.35 + skin * 0.35 + froth * 0.18 + bubble * sqrt(max(0.0, 1.0 - big.x * big.x / (size * size))) * 0.4, 0.05);",
    glow: "totalEmissiveRadiance += diffuseColor.rgb * vec3(0.16, 0.1, 0.06);",
  }));
  top.receiveShadow = true;
  group.add(tea, top);
  return {
    group,
    pour(now: number, fill: number, pouring: number) {
      const y = base + 0.02 + fill * (FULL - base);
      level.value = y;
      time.value = now;
      stir.value = pouring;
      top.position.y = y + 0.002;
      top.scale.setScalar(seeming(y) - 0.002);
    },
  };
}

/** A painted enamel kettle. Its origin is the tip of the spout, so it tips around that point. */
function buildKettle(paint: Texture) {
  const kettle = new Group();
  const enamel = new MeshPhysicalMaterial({ map: paint, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.09 });
  const red = new MeshPhysicalMaterial({ color: "#d8401f", roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12 });
  const yellow = new MeshPhysicalMaterial({ color: "#f0a823", roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12, side: DoubleSide });
  const wood = new MeshStandardMaterial({ color: "#3a1d10", roughness: 0.55 });
  const add = (geometry: BufferGeometry, material: Material, x: number, y: number, z = 0) => {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    kettle.add(mesh);
    return mesh;
  };
  const x = 1.95;
  const y = -1.35;
  add(turned([[0, 0], [0.78, 0], [0.92, 0.08], [1.02, 0.3], [1.0, 0.62], [0.82, 0.95], [0.56, 1.16], [0.5, 1.2]], 90), enamel, x, y);
  add(turned([[0.56, 0], [0.55, 0.05], [0.4, 0.17], [0.12, 0.25], [0, 0.26]], 60), red, x, y + 1.18);
  add(new SphereGeometry(0.105, 24, 18), wood, x, y + 1.52);
  const course = new CatmullRomCurve3([new Vector3(x - 0.85, y + 0.42, 0), new Vector3(0.72, -0.86, 0), new Vector3(0.42, -0.42, 0), new Vector3(0.12, -0.05, 0), new Vector3(0, 0, 0)]);
  const spout = new TubeGeometry(course, 40, 0.1, 24);
  const position = spout.getAttribute("position");
  const middle = new Vector3();
  const point = new Vector3();
  for (let i = 0; i < position.count; i++) {
    const along = Math.floor(i / 25) / 40;
    course.getPointAt(along, middle);
    point.fromBufferAttribute(position, i).sub(middle).multiplyScalar(2.1 - along * 1.25).add(middle);
    position.setXYZ(i, point.x, point.y, point.z);
  }
  spout.computeVertexNormals();
  add(spout, yellow, 0, 0);
  add(new TorusGeometry(0.88, 0.045, 14, 60, Math.PI), red, x, y + 0.86);
  add(new CylinderGeometry(0.085, 0.085, 0.75, 20).rotateZ(Math.PI / 2), wood, x, y + 1.73);
  return kettle;
}

const BALLS = [[-0.42, 0.52, 0.32], [0.4, 0.5, 0.38], [0.02, 0.5, -0.45], [-0.6, 0.52, -0.3], [0.64, 0.52, -0.28], [0.02, 0.92, 0.02]] as const;

/** Glazed clay. The glaze has a net of hair-thin cracks and sits in slow waves, as if thrown by hand. */
const glazed = (map: Texture) =>
  painted({ map, roughness: 0.5, clearcoat: 1, clearcoatRoughness: 0.07, side: DoubleSide }, {}, {
    colour: /* glsl */ `
      vec3 q = vLocal * 9.0 + grain(vLocal * 5.0) * 1.4;
      float web = min(abs(noise3(q) - 0.5), abs(noise3(q * 1.7 + 9.0) - 0.5));
      float width = max(fwidth(web), 0.002);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3, 0.22, 0.15), (1.0 - smoothstep(0.0, width * 1.3 + 0.004, web)) * 0.24 * (1.0 - smoothstep(0.02, 0.09, width)));`,
    bump: "normal = bumped(normal, -vViewPosition, grain(vLocal * 3.5), 0.03);",
  });

function buildBowl(paint: Texture) {
  const group = new Group();
  const random = seeded(8);
  const bowl = new Mesh(
    thrown([[0, 0.02], [0.55, 0], [0.64, 0.06], [0.98, 0.3], [1.18, 0.62], [1.2, 0.665], [1.15, 0.66], [1.0, 0.42], [0.6, 0.16], [0, 0.12]], 90),
    glazed(paint),
  );
  const spots = BALLS.slice(0, 5).map(([x, , z]) => `vec2(${x.toFixed(2)}, ${z.toFixed(2)})`);
  const syrup = new Mesh(new CircleGeometry(1.045, 96).rotateX(-Math.PI / 2), painted({ color: "#ffffff", roughness: 0.2, specularIntensity: 0.3, clearcoat: 0.3, clearcoatRoughness: 0.03, transparent: true }, {}, {
    colour: /* glsl */ `
      float r = length(vLocal.xz);
      float near = 9.0;
      ${spots.map((spot) => `near = min(near, length(vLocal.xz - ${spot}));`).join("\n")}
      // Thin and golden at the edge, dark in the deep and in the shade of the sweets
      float deep = smoothstep(1.05, 0.8, r);
      diffuseColor.rgb = mix(vec3(0.27, 0.085, 0.01), vec3(0.065, 0.014, 0.002), deep);
      diffuseColor.rgb *= 0.35 + 0.65 * smoothstep(0.33, 0.52, near);
      // Cardamom
      vec2 speck = cells(vLocal.xz * 11.0);
      float seed = step(0.8, speck.y) * smoothstep(0.1, 0.06, speck.x);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.09, 0.05, 0.015), seed * 0.8);
      diffuseColor.a = mix(0.72, 0.98, deep);`,
    // Syrup climbs a little where it touches the sweets
    bump: "normal = bumped(normal, -vViewPosition, smoothstep(0.46, 0.33, near) * 0.9 + grain(vLocal * 2.5) * 0.25, 0.05);",
    glow: "totalEmissiveRadiance += vec3(0.2, 0.06, 0.006) * (0.12 + (1.0 - deep) * 0.5);",
  }));
  syrup.position.y = 0.45;
  syrup.renderOrder = 1;
  group.add(bowl, syrup);

  const skin = painted({ color: "#ffffff", roughness: 0.46, clearcoat: 1, clearcoatRoughness: 0.05 }, {}, {
    colour: /* glsl */ `
      vec3 own = vLocal * 2.8 + vSeed * 3.1;
      float fried = grain(own * 1.1);
      float pore = grain(own * 9.0);
      float fine = noise3(own * 34.0);
      // Fried slowly: mahogany, with paler patches where the balls touched each other
      vec3 crust = mix(vec3(0.115, 0.022, 0.006), vec3(0.36, 0.1, 0.018), smoothstep(0.28, 0.72, fried));
      crust = mix(crust, vec3(0.52, 0.19, 0.04), smoothstep(0.62, 0.82, grain(own * 0.75 + 11.0)) * 0.55);
      diffuseColor.rgb = crust * (0.72 + pore * 0.38 + fine * 0.16);`,
    rough: "roughnessFactor = 0.34 + pore * 0.3;",
    bump: "normal = bumped(normal, -vViewPosition, pore * 0.6 + smoothstep(0.55, 0.2, fine) * -0.12, 0.008);",
    // Soaked dough glows a little where light passes the edge
    glow: "totalEmissiveRadiance += crust * vec3(0.7, 0.3, 0.1) * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.0) * 0.7;",
  });
  const sweets = new InstancedMesh(chunk(0.36, 18, 2, 0.008, 4), skin, BALLS.length);
  const spin = new Matrix4();
  const flat = new Matrix4();
  BALLS.forEach(([x, y, z], i) => {
    spin.makeRotationFromEuler(new Euler(random() * 6, random() * 6, 0));
    sweets.setMatrixAt(i, flat.makeScale(1.03, 0.95, 1.03).multiply(spin).setPosition(x, y, z));
  });
  group.add(sweets);

  // Pistachio, crushed: flakes of every size, green outside and yellow inside
  const flakes = new InstancedMesh(chunk(1, 1, 3, 0.16, 2), new MeshStandardMaterial({ roughness: 0.78 }), 74);
  const tones = ["#7d8f3a", "#94a04a", "#aeb168", "#66752c", "#b9a662", "#6d4a35"].map((tone) => new Color(tone));
  const settle = new Object3D();
  for (let i = 0; i < flakes.count; i++) {
    const on = i < 52 ? 5 : Math.floor(random() * 5);
    const [bx, by, bz] = BALLS[on];
    const turn = random() * 6.3;
    const out = Math.sqrt(random()) * (on === 5 ? 0.2 : 0.17);
    const size = 0.008 + random() ** 2 * 0.021;
    const lift = Math.sqrt(0.119 - out * out) + size * 0.3;
    settle.position.set(bx + Math.cos(turn) * out, by + lift, bz + Math.sin(turn) * out);
    settle.rotation.set(random() * 6, random() * 6, random() * 6);
    settle.scale.set(size * (1.1 + random()), size * 0.62, size);
    settle.updateMatrix();
    flakes.setMatrixAt(i, settle.matrix);
    flakes.setColorAt(i, tones[Math.floor(random() * tones.length)]);
  }
  group.add(flakes);
  // Threads of saffron
  const saffron = new MeshStandardMaterial({ color: "#b3260a", roughness: 0.6 });
  for (let i = 0; i < 7; i++) {
    const turn = random() * 6.3;
    const point = (out: number, side: number) => new Vector3(Math.cos(turn + side) * out, Math.sqrt(0.122 - out * out) + 0.008, Math.sin(turn + side) * out);
    const thread = new Mesh(new TubeGeometry(new CatmullRomCurve3([point(0.05 + random() * 0.05, 0), point(0.13, 0.35), point(0.2, 0.2 + random() * 0.5)]), 10, 0.0042, 5), saffron);
    thread.position.set(BALLS[5][0], BALLS[5][1], BALLS[5][2]);
    group.add(thread);
  }
  group.traverse((one) => (one.castShadow = one.receiveShadow = true));
  syrup.castShadow = false;
  group.position.copy(BOWL);
  return group;
}

/** Sheesham, the dark rosewood of old Lahore tables: growth rings, pores, knots, worn varnish and one tea ring. */
function buildTable() {
  const table = new Group();
  const wood = painted({ color: "#ffffff", roughness: 0.5, clearcoat: 0.32, clearcoatRoughness: 0.3 }, {}, {
    colour: /* glsl */ `
      float board = floor((vPlace.z + 2.58) / 0.86);
      float across = fract((vPlace.z + 2.58) / 0.86) - 0.5;
      float own = hash3(vec3(board, 3.0, 7.0));
      float along = vPlace.x + own * 37.0;
      // A knot here and there pushes the grain aside
      vec2 knotAt = vec2(mod(along, 5.3) - 2.6, across - (own - 0.5) * 0.5);
      float knot = exp(-dot(knotAt * vec2(2.6, 6.5), knotAt * vec2(2.6, 6.5)));
      float bend = grain(vec3(along * 0.38, across * 1.4, own * 9.0)) * 1.5 + noise3(vec3(along * 0.9, across * 3.0, 4.0)) * 0.12;
      float ring = length(vec2(across * 1.5 + (own - 0.5) * 1.3, bend * 0.62 + vPlace.y * 0.5)) * 9.5 + knot * 3.4;
      float saw = fract(ring);
      float soft = max(fwidth(ring), 0.02);
      float late = smoothstep(0.15, 0.86, saw) * (1.0 - smoothstep(1.0 - min(soft * 1.5, 0.12), 1.0, saw));
      late = mix(late, 0.45, smoothstep(0.35, 0.9, soft));
      vec3 fine = vec3(along * 0.9, vPlace.y * 26.0, vPlace.z * 48.0);
      float seen = 1.0 - smoothstep(0.25, 0.9, fwidth(fine.z));
      float fibre = mix(0.5, grain(fine), seen);
      float pores = smoothstep(0.66, 0.95, noise3(vec3(along * 2.4, 1.0, vPlace.z * 60.0))) * seen;
      vec3 timber = mix(vec3(0.2, 0.082, 0.034), vec3(0.068, 0.024, 0.012), late * 0.75);
      timber = mix(timber, vec3(0.26, 0.125, 0.055), smoothstep(0.45, 0.8, grain(vec3(along * 0.5, across * 2.0, 8.0))) * 0.35);
      timber *= (0.72 + fibre * 0.56) * (0.8 + own * 0.4);
      timber = mix(timber, vec3(0.035, 0.012, 0.007), clamp(pores * 0.45 + smoothstep(0.35, 0.95, knot) * 0.75, 0.0, 1.0));
      // Hands and plates have worn the edges of each board
      float edge = smoothstep(0.455, 0.49, abs(across));
      timber = mix(timber, vec3(0.03, 0.011, 0.007), edge * 0.8);
      // A glass stood here before
      float mark = length(vPlace.xz - vec2(1.55, 1.12)) + (noise3(vPlace * 7.0) - 0.5) * 0.03;
      float stain = smoothstep(0.035, 0.0, abs(mark - 0.44)) * smoothstep(0.25, 0.6, noise3(vPlace * 2.6 + 4.0));
      timber *= 1.0 - stain * 0.5;
      diffuseColor.rgb = timber;`,
    rough: "float worn = grain(vPlace * vec3(1.1, 1.0, 1.9)); roughnessFactor = clamp(0.36 + worn * 0.36 + pores * 0.2 - stain * 0.15, 0.2, 0.95);",
    bump: "normal = bumped(normal, -vViewPosition, fibre * 0.35 - late * 0.18 - pores * 0.5 - edge * 1.6, 0.016);",
  });
  for (let i = 0; i < 10; i++) {
    const plank = new Mesh(new BoxGeometry(10.4, 0.24, 0.848), wood);
    plank.position.set(1.4, -0.12, -2.15 + i * 0.86);
    plank.castShadow = plank.receiveShadow = true;
    table.add(plank);
  }
  return table;
}

/** What shiny things see: the usual panels, two tall slits of light and the strings of lamps. */
function surroundings() {
  const room = studio("#0d1330", new Color(0.32, 0.15, 0.07));
  const add = (geometry: BufferGeometry, light: Color, x: number, y: number, z: number) => {
    const mesh = new Mesh(geometry, new MeshBasicMaterial({ color: light, side: DoubleSide }));
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  };
  add(new PlaneGeometry(1.5, 13), new Color(4.6, 3.6, 2.7), -11, 4, 7);
  add(new PlaneGeometry(0.8, 11), new Color(1.6, 1.9, 3.2), 13, 4, 3);
  for (let i = 0; i < 22; i++) {
    const turn = (i / 22) * Math.PI * 2;
    add(new SphereGeometry(0.42, 10, 8), new Color(16, 9, 3.4), Math.cos(turn) * 15, 6.5 + Math.sin(i * 1.9) * 1.3, Math.sin(turn) * 15);
  }
  return room;
}

/** The last hour, in one shot: down from the sky, chai, something sweet, then the last lamp. */
export async function chaiScene(canvas: HTMLCanvasElement, controls: ChaiControls) {
  const rest = slices();
  const scene = new Scene();
  scene.background = exact("#101b3d");
  const camera = new PerspectiveCamera(30, 1, 0.1, 200);

  // Each piece is made in its own moment, so the page never freezes
  const kettlePaint = kettleTexture();
  await rest();
  const bowlPaint = potteryTexture({ vine: [0.245, 0.465], rim: [0.535, 0.605], lines: [0.232, 0.478, 0.527] }, 10, 2.3);
  await rest();
  const saucerPaint = potteryTexture({ vine: [0.565, 0.695], rim: [0.52, 0.56], lines: [0.512, 0.7, 0.745] }, 12, 2.9);
  await rest();
  const glass = buildGlass();
  await rest();
  const kettle = buildKettle(kettlePaint);
  await rest();
  const bowl = buildBowl(bowlPaint);
  await rest();

  /* ---- Table ---- */
  scene.add(buildTable());
  await rest();
  // The saucer comes from the same potter as the bowl
  const under = new Mesh(
    thrown([[0, 0.02], [0.45, 0.012], [0.52, 0.02], [0.9, 0.12], [0.945, 0.15], [0.92, 0.162], [0.7, 0.1], [0.56, 0.072], [0.51, 0.074], [0.46, 0.05], [0, 0.048]], 80),
    glazed(saucerPaint),
  );
  under.receiveShadow = under.castShadow = true;
  glass.group.position.y = 0.05;
  scene.add(under, glass.group, kettle, bowl);

  /* ---- The stream of chai ---- */
  const tip = new Vector3(0.16, 2.95, 0);
  const flow = { head: { value: 9 }, tail: { value: 9 }, time: { value: 0 } };
  const fall = new CatmullRomCurve3([tip, new Vector3(0.06, 2.78, 0), new Vector3(0.01, 2.2, 0), new Vector3(-0.02, 1.3, 0), new Vector3(-0.02, 0.24, 0)]);
  const thread = new TubeGeometry(fall, 90, 0.06, 20);
  // Falling chai speeds up, so it gets thinner and starts to twist
  const ropes = thread.getAttribute("position");
  const middle = new Vector3();
  const point = new Vector3();
  for (let i = 0; i < ropes.count; i++) {
    const along = Math.floor(i / 21) / 90;
    fall.getPointAt(along, middle);
    point.fromBufferAttribute(ropes, i).sub(middle);
    point.multiplyScalar((1 - along * 0.42) * (1 + 0.13 * Math.cos(Math.atan2(point.z, point.x) * 2 + along * 16)));
    ropes.setXYZ(i, middle.x + point.x, middle.y + point.y, middle.z + point.z);
  }
  thread.computeVertexNormals();
  const stream = new Mesh(thread, painted({ color: "#ffffff", roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 }, flow, {
    colour: /* glsl */ `
      if (vPlace.y < head || vPlace.y > tail) discard;
      float run = grain(vec3(vPlace.x * 14.0, vPlace.y * 2.2 + time * 8.0, vPlace.z * 14.0));
      diffuseColor.rgb = mix(vec3(0.2, 0.08, 0.034), vec3(0.45, 0.235, 0.12), run);`,
    bump: "normal = bumped(normal, -vViewPosition, run, 0.03);",
    glow: "totalEmissiveRadiance += diffuseColor.rgb * vec3(0.4, 0.24, 0.13);",
  }));
  scene.add(stream);

  const steam = buildSmoke({ count: 10, from: new Vector3(0, 1.6, 0), spread: new Vector3(0.5, 0.1, 0.4), rise: 2.3, drift: 0.5, size: 0.85, pace: 0.1 });
  const warm = buildSmoke({ count: 6, from: BOWL.clone().add(new Vector3(0, 0.9, 0)), spread: new Vector3(0.9, 0.1, 0.5), rise: 1.6, drift: 0.3, size: 0.8, pace: 0.09 });
  steam.uniforms.heat.value = warm.uniforms.heat.value = 0;
  scene.add(steam.mesh, warm.mesh);

  /* ---- Lamps on wires over the roof ---- */
  const bulbs: Vector3[] = [];
  const wire = new LineBasicMaterial({ color: "#46406a" });
  for (const [from, to, sag] of [
    [new Vector3(-11, 6.9, -5), new Vector3(13, 7.3, -5), 1.7],
    [new Vector3(-13, 8.8, -9), new Vector3(16, 8.4, -9), 2.1],
  ] as const) {
    const at = (t: number) => from.clone().lerp(to, t).add(new Vector3(0, -4 * t * (1 - t) * sag, 0));
    scene.add(new Line(new BufferGeometry().setFromPoints(Array.from({ length: 41 }, (_, i) => at(i / 40))), wire));
    for (let i = 0; i < 15; i++) bulbs.push(at((i + 0.5) / 15).add(new Vector3(0, -0.13, 0)));
  }
  const lights = new InstancedMesh(new SphereGeometry(0.15, 16, 12), new MeshBasicMaterial(), bulbs.length);
  const matrix = new Matrix4();
  bulbs.forEach(({ x, y, z }, i) => lights.setMatrixAt(i, matrix.makeTranslation(x, y, z)));
  scene.add(lights);
  // The edges go dark first
  const order = bulbs.map(({ x }) => 1 - Math.min(1, Math.abs(x - 1.5) / 14));
  const glow = glowTexture();
  const halos = bulbs.map((at) => {
    const halo = new Sprite(new SpriteMaterial({ map: glow, color: "#ffab4a", transparent: true, depthWrite: false, blending: AdditiveBlending }));
    halo.position.copy(at);
    halo.scale.setScalar(1.5);
    scene.add(halo);
    return halo;
  });

  /* ---- The last lamp ---- */
  const shade = new Mesh(turned([[0.1, 0.62], [0.16, 0.6], [0.3, 0.36], [0.95, 0], [0.97, -0.03]], 72), new MeshPhysicalMaterial({ color: "#c93f1f", roughness: 0.4, clearcoat: 0.7, side: DoubleSide }));
  shade.position.copy(LAMP);
  const heart = new Mesh(new SphereGeometry(0.2, 24, 18), new MeshBasicMaterial({ color: new Color(2.6, 1.6, 0.7) }));
  heart.position.copy(LAMP).add(new Vector3(0, 0.05, 0));
  const cord = new Line(new BufferGeometry().setFromPoints([LAMP.clone().add(new Vector3(0, 0.6, 0)), LAMP.clone().add(new Vector3(0, 12, 0))]), wire);
  scene.add(shade, heart, cord);

  /* ---- Stars and the sleeping city ---- */
  const random = seeded(51);
  const stars = Array.from({ length: 170 }, () => new Vector3((random() - 0.5) * 90, 7 + random() * 34, -50));
  scene.add(new Points(new BufferGeometry().setFromPoints(stars), new PointsMaterial({ color: "#fbefc6", size: 2, sizeAttenuation: false, transparent: true, opacity: 0.75 })));
  const homes = Array.from({ length: 80 }, (_, i) => new Vector3(-34 + i * 0.86 + random(), -1.5 + random() * 3.6, -26 - random() * 8));
  const city = new PointsMaterial({ color: "#ff9d42", map: glow, size: 1.25, transparent: true, opacity: 0.4, depthWrite: false, blending: AdditiveBlending });
  scene.add(new Points(new BufferGeometry().setFromPoints(homes), city));

  /* ---- Light ---- */
  const lamp = new SpotLight("#ffcf94", 90, 24, 0.95, 0.75, 1.6);
  lamp.position.copy(LAMP).add(new Vector3(0, 0.3, 0));
  lamp.target.position.set(1.5, 0, 0);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(2048, 2048);
  lamp.shadow.radius = 4;
  lamp.shadow.normalBias = 0.025;
  lamp.shadow.camera.near = 0.7;
  const front = new DirectionalLight("#ffd9b8", 1.5);
  front.position.set(-5, 5, 8);
  const moon = new DirectionalLight("#8ea4ff", 1.3);
  moon.position.set(-5, 6, -7);
  const spill = new PointLight("#ffa04a", 14, 14, 1.6);
  spill.position.set(-2.4, 3, -2.5);
  scene.add(lamp, lamp.target, front, moon, spill, new HemisphereLight("#6373c4", "#4a2430", 0.7));

  let path: Glide;
  let gaze: Glide;
  let portrait = false;
  let view = { width: 1, height: 1 };
  function resize(width: number, height: number) {
    view = { width, height };
    camera.aspect = width / height;
    portrait = camera.aspect < 0.85;
    camera.fov = portrait ? 42 : 30;
    const away = portrait ? 1.12 : 1;
    path = new Glide([
      new Vector3(0.1, 5.2, 12),
      new Vector3(0.1, 2.9, 8.8 * away),
      new Vector3(0.1, 2.9, 8.3 * away),
      new Vector3(0.4, 3, 5.9 * away),
      new Vector3(3.5, 3.5, 4.9 * away),
      new Vector3(3.5, 3.7, 5.3 * away),
      new Vector3(1.5, 3.6, portrait ? 16 : 11.5),
      new Vector3(1.5, 3.4, portrait ? 17 : 12.4),
    ]);
    gaze = new Glide([
      new Vector3(0.1, portrait ? 4.6 : 6.9, -6),
      new Vector3(0.1, 2.1, 0),
      new Vector3(0.1, 1.95, 0),
      new Vector3(0.4, 1, 0),
      BOWL.clone().add(new Vector3(0, 0.45, 0)),
      BOWL.clone().add(new Vector3(0, 0.5, 0)),
      new Vector3(1.5, 2.4, -0.5),
      new Vector3(1.5, 2.45, -0.5),
    ]);
    camera.updateProjectionMatrix();
  }

  const dark = new Color("#232c55");
  const lit = new Color(2.4, 1.3, 0.42);
  const colour = new Color();
  let at = controls.progress;
  const travel = follow(at);
  let px = 0;
  let py = 0;
  const look = new Vector3();
  return createStage({
    canvas,
    scene,
    camera,
    resize,
    shadowsUntil: Infinity,
    glow: { sky: surroundings(), strength: 0.26 },
    frame(time, delta) {
      at = travel(controls.progress, delta);
      px = ease(px, controls.pointerX, 3, delta);
      py = ease(py, controls.pointerY, 3, delta);
      path.getPoint(at, camera.position);
      camera.position.x += px * 0.3;
      camera.position.y -= py * 0.16;
      camera.lookAt(gaze.getPoint(at, look));
      const aside = smooth(at, 0.05, 0.16);
      const ending = smooth(at, 0.66, 0.82);
      camera.setViewOffset(view.width, view.height, portrait ? 0 : -view.width * (0.1 + smooth(at, 0.4, 0.5) * 0.05 + ending * 0.08) * aside, portrait ? view.height * (0.15 + ending * 0.08) * aside : 0, view.width, view.height);

      // The pour: the kettle leans in, the glass fills with the scroll, the kettle leaves
      const lean = smooth(at, 0.07, 0.15) * (1 - smooth(at, 0.35, 0.4));
      const leave = smooth(at, 0.37, 0.47);
      const arrive = 1 - smooth(at, 0.02, 0.12);
      kettle.position.set(tip.x + arrive * 3 + leave * 3.2, tip.y + arrive * 2.4 + leave * 3, 0);
      kettle.rotation.z = -0.12 + lean * 0.86;
      kettle.scale.setScalar(0.84);
      kettle.visible = at < 0.5;
      const fill = smooth(at, 0.15, 0.36);
      const surface = GLASS.base + 0.05 + fill * (FULL - GLASS.base);
      flow.time.value = time;
      flow.head.value = Math.max(surface - 0.06, tip.y - smooth(at, 0.135, 0.165) * 3.5);
      flow.tail.value = tip.y + 0.1 - smooth(at, 0.35, 0.375) * 3.6;
      stream.visible = at > 0.13 && at < 0.38;
      glass.pour(time, fill, smooth(at, 0.15, 0.18) * (1 - smooth(at, 0.35, 0.4)));

      steam.uniforms.time.value = warm.uniforms.time.value = time;
      steam.uniforms.amount.value = smooth(fill, 0.1, 0.6) * 0.5;
      warm.uniforms.amount.value = smooth(at, 0.4, 0.55) * 0.3;

      // Closing time: one lamp after another, until only yours is left
      const closing = smooth(at, 0.68, 0.94) * 1.15;
      bulbs.forEach((_, i) => {
        const off = smooth(closing - order[i], 0, 0.05);
        lights.setColorAt(i, colour.lerpColors(lit, dark, off));
        halos[i].material.opacity = 0.32 * (1 - off);
      });
      lights.instanceColor!.needsUpdate = true;
      const night = smooth(at, 0.66, 0.95);
      city.opacity = 0.4 - night * 0.28;
      spill.intensity = 14 * (1 - night);
      front.intensity = 1.5 - night * 0.9;
      lamp.intensity = 90 - (1 - night) * 25;
      scene.environmentIntensity = 0.5 - night * 0.22;
    },
  });
}
