import type { Metadata } from "next";
import { PageFade } from "@/components/motion/page-fade";
import { MenuBoard } from "@/components/menu/menu-board";

export const metadata: Metadata = {
  title: "Menu | Shaam",
  description:
    "Skewers and chops from the coals, slow karahi, biryani, naan and late chai. Every dish with its price, plus vegetarian and vegan filters.",
};

export default function MenuPage() {
  return (
    <PageFade>
      <main id="main">
        <MenuBoard />
      </main>
    </PageFade>
  );
}
