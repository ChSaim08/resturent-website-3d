"use client";

/** Shown inside the site's own header and footer when a page breaks. */
export default function PageError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main id="main" data-tone="aubergine" className="grid min-h-svh content-center gap-6 bg-aubergine px-5 py-28 text-butter md:px-10">
      <h1 className="display text-[clamp(3.8rem,8.5vw,8.5rem)] leading-[0.88] font-bold">Something burned.</h1>
      <p className="max-w-[36ch] text-xl leading-relaxed">This page stopped working. Try it again, or go back to the start of the evening.</p>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-4 text-xl font-semibold">
        <button type="button" onClick={() => retry()} className="h-16 cursor-pointer sweep bg-marigold px-9 text-ink">Try again</button>
        {/* A full load, so nothing broken is carried along. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className="underline underline-offset-4">Back to the evening</a>
      </div>
    </main>
  );
}
