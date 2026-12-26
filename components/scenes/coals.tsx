import Image from "next/image";
import embers from "@/public/images/embers.jpg";
import naan from "@/public/images/naan.jpg";
import skewers from "@/public/images/skewers.jpg";
import { dish, rupees } from "@/content/menu";
import { CoalsStage } from "./coals-stage";

const boti = dish("tikka-boti");

const moments = [
  {
    title: "Light it early.",
    what: "The charcoal is lit. Nobody cooks on a flame. We wait until it turns grey.",
    src: embers,
    alt: "Charcoal glowing orange between blackened pieces",
  },
  {
    title: "Turn by hand.",
    what: "The skewers go down. The fat hits the coals and the smoke does the seasoning.",
    src: skewers,
    alt: "Chicken tikka skewers smoking over a charcoal grill",
  },
  {
    title: "Straight to you.",
    what: (
      <>
        Off the fire and onto warm naan, which catches everything. {boti.name},{" "}
        <span className="font-bold whitespace-nowrap">{rupees(boti.price)}</span>.
      </>
    ),
    src: naan,
    alt: "Blistered naan stacked on a plate",
  },
];

export function Coals() {
  return (
    <CoalsStage>
      <div className="shot-title">
        <p lang="ur" dir="rtl" className="urdu w-fit text-[2.1rem] leading-none md:text-[3rem]">
          کوئلے
        </p>
        <h2 id="coals" className="display scene-title font-medium">
          Follow the smoke.
        </h2>
      </div>
      <ol className="shot-list">
        {moments.map(({ title, what, src, alt }) => (
          <li key={title} className="shot-moment">
            <Image src={src} alt={alt} sizes="100vw" placeholder="blur" className="shot-picture" />
            <div className="shot-words">
              <h3 className="display text-[3.4rem] leading-[0.9] font-medium md:text-[clamp(4.5rem,7vw,7.5rem)]">{title}</h3>
              <p className="mt-4 max-w-[25ch] md:mt-6 text-xl leading-snug font-medium md:text-[1.6rem]">{what}</p>
            </div>
          </li>
        ))}
      </ol>
    </CoalsStage>
  );
}
