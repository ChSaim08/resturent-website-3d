import Link from "next/link";
import Image, { type StaticImageData } from "next/image";
import biryani from "@/public/images/biryani.jpg";
import karahi from "@/public/images/chicken-karahi.jpg";
import longTable from "@/public/images/long-table.jpg";
import shared from "@/public/images/shared-dishes.jpg";
import pot from "@/public/images/chicken-pot.jpg";
import { SceneHeading } from "./scene-heading";
import { SideScroll } from "./side-scroll";

type Plate = { src: StaticImageData; alt: string; caption: string; shape: string };

const plates: Plate[] = [
  { src: longTable, alt: "A long table laid under string lights", caption: "One table, end to end", shape: "md:aspect-[4/5]" },
  { src: karahi, alt: "Chicken karahi in a steel pan with a wooden spoon", caption: "Karahi, in the pan it was cooked in", shape: "md:aspect-[3/4]" },
  { src: shared, alt: "A hand reaching into a table of shared dishes", caption: "Reach across. Everyone does", shape: "md:aspect-square" },
  { src: biryani, alt: "A spoon lifting biryani from a deep bowl", caption: "Biryani, opened at the table", shape: "md:aspect-[3/4]" },
  { src: pot, alt: "Braised chicken with fresh coriander in a dark pot", caption: "Somebody always wants the last piece", shape: "md:aspect-[4/5]" },
];

export function LongTable() {
  return (
    <section aria-labelledby="long-table" data-tone="aubergine" className="scene bg-aubergine text-butter">
      <div className="grid gap-8 px-5 md:grid-cols-12 md:items-end md:px-10">
        <SceneHeading
          id="long-table"
          urdu="دسترخوان"
          title="Push the tables together."
          weight={700}
          className="md:col-span-8"
        />
        <p className="max-w-[38ch] text-xl leading-relaxed md:col-span-4 md:col-start-9 md:pb-4">
          Karahi in the middle, naan everywhere, three conversations at once. The whole
          rooftop is yours for private evenings of 12 to 60 guests.{" "}
          <Link href="/private-events" className="font-semibold underline decoration-2 underline-offset-4">
            Plan one
          </Link>
        </p>
      </div>

      <SideScroll label="Photos of the long table">
        {plates.map(({ src, alt, caption, shape }) => (
          <figure key={caption} className="gallery-plate">
            <div className={`photo gallery-frame ${shape}`}>
              <Image src={src} alt={alt} sizes="(min-width: 768px) 75vh, 90vw" placeholder="blur" className="gallery-print size-full object-cover" />
            </div>
            <figcaption className="mt-4 text-lg">{caption}</figcaption>
          </figure>
        ))}
      </SideScroll>
    </section>
  );
}
