import { Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SphereGeometry } from "three";

/** Panels of light that only appear as reflections on wet meat and steel. */
export function studio(walls = "#1c0f1c", below = new Color(2.4, 0.55, 0.1), side = new Color(1.5, 1.4, 2.6)) {
  const room = new Group();
  const panel = (w: number, h: number, colour: Color, x: number, y: number, z: number) => {
    const mesh = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: colour, side: 2 }));
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  };
  room.add(new Mesh(new SphereGeometry(60, 16, 12), new MeshBasicMaterial({ color: walls, side: 1 })));
  panel(14, 5, new Color(5, 3.4, 2.2), 4, 14, -14);
  panel(5, 12, side, -20, 7, 2);
  panel(30, 12, below, 0, -14, 0);
  return room;
}
