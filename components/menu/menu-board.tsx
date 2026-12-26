"use client";

import Image from "next/image";
import { flushSync } from "react-dom";
import { startTransition, useEffect, useEffectEvent, useRef, useState, ViewTransition } from "react";
import { dishPhotos } from "@/content/dish-photos";
import { useWide } from "@/lib/page-state";
import { menu, rupees, type Dish } from "@/content/menu";

const filters = [
  { id: "all", label: "Everything", keep: () => true },
  { id: "vegetarian", label: "Vegetarian", keep: (dish: Dish) => dish.diet !== undefined },
  { id: "vegan", label: "Vegan", keep: (dish: Dish) => dish.diet === "vegan" },
];

/** The menu gets later as you read down it, like the evening does. */
const hours: Record<string, string> = {
  "First bites": "bg-marigold text-ink",
  "From the coals": "bg-ember text-ink",
  "The karahi": "bg-[#6b2a4a] text-butter",
  "Rice and bread": "bg-aubergine text-butter",
  "To finish": "bg-midnight text-butter",
};

const tones: Record<string, string> = {
  "First bites": "marigold",
  "From the coals": "ember",
  "The karahi": "karahi",
  "Rice and bread": "aubergine",
  "To finish": "midnight",
};

const slug = (title: string) => title.toLowerCase().replaceAll(" ", "-");

const dietLabel = { vegan: "Vegan", vegetarian: "Vegetarian" };

