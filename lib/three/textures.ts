import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";

/** The same "random" pattern every visit. */
export function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

function paintCanvas(size: number, paint: (context: CanvasRenderingContext2D) => void, colour = true) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  paint(canvas.getContext("2d")!);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = 8;
  if (colour) texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** World size covered by one repeat of the wall textures. */
export const WALL_TILE = 4;

/** Small old-city bricks. Kept pale, because each house tints them. */
export function brickTextures() {
  const rows = 22;
  const across = 7;
  const draw = (relief: boolean) =>
    paintCanvas(512, (context) => {
      const random = seeded(9);
      context.fillStyle = relief ? "#333" : "#a9978a";
      context.fillRect(0, 0, 512, 512);
      const h = 512 / rows;
      const w = 512 / across;
      for (let r = 0; r < rows; r++)
        for (let c = -1; c < across; c++) {
          const tone = 178 + random() * 77;
          const warm = random() * 22;
          context.fillStyle = relief ? `rgb(${tone} ${tone} ${tone})` : `rgb(${tone} ${tone - warm} ${tone - warm * 1.5})`;
          context.fillRect(c * w + (r % 2 ? w / 2 : 0) + 1.6, r * h + 1.6, w - 3.2, h - 3.2);
        }
    }, !relief);
  return { map: draw(false), bumpMap: draw(true) };
}

/** Lime plaster with rain stains and patches. */
export function plasterTexture() {
  return paintCanvas(512, (context) => {
    const random = seeded(23);
    context.fillStyle = "#f1ece6";
    context.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 170; i++) {
      const r = 12 + random() * 60;
      const x = random() * 512;
      const y = random() * 512;
      const blot = context.createRadialGradient(x, y, 0, x, y, r);
      const dark = random() < 0.6;
      blot.addColorStop(0, dark ? "rgb(120 90 80 / 0.13)" : "rgb(255 255 255 / 0.2)");
      blot.addColorStop(1, "rgb(120 90 80 / 0)");
      context.fillStyle = blot;
      context.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 46; i++) {
      context.fillStyle = `rgb(90 60 55 / ${0.04 + random() * 0.07})`;
      context.fillRect(random() * 512, random() * 200, 1 + random() * 5, 80 + random() * 230);
    }
  });
}

/** Tablecloth: plain in the middle, a woven border near the edge. Colours are passed in. */
export function clothTexture(ground: string, thread: string, accent: string) {
  const texture = paintCanvas(1024, (context) => {
    context.fillStyle = ground;
    context.fillRect(0, 0, 1024, 1024);
    context.fillStyle = thread;
    for (const y of [26, 88, 928, 990]) context.fillRect(0, y, 1024, 8);
    for (let x = 0; x < 1024; x += 32)
      for (const y of [61, 963]) {
        context.fillStyle = x % 64 ? thread : accent;
        context.beginPath();
        context.moveTo(x + 16, y - 20);
        context.lineTo(x + 28, y);
        context.lineTo(x + 16, y + 20);
        context.lineTo(x + 4, y);
        context.fill();
      }
  });
  return texture;
}

/** A soft round light, drawn once and reused for every lamp and puff of smoke. */
export function glowTexture() {
  return paintCanvas(64, (context) => {
    const glow = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    glow.addColorStop(0, "rgb(255 255 255 / 1)");
    glow.addColorStop(0.25, "rgb(255 255 255 / 0.45)");
    glow.addColorStop(1, "rgb(255 255 255 / 0)");
    context.fillStyle = glow;
    context.fillRect(0, 0, 64, 64);
  });
}

type Brush = { context: CanvasRenderingContext2D; random: () => number };

/** One petal or leaf: thin paint at the base, thicker at the tip, with a darker vein. */
function petal({ context, random }: Brush, x: number, y: number, long: number, wide: number, turn: number, colour: string, vein: string) {
  context.save();
  context.translate(x, y);
  context.rotate(turn + (random() - 0.5) * 0.12);
  const wash = context.createLinearGradient(0, 0, long, 0);
  wash.addColorStop(0, vein);
  wash.addColorStop(0.42, colour);
  wash.addColorStop(1, colour);
  context.fillStyle = wash;
  context.beginPath();
  context.moveTo(0, 0);
  context.bezierCurveTo(long * 0.25, -wide * 1.1, long * 0.85, -wide, long, 0);
  context.bezierCurveTo(long * 0.85, wide, long * 0.25, wide * 1.1, 0, 0);
  context.fill();
  context.strokeStyle = vein;
  context.lineWidth = Math.max(1.5, wide * 0.09);
  context.stroke();
  context.beginPath();
  context.moveTo(long * 0.15, 0);
  context.lineTo(long * 0.72, 0);
  context.stroke();
  context.restore();
}

