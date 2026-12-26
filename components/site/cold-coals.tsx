"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import embers from "@/public/images/embers.jpg";

export function ColdCoals() {
  const [lit, setLit] = useState(false);
  return (
    <>
    <main id="main" data-tone="aubergine" className="cold-coals bg-aubergine text-butter">
      <Image src={embers} alt="" preload sizes="100vw" placeholder="blur" data-lit={lit || undefined} className="cold-coals-photo" />
      <div className="cold-coals-words">
        <h1 className="display text-[clamp(4rem,8.5vw,8.5rem)] leading-[0.86] font-bold">
          {lit ? "That’s better." : "The coals are out."}
        </h1>
        <p className="mt-5 max-w-[34ch] text-xl leading-relaxed">
          This page doesn&rsquo;t exist, or it has moved. The rest of the evening is still going.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4 text-xl font-semibold">
          <Link href="/" className="inline-flex h-16 items-center sweep bg-marigold px-9 text-ink">
            Back to the evening
          </Link>
          <button type="button" onClick={() => setLit(!lit)} className="min-h-11 cursor-pointer underline underline-offset-4">
            {lit ? "Let them cool" : "Blow on the coals"}
          </button>
        </div>
      </div>
    </main>
    <div aria-hidden data-tone="aubergine" data-to="midnight" className="dusk from-aubergine to-midnight" />
    </>
  );
}
