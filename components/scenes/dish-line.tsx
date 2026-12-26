import { dish, rupees } from "@/content/menu";

export function DishLine({ id }: { id: string }) {
  const { name, urdu, detail, price } = dish(id);
  return (
    <div>
      <p className="flex flex-wrap items-baseline gap-x-4">
        <span className="display text-[2rem] leading-tight font-medium md:text-[2.4rem]">{name}</span>
        <span lang="ur" dir="rtl" className="urdu text-xl leading-none">
          {urdu}
        </span>
      </p>
      <p className="text-lg leading-snug">
        {detail}. <span className="font-semibold whitespace-nowrap">{rupees(price)}</span>
      </p>
    </div>
  );
}
