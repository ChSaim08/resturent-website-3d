"use client";

import type { ComponentProps } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** A link to a page. On the page you are already on, it takes you back to the top. */
export function PageLink({ onClick, href, ...props }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const path = usePathname();
  return (
    <Link
      {...props}
      href={href}
      onClick={(event) => {
        onClick?.(event);
        if (path !== href || event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        scrollTo({ top: 0, behavior: "instant" });
      }}
    />
  );
}
