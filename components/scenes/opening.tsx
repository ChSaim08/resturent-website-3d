import { ReserveButton } from "@/components/reserve/reserve-provider";
import { Tonight } from "@/components/site/tonight";
import { OpeningStage } from "./opening-stage";

export function Opening() {
  return (
    <OpeningStage>
      <div className="grid gap-6 px-5 pt-4 pb-7 text-butter md:grid-cols-[1fr_auto_1fr] md:items-center md:px-10 md:pt-3 md:pb-8">
        <div>
          <p className="display text-[2.9rem] leading-[0.95] md:text-[4rem]">
            The evening is ready.
          </p>
          <p className="mt-2 max-w-[34ch] text-lg leading-snug">
            Charcoal, karahi and late chai on a rooftop in old Lahore.
          </p>
        </div>
        <p lang="ur" dir="rtl" className="urdu hidden px-8 text-7xl text-marigold md:block">
          شام
        </p>
        <div className="flex flex-col gap-3 md:items-end">
          <p className="text-base">
            <Tonight />
          </p>
          <ReserveButton
            className="hidden h-14 cursor-pointer md:block sweep bg-marigold px-9 text-lg font-semibold text-ink"
          >
            Reserve a table
          </ReserveButton>
        </div>
      </div>
    </OpeningStage>
  );
}
