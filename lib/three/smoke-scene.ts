import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, DirectionalLight, Group,
  HemisphereLight, Mesh, MeshStandardMaterial, PerspectiveCamera, PointLight, Points, PointsMaterial,
  Scene, ShaderMaterial, AdditiveBlending, SpotLight, Vector3,
} from "three";
import { LEAVES, Spread, surfaces } from "./feast";
import { buildGrill, buildSmoke, painted, TRAY } from "./grill";
import { studio } from "./studio";
import { solidLetters } from "./letters";
import { exact } from "./sky";
import { WORDS } from "./smoke-lettering";
import { createStage, ease, follow, Glide, slices, smooth } from "./stage";
import { glowTexture, seeded } from "./textures";

export type SmokeControls = { progress: number; pointerX: number; pointerY: number };

const PLATE = new Vector3(9.7, 0.84, 0.1);
const LETTERS_Z = -2.3;

/** Skewers on warm naan, on a painted plate, with everything that goes with them. */
async function buildPlate(skewer: () => Group, rest: () => Promise<void>) {
  const group = new Group();
  const random = seeded(12);
  const between = (a: number, b: number) => a + random() * (b - a);
  const wood = painted({ color: "#ffffff", roughness: 0.6 }, {}, {
    colour: /* glsl */ `
      float board = floor(vPlace.z / 0.84 + 0.5);
      vec3 q = vec3(vPlace.x * 0.55 + board * 7.3, vPlace.y, vPlace.z * 3.4 + board * 3.1);
      float wave = grain(q * vec3(0.8, 1.0, 0.7));
      float ring = 0.5 + 0.5 * sin((q.z + wave * 3.4) * 9.0);
      float pore = grain(vec3(vPlace.x * 1.6, board, vPlace.z * 42.0));
      vec3 oak = mix(vec3(0.075, 0.026, 0.011), vec3(0.2, 0.082, 0.032), ring * 0.55 + wave * 0.45);
      diffuseColor.rgb *= oak * (0.78 + 0.3 * hash3(vec3(board, 3.0, 1.0))) * (1.0 - smoothstep(0.5, 0.72, pore) * 0.4);`,
    bump: "normal = bumped(normal, -vViewPosition, ring * 0.1 + pore * 0.25, 0.02); roughnessFactor = 0.42 + ring * 0.2;",
  });
  for (let i = 0; i < 9; i++) {
    const plank = new Mesh(new BoxGeometry(7.4, 0.12, 0.825), wood);
    plank.position.set(0.2, -0.12, -3.36 - PLATE.z + i * 0.84);
    plank.castShadow = plank.receiveShadow = true;
    group.add(plank);
  }

  const spread = new Spread();
  const leaves = (count: number, [x, y, z]: number[], wide: number, deep: number) => {
    for (let i = 0; i < count; i++)
      spread.put(`leaf${i % 2}`, [x + between(-wide, wide), y + between(0, 0.03), z + between(-deep, deep)], {
        turn: [between(-0.45, 0.45), between(0, 6.3), between(-0.45, 0.45)], size: between(2.1, 3.3), colour: LEAVES[i % 3],
      });
  };
  spread.put("shade", [0, -0.05, 0], { size: 2.75 });
  spread.put("plate", [0, -0.06, 0], { size: 4.3, colour: "#323c5e" });
  spread.put("naan0", [-0.12, 0.05, -0.22], { size: 3.35, turn: [0.02, 0.5, 0] });
  spread.put("naan1", [0.14, 0.17, 0.12], { size: 3.2, turn: [0, -0.3, 0.01] });
  for (let i = 0; i < 6; i++)
    spread.put("onion", [-1.42 + i * 0.13 + between(-0.06, 0.06), 0.2 + (i % 3) * 0.05, 0.98 - (i % 2) * 0.2 + between(-0.05, 0.05)], {
      turn: [between(-0.4, 0.4), i, between(-0.3, 0.3)], size: between(1.7, 2.9),
    });
  spread.put("lemon", [1.42, 0.38, 0.95], { turn: [0.28, 0.4, -0.12], size: 2.9 });
  spread.put("lemon", [1.66, 0.46, 0.6], { turn: [0.2, 1.2, -0.42], size: 2.8 });
  spread.put("chilli", [1.42, 0.38, -0.35], { turn: [0, 1.25, -0.1], size: 3 });
  spread.put("chilli", [1.58, 0.36, -0.1], { turn: [0, 1.6, -0.12], size: 2.7 });
  leaves(9, [-0.05, 0.74, 0], 0.85, 0.75);
  leaves(8, [0.1, 0.42, 0.1], 1.25, 0.95);
  leaves(4, [-1.3, 0.38, 0.85], 0.2, 0.2);
  spread.dish([-2.5, -0.06, -1.7], 0.6, 2.9);
  spread.put("shade", [0, 0.004, 0], { size: 0.26 });
  spread.put("bowl", [0, 0, 0]);
  spread.put("dip", [0, 0.108, 0], { colour: "#6d9a35" });
  spread.put("leaf0", [0.03, 0.12, -0.02], { colour: LEAVES[2] });
  spread.put("onion", [-0.04, 0.12, 0.03], { size: 0.5 });
  // Red butter runs off the meat and soaks into the bread
  const juice = /* glsl */ `
    vec2 under = vPlace.xz - vec2(${(PLATE.x - 0.03).toFixed(2)}, ${PLATE.z.toFixed(2)});
    float soak = smoothstep(1.25, 0.55, length(under * vec2(1.0, 0.95))) * smoothstep(0.4, 0.62, grain(vPlace * 2.6 + 3.0) + fine * 0.1);
    bread = mix(bread, bread * vec3(0.95, 0.36, 0.1), soak * 0.8);
    butter = max(butter, soak);`;
  group.add(await spread.build(surfaces("#ffffff", 3.2, juice), rest));

  for (let i = 0; i < 3; i++) {
    const one = skewer();
    one.position.set(-0.72 + i * 0.68, 0.55, -0.05 + i * 0.05);
    one.rotation.y = 0.12;
    group.add(one);
  }
  group.position.copy(PLATE);
  return group;
}

