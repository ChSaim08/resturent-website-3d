"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { isPhone, PHONE_HELP } from "@/lib/contact";
import { rupees } from "@/content/menu";
import { addDays, formatDay, isClosed, lahoreDay } from "@/lib/hours";
import { useLahoreDay } from "@/lib/use-lahore-day";
import { tablesFor } from "@/lib/seating";
import { RoofPlan } from "./roof-plan";

const feasts = [
  { id: "coals", name: "From the coals", price: 4500, what: "Tikka boti, seekh kebab, paneer tikka, naan and chai" },
  { id: "evening", name: "The whole evening", price: 6500, what: "All of that, plus karahi, biryani, lamb chops and dessert" },
];
const tableWords = ["", "one long table", "two long tables", "three long tables"];

/** Days ahead that the roof can be asked for. */
const LONGEST_WAIT = 365;

type Field = "day" | "name" | "phone";

export function EventPlanner() {
  const [guests, setGuests] = useState(24);
  const [feast, setFeast] = useState(feasts[0]);
  const [form, setForm] = useState<Record<Field, string>>({ day: "", name: "", phone: "" });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [sent, setSent] = useState(false);
  const today = useLahoreDay();
  const total = rupees(guests * feast.price);

  // Only follow a press of the button: coming back to this page later must not move it.
  const answer = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    if (sent) answer.current?.focus();
    else document.getElementById("event-day")?.focus();
  }, [sent]);

  function turn(next: boolean) {
    moved.current = true;
    setSent(next);
  }

  function change(field: Field, value: string) {
    setForm({ ...form, [field]: value });
    setErrors({ ...errors, [field]: undefined });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found: Partial<Record<Field, string>> = {};
    const now = lahoreDay(new Date());
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.day) || form.day <= now) found.day = "Choose a date from tomorrow onwards.";
    else if (form.day > addDays(now, LONGEST_WAIT)) found.day = "Choose a date within the next year.";
    else if (isClosed(form.day)) found.day = "We are closed on Mondays. Choose another evening.";
    if (!form.name.trim()) found.name = "Tell us who is hosting.";
    if (!isPhone(form.phone)) found.phone = PHONE_HELP;
    setErrors(found);
    const first = (["day", "name", "phone"] as const).find((field) => found[field]);
    if (first) event.currentTarget.querySelector<HTMLInputElement>(`[name=${first}]`)?.focus();
    // A real restaurant would send the enquiry here. This demo sends and stores nothing.
    else turn(true);
  }

  const field = (name: Field, label: string, props: React.ComponentProps<"input">) => (
    <div>
      <label htmlFor={`event-${name}`} className="reserve-label">{label}</label>
      <input
        {...props}
        aria-required
        id={`event-${name}`}
        name={name}
        value={form[name]}
        onChange={(event) => change(name, event.target.value)}
        aria-invalid={!!errors[name]}
        aria-describedby={errors[name] ? `event-${name}-error` : undefined}
        className="reserve-field"
      />
      {errors[name] && <p id={`event-${name}-error`} className="reserve-error">{errors[name]}</p>}
    </div>
  );

  return (
    <div className="grid gap-14 px-5 md:px-10 lg:grid-cols-12 lg:gap-x-10">
      <div className="lg:col-span-7">
        <div className="lg:sticky lg:top-28">
          <RoofPlan guests={guests} />
          <label htmlFor="guests" className="mt-8 flex items-baseline justify-between gap-4">
            <span className="display text-[clamp(3.2rem,16vw,4rem)] leading-none font-semibold whitespace-nowrap md:text-[5.5rem]">{guests} guests</span>
            <span className="text-right text-lg">{tableWords[tablesFor(guests)]}</span>
          </label>
          <input
            id="guests"
            type="range"
            aria-label="Number of guests"
            min={12}
            max={60}
            value={guests}
            disabled={sent}
            aria-valuetext={`${guests} guests, ${tableWords[tablesFor(guests)]}`}
            onChange={(event) => setGuests(Number(event.target.value))}
            className="event-range"
          />
        </div>
      </div>

      <div className="lg:col-span-5">
        {sent ? (
          <div className="border-y-2 border-current py-8">
            <h2 ref={answer} tabIndex={-1} className="display text-[3.6rem] leading-[0.92] font-semibold wrap-anywhere md:text-[4.5rem]">
              The roof is yours, {form.name.trim()}.
            </h2>
            <p className="mt-5 text-xl leading-relaxed wrap-anywhere">
              {guests} guests on {formatDay(form.day)}, {feast.name.toLowerCase()}, about {total}.
            </p>
            <p className="mt-4 text-lg leading-relaxed">
              Or it would be, if Shaam were real. This is a demo, so nothing was sent or stored.
            </p>
            <button type="button" onClick={() => turn(false)} className="reserve-submit mt-8 w-full">
              Change something
            </button>
          </div>
        ) : (
          <form noValidate onSubmit={submit} className="flex flex-col gap-8">
            <fieldset>
              <legend className="reserve-label">What is everyone eating?</legend>
              <div className="grid gap-3">
                {feasts.map((option) => (
                  <label key={option.id} className="reserve-choice event-feast">
                    <input type="radio" name="feast" checked={option === feast} onChange={() => setFeast(option)} />
                    <span className="flex w-full flex-wrap items-baseline justify-between gap-x-4 text-xl font-semibold">
                      {option.name}
                      <span className="whitespace-nowrap">{rupees(option.price)} each</span>
                    </span>
                    <span className="mt-1 text-lg leading-snug">{option.what}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <p aria-live="polite" className="text-xl">
              About <strong className="display text-[3rem] leading-none font-semibold whitespace-nowrap">{total}</strong> <span className="whitespace-nowrap">for {guests} guests</span>
            </p>
            {field("day", "Which evening? Not a Monday", { type: "date", min: today ? addDays(today, 1) : undefined, max: today ? addDays(today, LONGEST_WAIT) : undefined })}
            {field("name", "Your name", { autoComplete: "name" })}
            {field("phone", "Phone", { type: "tel", autoComplete: "tel" })}
            <p>This is a demo. Nothing you type is sent or stored.</p>
            {/* Until the page is running, a plain form would put the name and phone in the address. */}
            <button type="submit" disabled={!today} className="reserve-submit">Ask for the roof</button>
          </form>
        )}
      </div>
    </div>
  );
}
