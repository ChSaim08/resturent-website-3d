import { BackSide, Color, Mesh, ShaderMaterial, SphereGeometry, Vector3 } from "three";

export type SkyColours = { top: string; middle: string; low: string; cloud: string; shade: string };

/**
 * The film-like tone curve deepens dark colours. This brightens a colour just
 * enough to come out as written, so the sky meets the page without a seam.
 */
export function exact(colour: string) {
  const c = new Color(colour);
  const least = Math.min(c.r, c.g, c.b);
  const lift = least > 0.04 ? 0.04 : Math.sqrt(least / 6.25) - least;
  return c.setRGB(c.r + lift, c.g + lift, c.b + lift);
}

/** A sky with drifting, sunlit clouds that can blend from one hour to another. */
export function createSky(from: SkyColours, to: SkyColours, { clouds = 1 } = {}) {
  const keys = ["top", "middle", "low", "cloud", "shade"] as const;
  const colours = Object.fromEntries(keys.map((key) => [key, { value: exact(from[key]) }])) as Record<(typeof keys)[number], { value: Color }>;
  const uniforms = { ...colours, sun: { value: new Vector3(0, 0.1, -1) }, warmth: { value: 1 }, time: { value: 0 }, clouds: { value: clouds } };
  const mesh = new Mesh(
    new SphereGeometry(400, 48, 32),
    new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: "varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `
        varying vec3 way;
        uniform vec3 top, middle, low, cloud, shade, sun;
        uniform float warmth, time, clouds;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
        }
        float layers(vec2 p) {
          float v = 0.0, a = 0.5;
          for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.07 + 11.3; a *= 0.5; }
          return v;
        }
        void main() {
          vec3 d = normalize(way);
          float h = d.y;
          vec3 c = mix(low, middle, smoothstep(-0.03, 0.13, h));
          c = mix(c, top, smoothstep(0.07, 0.3, h));
          float near = max(dot(d, normalize(sun)), 0.0);
          c += vec3(1.0, 0.45, 0.16) * (pow(near, 28.0) * 0.28 + pow(near, 6.0) * 0.1) * warmth;
          // Long, flat evening clouds
          vec2 p = vec2(d.x / (abs(h) + 0.16) * 1.5, h * 15.0) + vec2(time * 0.012, 0.0);
          float body = smoothstep(0.5, 0.78, layers(p)) * smoothstep(0.015, 0.1, h) * smoothstep(0.75, 0.3, h) * clouds;
          float under = smoothstep(0.45, 0.8, layers(p + vec2(0.12, 0.35)));
          c = mix(c, mix(cloud, shade, under * 0.75), body * 0.82);
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  );
  // Drawn after the city, so no work is spent on sky that is hidden behind it.
  mesh.renderOrder = 1;
  mesh.frustumCulled = false;
  const pairs = keys.map((key) => [colours[key].value, exact(from[key]), exact(to[key])] as const);
  const set = (amount: number) => pairs.forEach(([value, a, b]) => value.lerpColors(a, b, amount));
  return { mesh, set, uniforms, horizon: colours.low.value };
}
