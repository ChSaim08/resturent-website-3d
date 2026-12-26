export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      {/* The sun sets behind this small horizon as you scroll, then the moon rises. */}
      <svg aria-hidden viewBox="0 0 28 28" className="logo-sky size-7">
        <clipPath id="above-horizon">
          <path d="M0 0h28v22H0z" />
        </clipPath>
        <g clipPath="url(#above-horizon)">
          <circle className="logo-sun" cx="14" cy="12" r="8" />
          <path className="logo-moon" d="M17 4.5A8 8 0 1 0 21.5 15 6.6 6.6 0 1 1 17 4.5Z" />
        </g>
        <path d="M1 23h26" stroke="currentColor" strokeWidth="2" />
      </svg>
      <span className="display text-[2rem] leading-none font-medium">Shaam</span>
      <span lang="ur" dir="rtl" className="urdu text-xl">
        شام
      </span>
    </span>
  );
}
