import Link from "next/link";
import { HOURS_SUMMARY } from "@/lib/hours";
import { PageLink } from "./page-link";
import { pages } from "./pages";
import { StillToggle } from "./still-toggle";

export function SiteFooter() {
  return (
    <footer data-tone="midnight" className="site-footer overflow-hidden bg-midnight px-5 text-butter md:px-10">
      <p aria-hidden className="display footer-name">
        SHAAM
      </p>
      <div className="mt-10 flex flex-col gap-6 md:flex-row md:items-baseline md:justify-between">
        <nav aria-label="Footer">
          <ul className="grid grid-cols-2 gap-x-8 text-lg sm:flex font-medium">
            {pages.map(({ href, label }) => (
              <li key={href}>
                <PageLink href={href} className="nav-link inline-block whitespace-nowrap">
                  {label}
                </PageLink>
              </li>
            ))}
          </ul>
        </nav>
        <p className="text-lg">{HOURS_SUMMARY}</p>
      </div>
      <p className="mt-6 max-w-[70ch] text-base leading-relaxed">
        Shaam is a fictional restaurant, designed and built as a portfolio project. Prices
        are illustrative. The photographers are named in the{" "}
        <Link href="/credits" className="underline underline-offset-4">photo credits</Link>.
      </p>
      <StillToggle />
    </footer>
  );
}
