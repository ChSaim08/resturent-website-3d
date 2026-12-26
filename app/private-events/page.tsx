import type { Metadata } from "next";
import Image from "next/image";
import { EventPlanner } from "@/components/events/event-planner";
import { PageFade } from "@/components/motion/page-fade";
import longTable from "@/public/images/long-table.jpg";

export const metadata: Metadata = {
  title: "Private Events | Shaam",
  description: "The whole rooftop for 12 to 60 guests. See your tables laid out, choose a feast and get an estimate.",
};

export default function PrivateEventsPage() {
  return (
    <PageFade>
      <main id="main" data-tone="aubergine" className="bg-aubergine text-butter">
        <div className="events-top">
          <div className="px-5 pt-28 pb-12 md:px-10 md:pb-16">
            <h1 className="display text-[clamp(4.8rem,13vw,13rem)] leading-[0.82] font-bold">
              Take the whole roof.
            </h1>
            <p className="mt-8 max-w-[38ch] text-xl leading-relaxed">
              Birthdays, wedding dinners, a cousin home from abroad. From 12 guests to 60, the
              grill, the lights and the sky are yours until midnight.
            </p>
          </div>
          <Image
            src={longTable}
            alt="A long table laid under string lights"
            preload
            sizes="(min-width: 768px) 42vw, 100vw"
            placeholder="blur"
            className="h-[60svh] w-full object-cover md:h-full"
          />
        </div>
        <section aria-label="Plan your evening" className="scene">
          <EventPlanner />
        </section>
        <div aria-hidden data-tone="aubergine" data-to="midnight" className="dusk from-aubergine to-midnight" />
      </main>
    </PageFade>
  );
}
