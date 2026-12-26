import Image from "next/image";
import Link from "next/link";
import chai from "@/public/images/chai.jpg";
import jamun from "@/public/images/gulab-jamun.jpg";
import lights from "@/public/images/string-lights.jpg";
import { ReserveButton } from "@/components/reserve/reserve-provider";
import { dish, rupees } from "@/content/menu";
import { ChaiStage } from "./chai-stage";

const facts = [
  ["Open", "Tue to Sun, 5:30 pm to midnight"],
  ["Find us", "A rooftop in the old city, Lahore"],
];

const heading = "display text-[3.4rem] leading-[0.9] font-extrabold md:text-[clamp(4.5rem,7vw,7.5rem)]";
const words = "mt-4 max-w-[27ch] text-xl leading-snug font-medium md:text-[1.6rem]";

const treats = [
  { id: "chai", src: chai, alt: "A glass mug of milky chai in front of strings of warm lights", text: "Boiled in milk, poured from high up, and refilled for as long as you stay." },
  { id: "gulab-jamun", src: jamun, alt: "Gulab jamun lifted from a pan over a wood fire", text: "Still warm, in cardamom syrup. Say you will share it." },
];

/** Chai is poured, something sweet arrives, and the lamps go off until one is left. */
export function LastOrders() {
  return (
    <ChaiStage>
      <ol className="shot-list">
        {treats.map(({ id, src, alt, text }) => {
          const { name, price } = dish(id);
          return (
            <li key={id} className="shot-moment">
              <Image src={src} alt={alt} sizes="100vw" placeholder="blur" className="shot-picture" />
              <div className="shot-words">
                <h3 className={heading}>{name}</h3>
                <p className={words}>
                  {text} <span className="font-bold whitespace-nowrap">{rupees(price)}</span>
                </p>
              </div>
            </li>
          );
        })}
        <li className="shot-moment">
          <Image src={lights} alt="Strings of warm bulbs against a night sky" sizes="100vw" placeholder="blur" className="shot-picture" />
          <div className="shot-words">
            <h3 className="display text-[min(2.7rem,10.8vw)] leading-[0.9] font-extrabold md:text-[clamp(4.5rem,7vw,7.5rem)]">Your lamp goes off last.</h3>
            <dl className="mt-4 md:mt-7 grid gap-1.5 text-base md:gap-3 md:text-xl">
              {facts.map(([term, value]) => (
                <div key={term} className="grid grid-cols-[5rem_1fr] gap-3">
                  <dt className="text-marigold">{term}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-4 max-[359px]:gap-x-4 md:gap-x-8">
              <ReserveButton className="h-14 cursor-pointer sweep bg-marigold px-6 text-lg font-semibold text-ink max-[359px]:px-4 max-[359px]:text-base md:h-16 md:text-xl md:px-10">
                Reserve a table
              </ReserveButton>
              <Link href="/visit" className="text-lg font-semibold underline decoration-2 underline-offset-8 max-[359px]:text-base md:text-xl">
                Find the stairs
              </Link>
            </div>
          </div>
        </li>
      </ol>
    </ChaiStage>
  );
}
