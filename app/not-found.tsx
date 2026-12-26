import type { Metadata } from "next";
import { ColdCoals } from "@/components/site/cold-coals";

export const metadata: Metadata = { title: "Page not found | Shaam" };

export default function NotFound() {
  return <ColdCoals />;
}
