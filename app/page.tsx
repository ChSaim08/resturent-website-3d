import { PageFade } from "@/components/motion/page-fade";
import { Coals } from "@/components/scenes/coals";
import { FirstBites } from "@/components/scenes/first-bites";
import { LastOrders } from "@/components/scenes/last-orders";
import { LongTable } from "@/components/scenes/long-table";
import { Nightfall } from "@/components/scenes/nightfall";
import { Opening } from "@/components/scenes/opening";

export default function Home() {
  return (
    <PageFade>
    <main id="main">
      <Opening />
      <FirstBites />
      <div aria-hidden data-tone="marigold" data-to="char" className="dusk dusk-to-char" />
      <Coals />
      <div aria-hidden data-tone="char" data-to="aubergine" className="dusk from-char to-aubergine" />
      <LongTable />
      <Nightfall />
      <LastOrders />
    </main>
    </PageFade>
  );
}
