import type { Metadata } from "next";
import { PageFade } from "@/components/motion/page-fade";
import { photographers } from "@/content/credits";

export const metadata: Metadata = {
  title: "Photo credits | Shaam",
  description: "The photographers whose pictures appear on this site.",
};

export default function CreditsPage() {
  return (
    <PageFade>
      <main id="main" data-tone="midnight" className="min-h-svh bg-midnight px-5 pt-28 pb-16 text-butter md:px-10 md:pt-36">
        <h1 className="display text-[clamp(3.8rem,9vw,9rem)] leading-[0.88] font-bold">Who took the photos.</h1>
        <p className="mt-6 max-w-[46ch] text-xl leading-relaxed">
          Every photo comes from Unsplash and was cropped and coloured to feel like one evening. The rooftop, grill and chai
          scenes were made for this site. The small icons on phones use shapes from{" "}
          <a href="https://lucide.dev" className="font-semibold underline underline-offset-4">Lucide</a>.
        </p>
        <ul className="mt-12 grid gap-x-10 text-xl sm:grid-cols-2 lg:grid-cols-3">
          {photographers.map(({ picture, name, id }) => (
            <li key={id} className="border-t border-butter/25 py-4">
              <span className="block text-lg opacity-80">{picture}</span>
              <a href={`https://unsplash.com/photos/${id}`} className="inline-block py-1 font-semibold underline underline-offset-4">{name}</a>
            </li>
          ))}
        </ul>
      </main>
    </PageFade>
  );
}