/**
 * Blue pottery the way it is painted in Multan: white slip, cobalt and turquoise.
 * The texture wraps round the pot, and `bands` says where the painting goes, from foot (0) to middle (1).
 * `squeeze` is how much narrower the picture gets when it is wrapped.
 */
export function potteryTexture(bands: { vine: [number, number]; rim: [number, number]; lines: number[] }, repeats: number, squeeze: number) {
  const size = 2048;
  const cobalt = "#17338a";
  const deep = "#0d1f5c";
  const turquoise = "#1f97a6";
  return paintCanvas(size, (context) => {
    const random = seeded(31);
    const brush = { context, random };
    context.fillStyle = "#e9e3d2";
    context.fillRect(0, 0, size, size);
    // Glaze pools and thins, and the clay leaves a few specks
    for (let i = 0; i < 150; i++) {
      const [x, y, r] = [random() * size, random() * size, 40 + random() * 170];
      const pool = context.createRadialGradient(x, y, 0, x, y, r);
      pool.addColorStop(0, random() < 0.5 ? "rgb(150 178 186 / 0.16)" : "rgb(214 186 140 / 0.16)");
      pool.addColorStop(1, "rgb(200 200 190 / 0)");
      context.fillStyle = pool;
      context.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 700; i++) {
      context.fillStyle = `rgb(92 66 40 / ${0.1 + random() * 0.35})`;
      context.fillRect(random() * size, random() * size, 1 + random() * 2, 1 + random() * 3);
    }
    const down = (v: number) => size * (1 - v);
    const step = size / repeats;
    /** Draws around a point in true proportions. */
    const at = (x: number, y: number, draw: () => void) => {
      context.save();
      context.translate(x, y);
      context.scale(1, squeeze);
      draw();
      context.restore();
    };

    const [low, high] = bands.vine;
    const middle = (down(low) + down(high)) / 2;
    const reach = (down(low) - down(high)) / 2 / squeeze;
    for (let i = 0; i < repeats; i++) {
      const x = (i + 0.5) * step;
      const r = Math.min(reach * 0.92, step * 0.36);
      for (const shift of [-size, 0, size])
        at(x + shift, middle, () => {
          context.strokeStyle = deep;
          context.lineWidth = r * 0.07;
          context.beginPath();
          context.moveTo(-step / 2, 0);
          context.bezierCurveTo(-step * 0.25, -r * 1.1, step * 0.25, r * 1.1, step / 2, 0);
          context.stroke();
          for (const side of [-1, 1]) {
            petal(brush, side * step * 0.27, side * r * 0.4, r * 0.62, r * 0.17, side * 1.1, turquoise, deep);
            petal(brush, side * step * 0.36, side * r * 0.32, r * 0.55, r * 0.15, side * -1.2, turquoise, deep);
          }
          for (let k = 0; k < 8; k++) petal(brush, 0, 0, r * 0.88, r * 0.24, (k * Math.PI) / 4, k % 2 ? turquoise : cobalt, deep);
          context.fillStyle = "#e9e3d2";
          context.beginPath();
          context.arc(0, 0, r * 0.2, 0, 7);
          context.fill();
          context.fillStyle = deep;
          context.beginPath();
          context.arc(0, 0, r * 0.1, 0, 7);
          context.fill();
        });
    }

    // A row of pointed leaves inside the rim
    const [from, to] = bands.rim;
    const tall = (down(from) - down(to)) / squeeze;
    context.fillStyle = turquoise;
    context.fillRect(0, down(from) - 0.1 * tall * squeeze, size, 0.1 * tall * squeeze);
    const leaves = repeats * 4;
    for (let i = 0; i < leaves; i++)
      at(((i + 0.5) * size) / leaves, down(from) - tall * 0.12 * squeeze, () => petal(brush, 0, 0, tall * 0.8, (size / leaves) * 0.4, -Math.PI / 2, cobalt, deep));

    // Lines put on by hand while the wheel turns: never quite even
    for (const v of bands.lines) {
      context.strokeStyle = cobalt;
      context.lineWidth = 9;
      context.beginPath();
      const shake = random() * 6;
      for (let x = 0; x <= size; x += 16) context.lineTo(x, down(v) + Math.sin((x / size) * Math.PI * 4 + shake) * 2.5 + Math.sin((x / size) * Math.PI * 14 + shake) * 1.2);
      context.stroke();
    }
  });
}

