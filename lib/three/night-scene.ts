import {
  AdditiveBlending, BufferGeometry, DirectionalLight, Fog, HemisphereLight, Mesh, MeshBasicMaterial,
  PerspectiveCamera, PointLight, Points, PointsMaterial, Scene, Shape, ShapeGeometry, Sprite, SpriteMaterial, Vector3,
} from "three";
import { buildCity, CLOTH_Y, ROOF } from "./city";
import { createSky } from "./sky";
import { createStage, ease, follow, Glide, smooth } from "./stage";
import { tableShadows } from "./table-shadows";
import { glowTexture } from "./textures";

export type NightControls = { progress: number; pointerX: number; pointerY: number; onTravel?: (at: number) => void };

/** A disc with a smaller disc taken out of its upper right. */
function crescent(r: number) {
  const away = r * 0.5;
  const bite = r * 0.8;
  const facing = 0.55;
  // Where the two circles cross, seen from the middle of each.
  const outer = Math.acos((r * r + away * away - bite * bite) / (2 * r * away));
  const inner = Math.PI - Math.acos((bite * bite + away * away - r * r) / (2 * bite * away));
  const shape = new Shape();
  shape.absarc(0, 0, r, facing + outer, facing - outer + Math.PI * 2, false);
  shape.absarc(Math.cos(facing) * away, Math.sin(facing) * away, bite, facing - inner + Math.PI * 2, facing + inner, true);
  return new ShapeGeometry(shape, 64);
}

/** Rise from the table, over a city turning its lights on, up to the moon. */
export async function nightScene(canvas: HTMLCanvasElement, controls: NightControls) {
  const scene = new Scene();
  const camera = new PerspectiveCamera(38, 1, 0.1, 900);
  const sky = createSky(
    { top: "#101b3d", middle: "#3a2458", low: "#8a3f62", cloud: "#8a4f7a", shade: "#2a1c4a" },
    { top: "#101b3d", middle: "#101b3d", low: "#4a2850", cloud: "#2c2a5c", shade: "#16204a" },
    { clouds: 0.7 },
  );
  const fog = new Fog(sky.horizon, 40, 165);
  scene.fog = fog;
  const city = await buildCity({ night: true });

  const moonlight = new DirectionalLight("#8fa6ff", 1.25);
  moonlight.position.set(-60, 48, 24);
  moonlight.castShadow = true;
  moonlight.shadow.mapSize.set(2048, 2048);
  Object.assign(moonlight.shadow.camera, { left: -60, right: 60, top: 50, bottom: -50, near: 1, far: 190 });
  moonlight.shadow.normalBias = 0.12;
  const focus = tableShadows(moonlight, new Vector3(ROOF.x, CLOTH_Y, ROOF.z));
  const lamp = new PointLight("#ffb765", 95, 40, 1.7);
  lamp.position.set(ROOF.x, ROOF.y + 5.2, ROOF.z);
  // Warm light that spills up from the lanes
  const lanes = [[-27, -12], [27, -14]].map(([x, z]) => {
    const spill = new PointLight("#ff8a3c", 190, 58, 1.6);
    spill.position.set(x, 11, z + 8);
    return spill;
  });
  scene.add(sky.mesh, city.group, moonlight, lamp, ...lanes, new HemisphereLight("#6f78d8", "#4d2a5c", 0.95));
  scene.environmentIntensity = 0.45;
  sky.uniforms.warmth.value = 0;

  const moon = new Mesh(crescent(9), new MeshBasicMaterial({ color: "#fbefc6", fog: false }));
  const glow = new Sprite(new SpriteMaterial({
    map: glowTexture(), color: "#f5d58a", fog: false, transparent: true, opacity: 0.14, depthWrite: false, blending: AdditiveBlending,
  }));
  glow.scale.setScalar(70);
  scene.add(moon, glow);

  const scatter = (i: number, salt: number) => Math.abs((Math.sin(i * 127.1 + salt) * 43758.5453) % 1);
  const stars = Array.from({ length: 460 }, (_, i) => {
    const height = 0.13 + scatter(i, 3) * 0.85;
    const turn = scatter(i, 71) * Math.PI * 2;
    const flat = Math.sqrt(1 - height * height);
    return new Vector3(Math.cos(turn) * flat, height, Math.sin(turn) * flat).multiplyScalar(360);
  });
  const starlight = new PointsMaterial({ color: "#fbefc6", size: 2.2, sizeAttenuation: false, fog: false, transparent: true });
  scene.add(new Points(new BufferGeometry().setFromPoints(stars), starlight));

  const path = new Glide([
    new Vector3(ROOF.x, CLOTH_Y + 5.2, ROOF.z + 0.14),
    new Vector3(0.6, 11, ROOF.z + 8),
    new Vector3(3, 15, ROOF.z + 20),
    new Vector3(1.4, 19, ROOF.z + 34),
    new Vector3(0, 24, ROOF.z + 38),
  ]);
  const gaze = new Glide([
    new Vector3(ROOF.x, CLOTH_Y, ROOF.z),
    new Vector3(0.6, 5.5, ROOF.z - 3),
    new Vector3(2, 6, 2),
    new Vector3(0, 17, -30),
    new Vector3(0, 70, -60),
  ]);

  // A phone starts a little way into the climb, past the bare middle of the cloth.
  let skip = 0;
  // Where the moon ends up: higher on a phone, clear of the headline.
  let high = 81;
  const wanted = () => skip + controls.progress * (1 - skip);
  let at = wanted();
  const travel = follow(at);
  let px = 0;
  let py = 0;
  const look = new Vector3();
  return createStage({
    canvas,
    scene,
    camera,
    shadowsUntil: 0.2,
    glow: { sky: sky.mesh, strength: 0.24 },
    resize(width, height) {
      camera.aspect = width / height;
      const portrait = camera.aspect < 0.85;
      camera.fov = portrait ? 58 : 38;
      skip = portrait ? 0.17 : 0;
      high = portrait ? 103 : 81;
      // Tall screens must look further up before the city leaves the picture.
      gaze.points[4].y = portrait ? 97 : 72;
      const half = Math.tan((camera.fov * Math.PI) / 360);
      path.points[0].y = CLOTH_Y + Math.min(3.7 / (2 * half), 11 / (2 * half * camera.aspect));
      camera.updateProjectionMatrix();
    },
    frame(time, delta) {
      at = travel(wanted(), delta);
      controls.onTravel?.(at);
      px = ease(px, controls.pointerX, 3, delta);
      py = ease(py, controls.pointerY, 3, delta);
      const wide = smooth(at, 0.15, 0.45);
      path.getPoint(at, camera.position);
      camera.position.x += px * 3 * wide;
      camera.position.y -= py * 1.5 * wide;
      camera.lookAt(gaze.getPoint(at, look));

      // The moon climbs with the camera and ends in the middle of the sky.
      const climb = smooth(at, 0.35, 1);
      moon.position.set(16 - climb * 16, 24 + climb * climb * high, -120);
      moon.lookAt(camera.position);
      glow.position.copy(moon.position);
      sky.uniforms.time.value = time;
      sky.set(smooth(at, 0.4, 0.95));
      fog.color.copy(sky.horizon);
      starlight.opacity = smooth(at, 0.2, 0.7) * (0.85 + Math.sin(time * 1.4) * 0.1);
      city.setLights(0.25 + smooth(at, 0.05, 0.65) * 1.3);
      city.update(time);
      return focus(at < 0.08);
    },
  });
}
