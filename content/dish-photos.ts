import type { StaticImageData } from "next/image";
import biryani from "@/public/images/biryani.jpg";
import chai from "@/public/images/chai.jpg";
import chana from "@/public/images/chana-bhatura.jpg";
import karahi from "@/public/images/chicken-karahi.jpg";
import jamun from "@/public/images/gulab-jamun.jpg";
import chops from "@/public/images/lamb-chops.jpg";
import naan from "@/public/images/naan.jpg";
import paneer from "@/public/images/paneer-tikka.jpg";
import chaat from "@/public/images/papdi-chaat.jpg";
import seekh from "@/public/images/seekh-kebab.jpg";
import skewers from "@/public/images/skewers.jpg";

/** Only dishes with an accurate photo are listed. The rest appear as text. */
export const dishPhotos: Record<string, { src: StaticImageData; alt: string } | undefined> = {
  "papdi-chaat": { src: chaat, alt: "Papdi chaat covered in yoghurt, sev and pomegranate" },
  "tikka-boti": { src: skewers, alt: "Chicken tikka skewers smoking over charcoal" },
  "seekh-kebab": { src: seekh, alt: "Seekh kebabs on a plate with lemon, tomato and onion" },
  "lamb-chops": { src: chops, alt: "Charred lamb chops stacked on a wooden board" },
  "paneer-tikka": { src: paneer, alt: "Paneer tikka on a small plate with spiced onion rings" },
  "chicken-karahi": { src: karahi, alt: "Chicken karahi in a steel pan with a wooden spoon" },
  "chana-bhatura": { src: chana, alt: "Spiced chickpeas with puffed bhatura bread" },
  biryani: { src: biryani, alt: "A spoon lifting biryani from a deep bowl" },
  naan: { src: naan, alt: "Blistered naan stacked on a plate" },
  "gulab-jamun": { src: jamun, alt: "Gulab jamun lifted from a pan over a wood fire" },
  chai: { src: chai, alt: "A glass mug of milky chai in front of warm lights" },
};