/** Sparks that wander up from the fire. Moved by the graphics chip, so they cost almost nothing. */
function buildSparks(count: number) {
  const random = seeded(3);
  const seeds = new Float32Array(count * 3).map(random);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(seeds, 3));
  const uniforms = { time: { value: 0 }, amount: { value: 0 }, reach: { value: 1 }, dot: { value: 5 } };
  const points = new Points(geometry, new ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform float time, amount, reach, dot; varying float vLeft;
      void main() {
        float age = fract(time * (0.16 + position.y * 0.2) + position.z * 7.0);
        vec3 at = vec3(-1.4 + (position.x - 0.5) * 2.0 * min(reach, 4.4), ${TRAY.coals.toFixed(2)}, (position.z - 0.5) * 1.8);
        at.y += age * (2.0 + position.y * 3.2);
        at.x += sin(age * 9.0 + position.x * 30.0) * 0.22 * age + age * age * 1.1;
        at.z += cos(age * 7.0 + position.y * 30.0) * 0.25 * age;
        vLeft = (1.0 - age) * step(position.y, amount);
        vec4 seen = viewMatrix * vec4(at, 1.0);
        gl_Position = projectionMatrix * seen;
        gl_PointSize = dot * (0.5 + position.x) * (0.4 + vLeft) * 8.0 / -seen.z;
      }`,
    fragmentShader: /* glsl */ `
      varying float vLeft;
      void main() {
        float d = smoothstep(0.5, 0.1, length(gl_PointCoord - 0.5));
        gl_FragColor = vec4(mix(vec3(1.6, 0.25, 0.04), vec3(3.2, 1.5, 0.4), vLeft), d * smoothstep(0.0, 0.3, vLeft));
      }`,
  }));
  points.frustumCulled = false;
  return { points, uniforms };
}

/** The coals catch, the skewers go down, and the smoke leads to the plate. One shot. */
export async function smokeScene(canvas: HTMLCanvasElement, controls: SmokeControls) {
  const rest = slices();
  const scene = new Scene();
  scene.background = exact("#1a0b16");
  const camera = new PerspectiveCamera(30, 1, 0.1, 200);

  const grill = buildGrill();
  await rest();
  const plate = await buildPlate(grill.skewer, rest);
  await rest();
  const haze = buildSmoke({ count: 26, from: new Vector3(-0.6, 0.9, -0.5), spread: new Vector3(7.5, 0.1, 1.4), rise: 5.4, drift: 3.2, size: 2.5, pace: 0.085 });
  const steam = buildSmoke({ count: 9, from: PLATE.clone().add(new Vector3(0.1, 0.5, -0.2)), spread: new Vector3(1.6, 0.1, 0.8), rise: 2.6, drift: 0.7, size: 1.2, pace: 0.11 });
  const sparks = buildSparks(110);
  scene.add(grill.group, plate, haze.mesh, steam.mesh, sparks.points);

  // The headline stands behind the grill and is lit by it.
  const paint = new MeshStandardMaterial({ color: "#fbefc6", roughness: 0.62, emissive: "#ffd9a0", emissiveIntensity: 0, transparent: true });
  const words: { group: Group; width: number }[] = [];
  for (const word of WORDS) {
    await rest();
    const width = word.width / 1000;
    const group = new Group();
    for (const geometry of solidLetters(word, width, 0.16, 0.012)) {
      const letter = new Mesh(geometry, paint);
      letter.castShadow = true;
      group.add(letter);
    }
    scene.add(group);
    words.push({ group, width });
  }

  // Lamps far across the roof, out of focus
  const random = seeded(29);
  const far = Array.from({ length: 46 }, (_, i) => new Vector3(-24 + i * 1.25 + random(), 4.5 + Math.sin(i * 0.42) * 1.7 + random() * 0.6, -19 - random() * 6));
  scene.add(new Points(new BufferGeometry().setFromPoints(far), new PointsMaterial({
    color: "#ff9d42", map: glowTexture(), size: 1.5, transparent: true, opacity: 0.34, depthWrite: false, blending: AdditiveBlending,
  })));

  /* ---- Light ---- */
  const embers = [-4, -1.4, 1.4, 4].map((x) => {
    const light = new PointLight("#ff6a22", 0, 12, 1.1);
    light.position.set(x, 0.6, -0.55);
    scene.add(light);
    return light;
  });
  const moon = new DirectionalLight("#cdbfc4", 0.55);
  moon.position.set(-6, 7, -6);
  const lamp = new SpotLight("#ffcf95", 0, 22, 0.62, 0.7, 1.4);
  lamp.position.set(PLATE.x - 3.4, 8, -2.6);
  lamp.target.position.copy(PLATE);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(2048, 2048);
  lamp.shadow.radius = 4;
  lamp.shadow.normalBias = 0.012;
  // A soft lamp above the grill, so the meat keeps its shape against the fire
  const hood = new SpotLight("#ffe6d2", 0, 16, 0.7, 0.8, 1.4);
  hood.position.set(-1, 6.4, 3.6);
  hood.target.position.set(0, 0.9, 0);
  scene.add(moon, lamp, lamp.target, hood, hood.target, new HemisphereLight("#9a8580", "#5a2a18", 0.5));
  scene.environmentIntensity = 0.3;

  let path: Glide;
  let gaze: Glide;
  let portrait = false;
  let view = { width: 1, height: 1 };

  function resize(width: number, height: number) {
    view = { width, height };
    camera.aspect = width / height;
    portrait = camera.aspect < 0.85;
    camera.fov = portrait ? 42 : 30;
    const half = Math.tan((camera.fov * Math.PI) / 360);
    const back = portrait ? 12 : 11.5;
    const eye = portrait ? 4.3 : 4;

    // Letters fill the width of the picture, on one line or on three.
    const room = 2 * half * (back - LETTERS_Z) * camera.aspect;
    const gap = 0.42;
    const line = words.reduce((sum, word) => sum + word.width, gap * 2);
    // On wider upright screens the three lines would grow too tall, so they stop at a phone's shape.
    const column = room * 0.8 * Math.min(1, 0.5 / camera.aspect);
    const scale = portrait ? column / Math.max(...words.map((word) => word.width)) : Math.min((room * 0.9) / line, 2.35);
    let x = (-line * scale) / 2;
    words.forEach(({ group, width: w }, i) => {
      group.scale.set(scale, scale, 1);
      if (portrait) group.position.set(-column / 2 + (w * scale) / 2, 1.15 + (2 - i) * scale * 1.62, LETTERS_Z);
      else group.position.set(x + (w * scale) / 2, 1.5, LETTERS_Z);
      group.userData.y = group.position.y;
      x += (w + gap) * scale;
    });

    const away = portrait ? 1.35 : 1;
    path = new Glide(portrait ? [
      new Vector3(0, eye, back),
      new Vector3(0, 4.4, 5.8),
      new Vector3(-2.3, 4.7, 3.1),
      new Vector3(-1.7, 5, 4.3),
      new Vector3(1, 4.4, 4.4),
      new Vector3(6.2, 5, 5.2),
      new Vector3(PLATE.x, PLATE.y + 7.4, 5.6),
      new Vector3(PLATE.x, PLATE.y + 7.1, 5.3),
    ] : [
      new Vector3(0, eye, back),
      new Vector3(0, 3.1, 5.6 * away),
      new Vector3(-2.3, 3.5 * away, 2.6 * away),
      new Vector3(-1.7, 3.6 * away, 4.1 * away),
      new Vector3(1, 3 * away, 4 * away),
      new Vector3(6.2, 3.5 * away, 5.1 * away),
      new Vector3(PLATE.x, PLATE.y + 5.7 * away, 5.4 * away),
      new Vector3(PLATE.x, PLATE.y + 5.5 * away, 5.1 * away),
    ]);
    gaze = new Glide([
      new Vector3(0, portrait ? 3.3 : 1.95, -1),
      new Vector3(0, 1.1, -0.4),
      new Vector3(-2.3, 0.5, -0.1),
      new Vector3(-1.7, 0.85, 0),
      new Vector3(1, 0.95, 0),
      new Vector3(6.2, 1, -0.1),
      PLATE.clone().add(new Vector3(0, 0.2, 0.15)),
      PLATE.clone().add(new Vector3(0, 0.2, 0.15)),
    ]);
    sparks.uniforms.dot.value = 4.2 * Math.min(devicePixelRatio, 1.5);
    camera.updateProjectionMatrix();
  }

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
    glow: { sky: studio("#1d1618", new Color(1.5, 0.34, 0.06), new Color(1.9, 1.6, 1.5)), strength: 0.22 },
    frame(time, delta) {
      at = travel(controls.progress, delta);
      px = ease(px, controls.pointerX, 3, delta);
      py = ease(py, controls.pointerY, 3, delta);
      path.getPoint(at, camera.position);
      camera.position.x += px * 0.35;
      camera.position.y -= py * 0.18;
      camera.lookAt(gaze.getPoint(at, look));
      // Words sit at the lower left, so the picture moves out of their way.
      const aside = smooth(at, 0.14, 0.3);
      camera.setViewOffset(view.width, view.height, portrait ? 0 : -view.width * (0.13 + smooth(at, 0.7, 0.85) * 0.05) * aside, portrait ? view.height * 0.13 * aside : 0, view.width, view.height);

      // The first coals catch as you arrive. Scrolling spreads the fire.
      const caught = smooth(time, 0.1, 1.8);
      const spread = caught * 4.4 + smooth(at, 0.05, 0.34) * 7;
      const flicker = 1 + Math.sin(time * 7.3) * 0.05 + Math.sin(time * 12.7) * 0.04;
      const cooked = smooth(at, 0.4, 0.64);
      grill.set(time, spread, smooth(at, 0.12, 0.46), cooked);
      embers.forEach((light, i) => {
        light.intensity = smooth(spread - Math.abs(light.position.x + 1.4), 1, 4.5) * (1.9 - smooth(at, 0.12, 0.26) * 0.9) * (flicker + Math.sin(time * 5 + i * 2) * 0.05);
      });
      // Pale light on the coals, or grey ash would look brown in the glow
      hood.intensity = smooth(at, 0.1, 0.24) * 30 + smooth(at, 0.36, 0.5) * 12;
      lamp.intensity = smooth(at, 0.6, 0.78) * 82;
      paint.emissiveIntensity = caught * (0.62 + (flicker - 1) * 0.8);

      // The headline goes the way of the smoke: it lifts and thins out before the camera reaches it.
      const gone = smooth(at, 0.045, 0.12);
      paint.opacity = 1 - gone;
      words.forEach(({ group }) => {
        group.visible = gone < 1;
        group.position.y = group.userData.y + gone * 0.9;
        group.children.forEach((letter) => (letter.castShadow = gone === 0));
      });

      grill.skewers.forEach((one, i) => {
        const down = smooth(at, 0.35 + i * 0.012, 0.47 + i * 0.012);
        one.visible = down > 0.001;
        one.position.y = TRAY.bars + 0.05 + (1 - down) * 2.6;
        // Turned by hand: a quarter turn at a time, one after another
        const turns = (at - 0.47) * 17 - i * 0.22;
        const whole = Math.floor(turns);
        one.rotation.z = turns > 0 ? (whole + smooth(turns - whole, 0.2, 1)) * (Math.PI / 2) : 0;
      });

      const hiss = smooth(at, 0.4, 0.5);
      haze.uniforms.time.value = steam.uniforms.time.value = sparks.uniforms.time.value = time;
      haze.uniforms.amount.value = caught * (0.62 - smooth(at, 0.12, 0.26) * 0.4 + hiss * 0.3);
      steam.uniforms.amount.value = smooth(at, 0.7, 0.85) * 0.42;
      steam.uniforms.heat.value = 0;
      sparks.uniforms.reach.value = spread;
      sparks.uniforms.amount.value = caught * (0.5 + hiss * 0.5);
    },
  });
}
