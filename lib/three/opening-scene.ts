import {
  AdditiveBlending, CircleGeometry, Color, DirectionalLight, Fog, HemisphereLight, Mesh, MeshBasicMaterial,
  PerspectiveCamera, Scene, Sprite, SpriteMaterial, Vector3,
} from "three";
import { buildCity, CLOTH_Y, ROOF } from "./city";
import { buildSign } from "./sign";
import { createSky } from "./sky";
import { createStage, ease, follow, Glide, smooth } from "./stage";
import { tableShadows } from "./table-shadows";
import { glowTexture } from "./textures";

const SIGN = { width: 42, z: -7, y: 3.4 };

export type OpeningControls = { progress: number; pointerX: number; pointerY: number; stripHeight: number; onTravel?: (at: number) => void };

/** Fly from the skyline, past the sign, down to the laid table. */
export async function openingScene(canvas: HTMLCanvasElement, controls: OpeningControls) {
  const scene = new Scene();
  const camera = new PerspectiveCamera(32, 1, 0.1, 900);
  const sky = createSky(
    { top: "#86b9d8", middle: "#f6dcae", low: "#f5a765", cloud: "#ffe9cf", shade: "#e39a86" },
    { top: "#7a6a9c", middle: "#ef9a62", low: "#ee7a42", cloud: "#ffb07a", shade: "#9c4f6c" },
  );
  const fog = new Fog(sky.horizon, 50, 190);
  scene.fog = fog;

  const city = await buildCity({ night: false });
  const sign = await buildSign(SIGN.width);
  sign.group.position.set(0, SIGN.y, SIGN.z);

  const sun = new Mesh(new CircleGeometry(12.5, 72), new MeshBasicMaterial({ color: new Color(1.02, 0.27, 0.07), fog: false }));
  const flare = new Sprite(new SpriteMaterial({ map: glowTexture(), color: "#ff9a4a", fog: false, transparent: true, opacity: 0.26, depthWrite: false, blending: AdditiveBlending }));

  // The light rakes across the fronts, so every shutter and balcony throws a shadow.
  const light = new DirectionalLight("#ffb877", 4.2);
  light.position.set(74, 42, 26);
  light.castShadow = true;
  light.shadow.mapSize.setScalar(innerWidth < 768 ? 2048 : 4096);
  Object.assign(light.shadow.camera, { left: -64, right: 64, top: 52, bottom: -52, near: 1, far: 200 });
  light.shadow.normalBias = 0.07;
  light.shadow.bias = -0.0004;
  light.shadow.radius = 2.5;
  const air = new HemisphereLight("#cfdcf5", "#9a5a5e", 1.25);
  scene.add(sky.mesh, sun, flare, city.group, sign.group, light, air);
  const day = air.color.clone();
  const dusk = new Color("#fff1e2");

  const table = new Vector3(ROOF.x, CLOTH_Y, ROOF.z);
  const focus = tableShadows(light, table);
  let path: Glide;
  let gaze: Glide;
  let distance = 60;
  let size = { width: 1, height: 1 };

  function resize(width: number, height: number) {
    size = { width, height };
    const portrait = width / height < 0.85;
    camera.aspect = width / height;
    camera.fov = portrait ? 50 : 32;
    const half = Math.tan((camera.fov * Math.PI) / 360);
    distance = Math.max(SIGN.width / (portrait ? 0.95 : 0.72) / (2 * half * camera.aspect), 46);
    const seen = Math.min(distance / 60, 1.4);
    // Close enough that the cloth fills the picture, whatever its shape.
    const above = Math.min(3.7 / (2 * half), 11 / (2 * half * camera.aspect));
    // As tall as the space above the dark strip allows.
    sign.stretch(portrait ? Math.min(1.75, Math.max(1, 1.2 * ((height - controls.stripHeight) / width))) : 1);
    // On a phone the camera climbs over the sign, so its letters are never cut off at the sides.
    path = new Glide(portrait ? [
      new Vector3(0, 21, SIGN.z + 3 + distance),
      new Vector3(0, 40, SIGN.z + distance * 0.98),
      new Vector3(0, 33, ROOF.z + 25),
      new Vector3(0, 19, ROOF.z + 9),
      new Vector3(0, CLOTH_Y + above, ROOF.z + 0.14),
    ] : [
      new Vector3(0, 11.5, SIGN.z + 3 + distance),
      new Vector3(-3.5 * seen, 16, SIGN.z + distance * 0.72),
      new Vector3(-3, 14, ROOF.z + 14),
      new Vector3(0, 11.6, ROOF.z + 7.5),
      new Vector3(0, CLOTH_Y + above, ROOF.z + 0.14),
    ]);
    gaze = new Glide(portrait ? [
      new Vector3(0, 15, SIGN.z),
      new Vector3(0, 9, SIGN.z + 10),
      new Vector3(0, 5, ROOF.z - 6),
      table.clone().add(new Vector3(0, 0, -0.8)),
      table,
    ] : [
      new Vector3(0, 11, SIGN.z),
      new Vector3(-2.5 * seen, 11, SIGN.z),
      new Vector3(-2.2, 6.8, ROOF.z - 8),
      table.clone().add(new Vector3(0, 0, -0.6)),
      table,
    ]);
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
    shadowsUntil: 1.7,
    glow: { sky: sky.mesh, strength: 0.2 },
    frame(time, delta) {
      at = travel(controls.progress, delta);
      controls.onTravel?.(at);
      px = ease(px, controls.pointerX, 3, delta);
      py = ease(py, controls.pointerY, 3, delta);
      const wide = 1 - smooth(at, 0.35, 0.8);

      // The camera starts a little high and settles, like taking the last stair.
      const arrive = 1 - smooth(time, 0, 2);
      // The flight ends early, so the headline has a still table to sit on.
      const flown = Math.min(1, at / 0.88);
      path.getPoint(flown, camera.position);
      camera.position.x += px * 5 * wide;
      camera.position.y += (py * -2 + arrive * 6) * wide;
      camera.lookAt(gaze.getPoint(flown, look));

      // Keep the picture centred above the dark strip until it slides away.
      const lift = controls.stripHeight * 0.5 * (1 - smooth(at, 0.02, 0.3));
      camera.setViewOffset(size.width, size.height, 0, lift, size.width, size.height);

      const evening = smooth(at, 0.05, 0.75);
      sun.position.set(17, 20 - smooth(at, 0, 0.7) * 13 + arrive * 6, -150);
      sun.scale.setScalar(1.25 + distance / 260);
      sun.lookAt(camera.position);
      flare.position.copy(sun.position).setZ(-148);
      flare.scale.setScalar(120);
      sky.uniforms.sun.value.copy(sun.position).sub(camera.position);
      sky.uniforms.time.value = time;
      sky.set(evening);
      fog.color.copy(sky.horizon);
      fog.near = camera.position.distanceTo(look.set(0, 6, SIGN.z)) * 0.85;
      fog.far = fog.near + 175;
      light.intensity = 4.2 - evening * 1.3;
      // Blue skylight turns food grey and yellow cloth green, so it warms up on the way to the table.
      const close = smooth(at, 0.4, 0.8);
      air.color.lerpColors(day, dusk, close);
      air.intensity = 1.25 + close * 0.55;
      scene.environmentIntensity = 0.55 - close * 0.3;
      city.setLights(0.18 + evening * 0.6);
      city.update(time);

      sign.letters.forEach((letter, i) => {
        letter.position.y = -((1 - Math.min(1, Math.max(0, (time + 0.1 - i * 0.1) / 1.5))) ** 4) * 27;
      });
      sign.light(smooth(time, 0.9, 2.8), time);
      return focus(at > 0.78);
    },
  });
}
