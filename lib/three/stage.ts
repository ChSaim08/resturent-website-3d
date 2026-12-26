import {
  type Camera, HalfFloatType, type Light, NeutralToneMapping, type Object3D, PCFShadowMap, PMREMGenerator, Scene, Vector2, Vector3,
  WebGLRenderer, WebGLRenderTarget,
} from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { isStill } from "@/lib/page-state";

/** Scenes need this long to arrive before they can be held still. */
const ARRIVED = 4;

type Options = {
  canvas: HTMLCanvasElement;
  scene: Scene;
  camera: Camera;
  /** Called before every picture. `time` is in seconds and only runs while on screen. Return true to draw shadows again. */
  frame: (time: number, delta: number) => boolean | void;
  resize: (width: number, height: number) => void;
  /** Shadows are drawn only until this many seconds, while things are still moving into place. */
  shadowsUntil?: number;
  /** Adds real light bleed around lamps, and lets this sky light the scene. */
  glow?: { sky: Object3D; strength: number };
};

/**
 * Draws a scene only while it is on screen, and lowers its resolution
 * on computers and phones that cannot keep up.
 */
export async function createStage({ canvas, scene, camera, frame, resize, shadowsUntil = 0, glow }: Options) {
  // Phones have small, sharp screens and weaker graphics, so they get by with lighter smoothing.
  const phone = innerWidth < 768;
  // With glow the smoothing happens in the composer, so the canvas itself needs none.
  const renderer = new WebGLRenderer({ canvas, antialias: !glow, alpha: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = shadowsUntil > 0;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  let composer: EffectComposer | undefined;
  let bloom: UnrealBloomPass | undefined;
  let environment: WebGLRenderTarget | undefined;
  if (glow) {
    renderer.toneMapping = NeutralToneMapping;
    const { parent } = glow.sky;
    const alone = new Scene();
    alone.add(glow.sky);
    const generator = new PMREMGenerator(renderer);
    environment = generator.fromScene(alone, 0.02, 0.1, 1000);
    generator.dispose();
    parent?.add(glow.sky);
    scene.environment = environment.texture;
    composer = new EffectComposer(renderer, new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: phone ? 2 : 4 }));
    composer.addPass(new RenderPass(scene, camera));
    bloom = new UnrealBloomPass(new Vector2(1, 1), glow.strength, 0.35, 1);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }
  const picture = () => (composer ? composer.render() : renderer.render(scene, camera));
  let density = Math.min(devicePixelRatio, phone ? (glow ? 1.5 : 1.75) : glow ? 1.5 : 2);
  let request = 0;
  let last = 0;
  let time = 0;
  let slow = 0;
  let drawn = 0;

  function fit() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    renderer.setPixelRatio(density);
    renderer.setSize(width, height, false);
    composer?.setPixelRatio(density);
    composer?.setSize(width, height);
    // Light bleed is soft anyway, so a small picture is enough for it.
    bloom?.setSize(width * (phone ? 0.35 : 0.45), height * (phone ? 0.35 : 0.45));
    resize(width, height);
    if (!request) picture();
  }

  function draw(now: number) {
    const raw = last ? now - last : 16;
    last = now;
    // The first seconds are busy with loading, so they say nothing about the device.
    if (time > 2.5) slow = slow * 0.95 + (raw > 40 && raw < 200 ? 0.05 : 0);
    if (slow > 0.6 && density > 1) {
      density = Math.max(1, density - 0.5);
      slow = 0;
      fit();
    }
    const delta = Math.min(raw, 100) / 1000;
    if (time < ARRIVED || !isStill()) time += delta;
    if (frame(time, delta)) renderer.shadowMap.needsUpdate = true;
    drawn++;
    // A big city is costly to shade, so its shadows follow at a quarter of the pace.
    if (time < shadowsUntil && (!glow || drawn % 4 === 0)) renderer.shadowMap.needsUpdate = true;
    picture();
    request = requestAnimationFrame(draw);
  }

  const seen = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !request) {
      last = 0;
      request = requestAnimationFrame(draw);
    } else if (!entry.isIntersecting) {
      cancelAnimationFrame(request);
      request = 0;
    }
  });
  const sized = new ResizeObserver(fit);
  // Shaders are prepared in the background, so the first picture does not freeze the page.
  renderer.setRenderTarget(composer?.readBuffer ?? null);
  await renderer.compileAsync(scene, camera);
  renderer.setRenderTarget(null);
  fit();
  seen.observe(canvas);
  sized.observe(canvas);

  return () => {
    seen.disconnect();
    sized.disconnect();
    cancelAnimationFrame(request);
    scene.traverse(release);
    composer?.passes.forEach((pass) => pass.dispose());
    composer?.dispose();
    environment?.dispose();
    renderer.dispose();
  };
}

function release(object: Object3D) {
  if ((object as Light).isLight) (object as Light).dispose();
  const { geometry, material } = object as Object3D & {
    geometry?: { dispose(): void };
    material?: { dispose(): void } | { dispose(): void }[];
  };
  geometry?.dispose();
  [material ?? []].flat().forEach((one) => one.dispose());
}

/** Returns a function that lets the page breathe whenever the current slice of work has run long enough. */
export function slices(budget = 10) {
  let start = performance.now();
  return async () => {
    if (performance.now() - start < budget) return;
    await new Promise((resolve) => setTimeout(resolve));
    start = performance.now();
  };
}

/** Moves smoothly towards a target at the same speed on any screen. */
export const ease = (from: number, to: number, speed: number, delta: number) =>
  from + (to - from) * (1 - Math.exp(-speed * delta));

export const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));

/** How far through [from, to] a value is, softened at both ends. */
export function smooth(value: number, from: number, to: number) {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
}

/**
 * A camera path through a few points. It never overshoots a point and never changes
 * speed suddenly, so the camera glides however unevenly the points are spaced.
 */
export class Glide {
  constructor(readonly points: Vector3[]) {}

  getPoint(t: number, target = new Vector3()) {
    const { points } = this;
    const last = points.length - 1;
    const along = clamp(t) * last;
    const i = Math.min(Math.floor(along), last - 1);
    const f = along - i;
    const slope = (at: number, axis: "x" | "y" | "z") => {
      if (at === 0 || at === last) return 0;
      const before = points[at][axis] - points[at - 1][axis];
      const after = points[at + 1][axis] - points[at][axis];
      return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
    };
    for (const axis of ["x", "y", "z"] as const) {
      const a = points[i][axis];
      const b = points[i + 1][axis];
      target[axis] =
        a * (1 + 2 * f) * (1 - f) ** 2 + slope(i, axis) * f * (1 - f) ** 2 + b * f * f * (3 - 2 * f) + slope(i + 1, axis) * f * f * (f - 1);
    }
    return target;
  }
}

/** Follows a target the way a heavy camera does: it eases in, eases out and never snaps. */
export function follow(value: number, seconds = 0.26) {
  let speed = 0;
  return (target: number, delta: number) => {
    const pull = 2 / seconds;
    const fade = Math.exp(-pull * delta);
    const gap = value - target;
    const push = (speed + pull * gap) * delta;
    speed = (speed - pull * push) * fade;
    value = target + (gap + push) * fade;
    return value;
  };
}
