import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Photo } from "@/components/motion/photo";
import { Rise } from "@/components/motion/rise";
import { PageFade } from "@/components/motion/page-fade";
import { StoryWord } from "@/components/scenes/story-word";
import { Skyline } from "@/components/scenes/skyline";
import lights from "@/public/images/string-lights.jpg";
import skewers from "@/public/images/skewers.jpg";

export const metadata: Metadata = {
  title: "Our Story | Shaam",
  description: "Why a rooftop in old Lahore is named after the evening, and what happens up there before the first guest arrives.",
};

const day = [
  ["Masala first.", "The masala is ground, and the whole stairwell knows about it."],
  ["Then a nap.", "The roof is too hot to stand on. Everyone sleeps, including the cat."],
  ["Wake the tandoor.", "The dough has rested. The tandoor is lit so its walls have time to heat."],
  ["Light the charcoal.", "No food goes near it until the flames are gone."],
  ["Open the door.", "The tables are laid, the sun is halfway down and the door is open."],
];

const promises = [
  ["Charcoal, never gas.", "It is slower and it is hotter work. It is also the reason the tikka tastes like that."],
  ["Bread after you ask.", "Naan is good for about four minutes. We would rather you wait for it than it wait for you."],
  ["No clock on your table.", "Nobody will bring a bill to hurry you along. When the kitchen closes, the chai keeps going."],
];

export default function StoryPage() {
  return (
    <PageFade>
      <main id="main" className="bg-marigold">
        <section data-tone="sky" className="story-word bg-sky">
          <StoryWord />
          <div className="grid gap-8 px-5 md:grid-cols-12 md:items-end md:px-10">
            <h1 className="display text-[clamp(3.9rem,9vw,9.5rem)] leading-[0.88] font-medium text-balance md:col-span-8">
              Named after the best part of the day.
            </h1>
            <p className="max-w-[36ch] text-xl leading-relaxed md:col-span-4">
              Shaam is Urdu for evening. Say it with a long &ldquo;aa&rdquo;. It is the hour when the heat
              leaves the bricks, the kites come down and somebody puts the tea on.
            </p>
          </div>
        </section>

        <section aria-labelledby="day" data-tone="sky" className="story-day bg-sky">
          <div aria-hidden className="story-sky">
            <div className="story-sun" />
            <Skyline className="story-skyline" />
          </div>
          <div className="px-5 pb-24 md:px-10 md:pb-[30svh]">
            <Rise id="day" className="display pt-16 text-[3.4rem] leading-[0.92] font-medium md:pt-[24svh] md:text-[5.5rem]">
              The day is just the preparation.
            </Rise>
            <ol>
              {day.map(([step, what]) => (
                <li key={step} className="story-hour">
                  <Rise as="h3" className="display text-[3.2rem] leading-[0.92] font-medium md:text-[clamp(3.6rem,5.6vw,5.8rem)]">{step}</Rise>
                  <p className="mt-3 max-w-[26ch] text-2xl leading-snug font-medium">{what}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <div aria-hidden data-tone="sky" data-to="marigold" className="dusk from-sky to-marigold" />

        <section aria-labelledby="promises" data-tone="marigold" className="scene bg-marigold">
          <div className="grid gap-12 px-5 md:grid-cols-12 md:gap-x-8 md:px-10">
            <div className="md:col-span-7">
              <h2 id="promises" className="text-2xl font-semibold">
                Three things we will not change
              </h2>
              {promises.map(([promise, why]) => (
                <div key={promise} className="mt-12 md:mt-16">
                  <Rise as="h3" className="display text-[3.6rem] leading-[0.9] font-semibold md:text-[clamp(4rem,7.4vw,7.6rem)]">{promise}</Rise>
                  <p className="mt-4 max-w-[44ch] text-xl leading-relaxed">{why}</p>
                </div>
              ))}
              <Link href="/menu" className="mt-14 inline-flex h-16 items-center bg-ink px-10 text-xl font-semibold text-butter sweep">
                See what we cook
              </Link>
            </div>
            <Photo className="md:col-span-4 md:col-start-9 md:mt-32 md:self-start">
              <Image
              src={lights}
              alt="Strings of warm bulbs against a night sky"
              sizes="(min-width: 768px) 36vw, 100vw"
              placeholder="blur"
              className="aspect-[3/4] w-full object-cover"
              />
            </Photo>
          </div>
        </section>

        <div data-tone="char">
        <Photo className="h-[70svh] md:h-svh">
          <Image
          src={skewers}
          alt="Chicken tikka skewers smoking over a charcoal grill"
          sizes="(min-width: 768px) 100vw, 200vw"
          placeholder="blur"
          className="size-full object-cover"
          />
        </Photo>
        </div>
        <div aria-hidden data-tone="ember" data-to="midnight" className="dusk from-ember to-midnight" />
      </main>
    </PageFade>
  );
}
