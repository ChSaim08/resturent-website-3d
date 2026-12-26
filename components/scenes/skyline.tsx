/**
 * Rooftops of an imagined old city, drawn in three depths.
 * Kept free of real landmarks because the restaurant is fictional.
 */

const FAR = "#c98d86";
const MID = "#80466b";
const NEAR = "#2b1430";
const LIT = "#f5b83d";

type House = { x: number; w: number; top: number; lit?: number[]; stair?: boolean };

const houses: House[] = [
  { x: -10, w: 150, top: 262, lit: [1] },
  { x: 132, w: 108, top: 214, lit: [0, 3], stair: true },
  { x: 236, w: 170, top: 286 },
  { x: 402, w: 118, top: 232, lit: [2] },
  { x: 516, w: 146, top: 276, lit: [0], stair: true },
  { x: 658, w: 104, top: 226, lit: [1, 2] },
  { x: 758, w: 176, top: 290 },
  { x: 930, w: 124, top: 240, lit: [3], stair: true },
  { x: 1050, w: 152, top: 280, lit: [1] },
  { x: 1198, w: 112, top: 218, lit: [0, 2] },
  { x: 1306, w: 168, top: 272, stair: true },
  { x: 1470, w: 150, top: 236, lit: [1, 2] },
];

function Minaret({ x, top }: { x: number; top: number }) {
  return (
    <path
      d={`M${x - 9} 420V${top + 62}h-6v-9h6v-26h-5v-7h5c0-12 5-17 9-24 4 7 9 12 9 24h5v7h-5v26h6v9h-6V420z M${x - 1} ${top - 4}h2v-16h-2z`}
    />
  );
}

function Dome({ x, r, base }: { x: number; r: number; base: number }) {
  return (
    <path
      d={`M${x - r} 420V${base}c${-r * 0.22} ${-r * 0.75} ${r * 0.45} ${-r * 1.05} ${r} ${-r * 1.5}c${r * 0.55} ${r * 0.45} ${r * 1.22} ${r * 0.75} ${r} ${r * 1.5}V420z M${x - 1.5} ${base - r * 1.45}h3v-20h-3z`}
    />
  );
}

/** Pointed-arch windows, some already lit. */
function HouseShape({ x, w, top, lit = [], stair }: House) {
  const columns = Math.floor((w - 24) / 30);
  const start = x + (w - columns * 30) / 2 + 8;
  return (
    <g>
      <path d={`M${x} 520V${top}h${w}V520z M${x - 4} ${top}h${w + 8}v7h${-w - 8}z`} fill={MID} />
      {stair && <path d={`M${x + 14} ${top}v-34h38v34z M${x + 10} ${top - 38}h46v5h-46z`} fill={MID} />}
      {Array.from({ length: columns }, (_, i) => {
        const wx = start + i * 30;
        return (
          <path
            key={i}
            d={`M${wx} ${top + 58}v-20q0-9 7-14 7 5 7 14v20z`}
            fill={lit.includes(i) ? LIT : "#663459"}
          />
        );
      })}
    </g>
  );
}

function Kite({ x, y, s, fill, tail }: { x: number; y: number; s: number; fill: string; tail: string }) {
  return (
    <g>
      <path d={tail} fill="none" stroke={NEAR} strokeWidth="1" opacity="0.55" />
      <path d={`M${x} ${y - s}L${x + s} ${y}L${x} ${y + s}L${x - s} ${y}z`} fill={fill} />
      <path d={`M${x} ${y + s}l${-s * 0.35} ${s * 0.45}h${s * 0.7}z`} fill={NEAR} />
    </g>
  );
}

export function Skyline({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      className={className}
      viewBox="0 0 1600 384"
      preserveAspectRatio="xMidYMax slice"
      overflow="visible"
    >
      <g className="sky-far" fill={FAR}>
        <Minaret x={96} top={96} />
        <Minaret x={330} top={128} />
        <Dome x={214} r={48} base={232} />
        <Dome x={706} r={40} base={236} />
        <Minaret x={620} top={134} />
        <Minaret x={1010} top={112} />
        <Dome x={1130} r={56} base={226} />
        <Minaret x={1250} top={112} />
        <Dome x={1440} r={38} base={236} />
        <path d="M0 236h140v-18h60v18h180v-24h90v24h120v-14h150v14h190v-22h80v22h230v-16h110v16h250V420H0z" />
      </g>

      <g className="sky-mid">
        {houses.map((house) => (
          <HouseShape key={house.x} {...house} />
        ))}
      </g>

      <Kite x={150} y={-150} s={20} fill="#e8502a" tail="M150 -130C160 10 120 120 172 176" />
      <Kite x={862} y={-196} s={14} fill="#3a1a40" tail="M862 -182C850 -20 870 160 960 206" />

      {/* Our rooftop: parapet, string lights, a table already laid. */}
      <g fill={NEAR}>
        <path d="M0 372h1600V560H0z M0 360h1600v8H0z" />
        {Array.from({ length: 81 }, (_, i) => (
          <path key={i} d={`M${i * 20 + 7} 366h6v10h-6z`} />
        ))}
        <path d="M286 204h7V364h-7z M1314 204h7V364h-7z" />
        <path d="M730 318h140v7H730z M744 325h6v38h-6z M850 325h6v38h-6z" />
        <path d="M684 296h6v67h-6z M684 334h34v6h-34z M712 334h6v29h-6z" />
        <path d="M910 296h6v67h-6z M882 334h34v6h-34z M882 334h6v29h-6z" />
        <path d="M772 318c-6-14 0-20 8-22v-4h6v4c8 2 14 8 8 22z M824 318v-14h12v14z" />
      </g>
      <path d="M290 206Q545 292 803 222Q1060 292 1317 206" fill="none" stroke={NEAR} strokeWidth="2.5" />
      <g fill={LIT}>
        {[
          [350, 229], [416, 246], [482, 257], [548, 260], [614, 257], [680, 248], [746, 235],
          [862, 235], [928, 248], [994, 257], [1060, 260], [1126, 257], [1192, 246], [1258, 229],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="6" />
        ))}
      </g>
    </svg>
  );
}