/** Truck-art flowers in a band around the kettle, with brush marks, dots and a few honest chips. */
export function kettleTexture() {
  const size = 2048;
  return paintCanvas(size, (context) => {
    const random = seeded(12);
    const brush = { context, random };
    context.fillStyle = "#eea21c";
    context.fillRect(0, 0, size, size);
    context.fillStyle = "#125a60";
    context.fillRect(0, 760, size, 600);
    // Hand-brushed enamel is never one flat colour
    for (let i = 0; i < 900; i++) {
      const y = random() * size;
      context.fillStyle = random() < 0.5 ? "rgb(255 236 170 / 0.05)" : "rgb(60 16 0 / 0.05)";
      context.fillRect(random() * size - 200, y, 200 + random() * 500, 2 + random() * 7);
    }
    context.fillStyle = "#cf3a1b";
    for (const y of [700, 1384]) context.fillRect(0, y, size, 40);
    const dots = (y: number, r: number, count: number, colour: string) => {
      context.fillStyle = colour;
      for (let i = 0; i < count; i++) {
        context.beginPath();
        context.arc(((i + 0.5) * size) / count, y + (random() - 0.5) * 2, r * (0.88 + random() * 0.24), 0, 7);
        context.fill();
      }
    };
    dots(720, 9, 64, "#fbefc6");
    dots(1404, 9, 64, "#fbefc6");
    dots(796, 6, 128, "#f5b83d");
    dots(1326, 6, 128, "#f5b83d");
    const flower = (x: number, y: number, r: number, light: string, shade: string, heart: string) => {
      for (let i = 0; i < 9; i++) petal(brush, x, y, r, r * 0.27, (i * Math.PI * 2) / 9, light, shade);
      context.fillStyle = heart;
      context.beginPath();
      context.arc(x, y, r * 0.24, 0, 7);
      context.fill();
      context.fillStyle = "rgb(60 16 0 / 0.55)";
      for (let i = 0; i < 9; i++) {
        context.beginPath();
        context.arc(x + Math.cos(i * 0.7) * r * 0.17, y + Math.sin(i * 0.7) * r * 0.17, r * 0.026, 0, 7);
        context.fill();
      }
    };
    for (let i = 0; i < 8; i++) {
      const x = 128 + i * 256;
      for (const side of [-1, 1]) {
        petal(brush, x + 128, 1060, 150, 34, side * 1.15, "#6fae4a", "#23521f");
        petal(brush, x + 128, 1060, 150, 34, Math.PI - side * 1.15, "#86bd55", "#23521f");
      }
      if (i % 2) flower(x, 1060, 142, "#fbefc6", "#dba04a", "#cf3a1b");
      else flower(x, 1060, 142, "#f08aa8", "#b3264d", "#f5b83d");
      flower(x + 128, 1060, 46, "#f5b83d", "#c9671a", "#cf3a1b");
      flower(x, 440, 66, "#d8482a", "#8a1d0c", "#fbefc6");
      petal(brush, x + 70, 440, 90, 20, 0.35, "#2f7d52", "#123f2a");
      petal(brush, x - 70, 440, 90, 20, Math.PI - 0.35, "#2f7d52", "#123f2a");
    }
    for (let i = 0; i < 26; i++) {
      const [x, y, r] = [random() * size, random() < 0.6 ? 1900 + random() * 140 : random() * size, 3 + random() * 8];
      context.fillStyle = "#2a1b1a";
      context.beginPath();
      context.ellipse(x, y, r * 1.5, r, random() * 3, 0, 7);
      context.fill();
    }
  });
}
