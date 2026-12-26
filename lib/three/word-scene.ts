import { AmbientLight, Box3, DirectionalLight, Group, Mesh, MeshPhongMaterial, PerspectiveCamera, Scene, Vector3 } from "three";
import { solidLetters } from "./letters";
import { URDU } from "./lettering";
import { createStage, ease, smooth } from "./stage";

export type WordControls = { progress: number; pointerX: number; pointerY: number };

/** شام as a solid object that turns with the page and the mouse. */
export function wordScene(canvas: HTMLCanvasElement, controls: WordControls) {
  const scene = new Scene();
  const camera = new PerspectiveCamera(24, 1, 1, 200);
  const materials = [
    new MeshPhongMaterial({ color: "#ee5429", specular: "#5a1f10", shininess: 30 }),
    new MeshPhongMaterial({ color: "#8c2438", specular: "#e0703f", shininess: 40 }),
  ];
  const strokes = new Group();
  for (const geometry of solidLetters(URDU, 16, 2.2, 0.09)) strokes.add(new Mesh(geometry, materials));
  const bounds = new Box3().setFromObject(strokes);
  const tall = bounds.getSize(new Vector3()).y;
  strokes.position.copy(bounds.getCenter(new Vector3())).negate();
  const word = new Group();
  word.add(strokes);
  const key = new DirectionalLight("#fff0dc", 2.7);
  key.position.set(-8, 10, 20);
  const rim = new DirectionalLight("#ffb04a", 2.4);
  rim.position.set(20, 6, -6);
  scene.add(word, key, rim, new AmbientLight("#f3c9d0", 0.9));

  let px = 0;
  let py = 0;
  let at = 0;
  return createStage({
    canvas,
    scene,
    camera,
    resize(width, height) {
      camera.aspect = width / height;
      const half = Math.tan((camera.fov * Math.PI) / 360);
      camera.position.z = Math.max(tall / 0.86, 18.5 / camera.aspect) / (2 * half) + 1.5;
      camera.updateProjectionMatrix();
    },
    frame(time, delta) {
      px = ease(px, controls.pointerX, 3, delta);
      py = ease(py, controls.pointerY, 3, delta);
      at = ease(at, controls.progress, 8, delta);
      const arrive = 1 - smooth(time, 0, 1.8);
      word.rotation.y = -0.2 - arrive * 0.5 + px * 0.22 + at * 0.4 + Math.sin(time * 0.5) * 0.03;
      word.rotation.x = 0.04 + py * 0.08;
    },
  });
}
