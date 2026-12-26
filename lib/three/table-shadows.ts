import type { DirectionalLight, Vector3 } from "three";

/**
 * One shadow picture covers the whole city, which is too coarse for a plate of food.
 * Over the table it is spent on the table alone. Returns true when shadows must be drawn again.
 */
export function tableShadows(light: DirectionalLight, table: Vector3) {
  const { camera, normalBias, bias, radius } = light.shadow;
  const far = { left: camera.left, right: camera.right, top: camera.top, bottom: camera.bottom };
  const home = light.position.clone();
  let near = false;
  return (wanted: boolean) => {
    if (wanted === near) return false;
    near = wanted;
    // The lamp moves along with its target, so the light keeps its direction.
    light.position.copy(home);
    light.target.position.set(0, 0, 0);
    if (near) {
      light.position.add(table);
      light.target.position.copy(table);
    }
    light.target.updateMatrixWorld();
    Object.assign(camera, near ? { left: -7.5, right: 7.5, top: 7.5, bottom: -7.5 } : far);
    light.shadow.normalBias = near ? 0.008 : normalBias;
    light.shadow.bias = near ? -0.00006 : bias;
    light.shadow.radius = near ? 4 : radius;
    camera.updateProjectionMatrix();
    return true;
  };
}
