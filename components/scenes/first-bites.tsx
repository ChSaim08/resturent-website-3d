import Image from "next/image";
import { Photo } from "@/components/motion/photo";
import chaat from "@/public/images/papdi-chaat.jpg";
import chops from "@/public/images/lamb-chops.jpg";
import { DishLine } from "./dish-line";

/** Its headline is written on the tablecloth at the end of the opening flight. */
export function FirstBites() {
  return (
    <section aria-labelledby="first-bites" data-tone="marigold" className="bg-marigold pt-10 pb-8 text-ink md:pt-14 md:pb-10">
      <div className="grid gap-y-10 md:grid-cols-12 md:gap-x-8">
        <figure className="md:col-span-8 md:col-start-5">
          <Photo>
            <Image
              src={chops}
              alt="Charred lamb chops stacked on a wooden board"
              sizes="(min-width: 768px) 67vw, 150vw"
              placeholder="blur"
              className="aspect-[4/5] object-cover md:aspect-[16/10]"
            />
          </Photo>
          <figcaption className="mt-5 px-5 md:px-0">
            <DishLine id="lamb-chops" />
          </figcaption>
        </figure>

        <figure className="px-5 md:px-0 md:col-span-4 md:col-start-1 md:row-start-1 md:mt-[45%] md:pl-10">
          <Photo>
            <Image
              src={chaat}
              alt="Papdi chaat covered in yoghurt, sev and pomegranate"
              sizes="(min-width: 768px) 33vw, 92vw"
              placeholder="blur"
              className="aspect-square object-cover md:aspect-[4/5]"
            />
          </Photo>
          <figcaption className="mt-5">
            <DishLine id="papdi-chaat" />
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
