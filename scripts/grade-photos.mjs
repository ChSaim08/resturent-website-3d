/**
 * Crops and colour-matches the stock photos so they read as one evening.
 * Usage: node scripts/grade-photos.mjs <folder of originals>
 */
import path from "node:path";
import sharp from "sharp";

const source = process.argv[2];
if (!source) throw new Error("Pass the folder that holds the original photos.");

// crop is [left, top, right, bottom] as fractions. tint is multiplied over the photo.
const recipes = {
  "papdi-chaat": { light: 0.95, tint: "#fff0d8" },
  skewers: { crop: [0, 0.12, 1, 1], light: 0.98, contrast: 1.12, tint: "#ffd9b0", shade: 0.75 },
  embers: { light: 1.15, warmShadows: true },
  "long-table": { crop: [0, 0.08, 1, 0.92], light: 1.5 },
  "shared-dishes": { crop: [0, 0, 0.71, 0.9], light: 1.05 },
  "chicken-pot": { light: 1.1 },
  biryani: { crop: [0, 0.1, 1, 0.79], light: 1.45 },
  chai: { light: 1.05 },
  "string-lights": { crop: [0.1, 0, 1, 0.82], light: 1.25 },
  "gulab-jamun": { light: 0.86, contrast: 1.12, tint: "#ffdcb4", shade: 0.3 },
  "seekh-kebab": { light: 0.95, tint: "#fff0dc" },
  "lamb-chops": { light: 1.12 },
  "paneer-tikka": { light: 1.35 },
  "chicken-karahi": { light: 1.05 },
  "chana-bhatura": { light: 0.92 },
  naan: { light: 1.04, tint: "#fff0dc" },
};

async function grade([name, { crop = [0, 0, 1, 1], light = 1, contrast = 1, tint, shade, warmShadows }]) {
  const file = path.join(source, `${name}.jpg`);
  const { width, height } = await sharp(file).metadata();
  const left = Math.round(width * crop[0]);
  const top = Math.round(height * crop[1]);
  const { data, info } = await sharp(file)
    .extract({
      left,
      top,
      width: Math.round(width * crop[2]) - left,
      height: Math.round(height * crop[3]) - top,
    })
    .resize({ width: 2000, height: 2200, fit: "inside", withoutEnlargement: true })
    .toBuffer({ resolveWithObject: true });

  let photo = sharp(data).modulate({ brightness: light, saturation: 1.04 });
  if (contrast !== 1) photo = photo.linear(contrast, -128 * (contrast - 1));
  // Pull teal shadows towards aubergine.
  if (warmShadows) photo = photo.recomb([[1, 0, 0.15], [0.2, 0.45, 0], [0.1, 0, 0.5]]);

  const layers = [];
  const layer = (fill) =>
    Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${info.width}" height="${info.height}">${fill}</svg>`);
  if (tint) layers.push({ input: layer(`<rect width="100%" height="100%" fill="${tint}"/>`), blend: "multiply" });
  if (shade)
    layers.push({
      input: layer(
        `<linearGradient id="g" x2="0" y2="1"><stop stop-color="#7a2f2a" stop-opacity="${shade}"/><stop offset=".62" stop-color="#7a2f2a" stop-opacity="0"/></linearGradient><rect width="100%" height="100%" fill="url(#g)"/>`,
      ),
      blend: "multiply",
    });

  await photo.composite(layers).jpeg({ quality: 82, mozjpeg: true }).toFile(`public/images/${name}.jpg`);
}

await Promise.all(Object.entries(recipes).map(grade));
