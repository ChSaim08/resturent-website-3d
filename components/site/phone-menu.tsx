"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { PageLink } from "./page-link";
import { pages } from "./pages";
import { Tonight } from "./tonight";

/** Full-screen page list on phones. */
export function PhoneMenu() {
  const dialog = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  const close = () => dialog.current?.close();
  // A page change, or turning the phone sideways, hides this menu. Close it too, or it would lock the page.
  useEffect(() => {
    dialog.current?.close();
    const wide = matchMedia("(min-width: 768px)");
    const onWide = () => dialog.current?.close();
    wide.addEventListener("change", onWide);
    return () => wide.removeEventListener("change", onWide);
  }, [path]);
  return (
    <div className="md:hidden">
      <button type="button" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()} aria-label="All pages" className="phone-menu-open">
        <span aria-hidden />
        <span aria-hidden />
      </button>
      <dialog ref={dialog} aria-label="All pages" className="phone-menu" data-lenis-prevent>
        <div className="phone-menu-bar">
          <Tonight />
          <button type="button" onClick={close} aria-label="Close" className="phone-menu-open" data-close>
            <span aria-hidden />
            <span aria-hidden />
          </button>
        </div>
        <nav aria-label="All pages" className="phone-menu-pages">
          {[{ href: "/", label: "The evening", urdu: "شام", colours: "bg-ember text-ink" }, ...pages].map(
            ({ href, label, urdu, colours }) => (
              <PageLink key={href} href={href} onClick={close} aria-current={path === href ? "page" : undefined} className={`phone-menu-link ${colours}`}>
                <span className="display">{label}</span>
                <span lang="ur" dir="rtl" className="urdu text-2xl">
                  {urdu}
                </span>
              </PageLink>
            ),
          )}
        </nav>
      </dialog>
    </div>
  );
}
