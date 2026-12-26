const WALL = "#6b2a4a";
const DARK = "#2b1430";
const LIT = "#f5b83d";
const floors = [560, 440, 320, 200];

/** Our building, cut open so you can see the stairs. The lantern climbs as you scroll. */
export function Building() {
  return (
    <svg viewBox="0 0 440 700" aria-hidden className="building">
      <circle cx="350" cy="70" r="34" fill="#fbefc6" />
      <circle cx="364" cy="60" r="30" fill="#101b3d" />
      <path d="M40 200h360v480H40z" fill={WALL} />
      <path d="M28 192h384v12H28z M0 680h440v6H0z" fill="#fbefc6" />
      {/* Stairwell */}
      <path d="M150 204h140v476H150z" fill={DARK} />
      {floors.map((y, i) => (
        <g key={y}>
          <path
            d={i % 2 ? `M280 ${y + 120}l-120 -120` : `M160 ${y + 120}l120 -120`}
            stroke="#fbefc6" strokeWidth="7" strokeDasharray="7 5"
          />
          {i < 3 && <path d={i % 2 ? `M150 ${y}h30v6h-30z` : `M260 ${y}h30v6h-30z`} fill="#fbefc6" />}
          {[70, 320].map((x, side) => (
            <path key={x} d={`M${x} ${y + 88}v-34q0-16 25-28 25 12 25 28v34z`} fill={(i + side) % 3 === 1 ? LIT : DARK} />
          ))}
        </g>
      ))}
      {/* The door, and the roof with its table and lights */}
      <path d="M160 680v-52q0-20 24-34 24 14 24 34v52z" fill="#e8502a" />
      <path d="M52 96h6v96h-6z M384 96h6v96h-6z M70 158h70v7H70z M76 165h6v27h-6z M128 165h6v27h-6z M310 158h64v7h-64z M316 165h6v27h-6z M362 165h6v27h-6z" fill="#fbefc6" />
      <path d="M55 100Q220 172 387 100" fill="none" stroke="#fbefc6" strokeWidth="2.5" />
      {[[95, 116], [140, 129], [186, 136], [232, 137], [278, 132], [324, 122], [360, 111]].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="8" fill={LIT} />
      ))}
      <g className="building-lantern">
        <circle r="30" fill={LIT} opacity="0.35" />
        <circle r="12" fill={LIT} />
      </g>
    </svg>
  );
}