export function MenuBoard() {
  const [filter, setFilter] = useState(filters[0]);
  const [active, setActive] = useState<string | null>("lamb-chops");
  // The large photo stays on the last dish, even when its inline photo is closed on a phone.
  const [{ featured, previous }, setShown] = useState({ featured: "lamb-chops", previous: "" });
  // Photos load the first time they are asked for, then stay ready.
  const [seen, setSeen] = useState(["lamb-chops"]);

  const sections = menu
    .map((section) => ({ ...section, dishes: section.dishes.filter(filter.keep) }))
    .filter((section) => section.dishes.length > 0);
  const count = sections.reduce((total, section) => total + section.dishes.length, 0);

  function show(id: string) {
    setActive(id);
    setShown((last) => (last.featured === id ? last : { featured: id, previous: last.featured }));
    setSeen((ids) => (ids.includes(id) ? ids : [...ids, id]));
  }

  const list = useRef<HTMLDivElement>(null);

  // On phones a strip of links follows you down the menu and shows where you are.
  const [here, setHere] = useState(menu[0].title);
  const jump = useRef<HTMLElement>(null);
  useEffect(() => {
    const line = new IntersectionObserver(
      (entries) => entries.forEach(({ isIntersecting, target }) => {
        if (!isIntersecting) return;
        const title = target.getAttribute("aria-label")!;
        setHere(title);
        const strip = jump.current!;
        const link = strip.querySelector<HTMLElement>(`[href="#${slug(title)}"]`);
        if (link) strip.scrollTo({ left: link.offsetLeft - (strip.clientWidth - link.offsetWidth) / 2, behavior: "smooth" });
      }),
      { rootMargin: "-25% 0px -74% 0px" },
    );
    list.current!.querySelectorAll("section").forEach((section) => line.observe(section));
    return () => line.disconnect();
  }, [filter]);

  // On wide screens the photo follows the dish you are reading.
  const read = useEffectEvent((id: string) => show(id));
  useEffect(() => {
    if (!matchMedia("(min-width: 768px)").matches) return;
    const middle = new IntersectionObserver(
      (entries) => entries.forEach(({ isIntersecting, target }) => isIntersecting && read((target as HTMLElement).dataset.dish!)),
      { rootMargin: "-45% 0px -50% 0px" },
    );
    list.current!.querySelectorAll("[data-dish]").forEach((row) => middle.observe(row));
    return () => middle.disconnect();
  }, [filter]);

  /** The photo always belongs to a dish that is still on the list. */
  function applyFilter(next: (typeof filters)[number]) {
    const kept = menu.flatMap((section) => section.dishes).filter(next.keep);
    setFilter(next);
    const pictured = kept.find((dish) => dish.id === featured) ?? kept.find((dish) => dishPhotos[dish.id]);
    if (pictured) show(pictured.id);
    else setActive(null);
  }

  const hasPhotos = sections.some((section) => section.dishes.some((dish) => dishPhotos[dish.id]));

  return (
    <>
      <div data-tone="marigold" className="bg-marigold px-5 pt-32 pb-4 text-ink md:px-10 md:pt-40">
        <h1 className="display scene-title font-medium">Eat with your hands.</h1>
        <fieldset className="mt-10">
          <legend className="mb-3 text-lg">Show me</legend>
          <div className="grid grid-cols-[1.15fr_1.15fr_0.8fr] gap-2 md:flex">
            {filters.map((option) => (
              <label key={option.id} className="reserve-choice px-2 py-3 md:px-5 md:text-lg">
                <input type="radio" name="diet" value={option.id} checked={option.id === filter.id} onChange={() => startTransition(() => applyFilter(option))} />
                <span>{option.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <p role="status" className="mt-4 text-lg">
          {count} dishes
        </p>
      </div>

      <div className="menu-board" data-photos={hasPhotos || undefined}>
        <nav ref={jump} aria-label="Parts of the menu" className="menu-jump">
          {sections.map(({ title }) => (
            <a key={title} href={`#${slug(title)}`} aria-current={title === here ? "true" : undefined}>
              {title}
            </a>
          ))}
        </nav>
        <div ref={list} className="menu-sections">
          {sections.map(({ title, dishes }) => (
            <section key={title} id={slug(title)} aria-label={title} data-tone={tones[title]} className={`menu-section ${hours[title]}`}>
              <h2 className="display text-[2.6rem] leading-none md:text-[3.4rem]">{title}</h2>
              <ul className="menu-list">
                {dishes.map((dish) => (
                  <ViewTransition key={dish.id} default="dish">
                  <DishRow
                    dish={dish}
                    active={dish.id === active}
                    onShow={() => show(dish.id)}
                    onToggle={() => (dish.id === active ? setActive(null) : show(dish.id))}
                  />
                  </ViewTransition>
                ))}
              </ul>
            </section>
          ))}
        </div>

        {hasPhotos && <div className="menu-photo">
          <div className="menu-photo-frame">
            {seen.map((id) => {
              const photo = dishPhotos[id]!;
              return (
                <Image
                  key={id}
                  src={photo.src}
                  alt={id === featured ? photo.alt : ""}
                  sizes="42vw"
                  placeholder="blur"
                  data-place={id === featured ? "front" : id === previous ? "behind" : undefined}
                  className="menu-photo-print"
                />
              );
            })}
          </div>
        </div>}
      </div>
    </>
  );
}

type RowProps = { dish: Dish; active: boolean; onShow: () => void; onToggle: () => void };

function DishRow({ dish, active, onShow, onToggle }: RowProps) {
  const { id, name, urdu, detail, price, diet } = dish;
  const photo = dishPhotos[id];
  const photoId = `photo-${id}`;
  const wide = useWide();
  const row = useRef<HTMLLIElement>(null);

  /** Another photo above may close at the same moment, so hold this row where the thumb is. */
  function toggleInPlace() {
    const before = row.current!.getBoundingClientRect().top;
    flushSync(onToggle);
    scrollBy({ top: row.current!.getBoundingClientRect().top - before, behavior: "instant" });
  }

  return (
    <li
      ref={row}
      className="menu-dish"
      data-dish={photo ? id : undefined}
      data-open={(photo && active) || undefined}
      onPointerEnter={(event) => {
        if (photo && event.pointerType === "mouse") onShow();
      }}
    >
      <h3 className="display menu-dish-name" data-active={(photo && active) || undefined}>
        {photo ? (
          <button
            type="button"
            {...(wide ? { "aria-pressed": active } : { "aria-expanded": active, "aria-controls": photoId })}
            className="cursor-pointer text-left"
            onFocus={(event) => {
              // Beside the list the photo can follow the keyboard. In the list it would push the row away.
              if (wide && event.currentTarget.matches(":focus-visible")) onShow();
            }}
            // On wide screens the photo is always beside the list, so never hide it.
            onClick={() => (wide ? onShow() : toggleInPlace())}
          >
            {name}
          </button>
        ) : (
          name
        )}
      </h3>
      <span lang="ur" dir="rtl" className="urdu menu-dish-urdu">
        {urdu}
      </span>
      <p className="menu-dish-price">{rupees(price)}</p>
      <p className="menu-dish-detail">
        {detail}.{diet && <span className="font-semibold"> {dietLabel[diet]}.</span>}
      </p>
      {photo && <Image src={photo.src} alt="" sizes="6rem" placeholder="blur" className="menu-dish-thumb" />}
      {photo && (
        <div id={photoId} hidden={!active} className="menu-dish-photo">
          <Image src={photo.src} alt={photo.alt} sizes="(min-width: 768px) 1px, 100vw" placeholder="blur" className="aspect-[4/3] w-full object-cover" />
        </div>
      )}
    </li>
  );
}
