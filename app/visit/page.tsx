import type { Metadata } from "next";
import { Rise } from "@/components/motion/rise";
import { PageFade } from "@/components/motion/page-fade";
import { ReserveButton } from "@/components/reserve/reserve-provider";
import { Tonight } from "@/components/site/tonight";
import { Building } from "@/components/visit/building";
import { OpeningWeek } from "@/components/visit/opening-week";

export const metadata: Metadata = {
  title: "Visit | Shaam",
  description: "Opening hours, how to find the stairs, and what to know before you climb to a rooftop in old Lahore.",
};

const way = [
  ["Find the orange door.", "The lane is too narrow for cars. Ask your driver for the edge of the old city and walk the last few minutes."],
  ["Climb four flights.", "There is no lift, and we are sorry about that. If the stairs are a problem, tell us when you book and we will lay a table downstairs."],
  ["Follow the smoke.", "By the third floor you will smell the coals. Your table is on the other side of the last door."],
];

const know = [
  ["Children", "Very welcome. The parapet is high and the kulfi is popular."],
  ["Winter", "There are heaters and shawls. The seats by the grill go first."],
  ["Rain", "We move everyone under the covered half, or to another evening if you prefer."],
  ["Allergies", "Tell us when you book. Nuts, dairy and wheat are all used in the kitchen."],
];

export default function VisitPage() {
  return (
    <PageFade>
      <main id="main" data-tone="midnight" className="bg-midnight text-butter">
        <section className="grid gap-12 px-5 pt-28 pb-16 md:grid-cols-12 md:gap-x-10 md:px-10 md:pt-36 md:pb-28">
          <div className="md:col-span-7">
            <h1 className="display text-[clamp(5.4rem,15vw,15rem)] leading-[0.8] font-extrabold">Come up.</h1>
            <p className="mt-8 text-2xl leading-snug font-medium text-marigold">
              <Tonight />
            </p>
            <p className="mt-3 max-w-[36ch] text-xl leading-relaxed">
              A rooftop in the old city, Lahore. The kitchen closes an hour before we do, and chai is poured until midnight.
            </p>
            <ReserveButton className="mt-8 h-16 w-full cursor-pointer sweep bg-marigold px-10 text-xl font-semibold text-ink md:w-fit">
              Reserve a table
            </ReserveButton>
          </div>
          <div className="md:col-span-5 md:pt-4">
            <h2 className="mb-4 text-2xl font-semibold">Opening hours</h2>
            <OpeningWeek />
          </div>
        </section>

        <section aria-labelledby="way" className="climb">
          <Building />
          <div className="px-5 md:px-10">
            <h2 id="way" className="sr-only">How to find us</h2>
            <ol>
              {way.map(([step, how]) => (
                <li key={step} className="climb-step">
                  <Rise as="h3" className="display text-[3.8rem] leading-[0.9] font-bold md:text-[clamp(4.5rem,7.5vw,7.5rem)]">{step}</Rise>
                  <p className="mt-5 max-w-[38ch] text-xl leading-relaxed">{how}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="know" className="grid gap-8 px-5 py-20 md:grid-cols-12 md:gap-x-10 md:px-10 md:py-36">
          <Rise id="know" className="display text-[3.4rem] leading-[0.92] font-bold md:col-span-5 md:text-[5.5rem]">
            Before you climb
          </Rise>
          <dl className="grid gap-7 text-xl leading-relaxed md:col-span-7">
            {know.map(([topic, answer]) => (
              <div key={topic} className="grid gap-1 sm:grid-cols-[8rem_1fr] sm:gap-4">
                <dt className="font-semibold text-marigold">{topic}</dt>
                <dd className="max-w-[46ch]">{answer}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>
    </PageFade>
  );
}
