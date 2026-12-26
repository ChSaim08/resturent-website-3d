"use client";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import Link from "next/link";
import { isPhone, PHONE_HELP } from "@/lib/contact";
import { isClosed, nextEvenings, openSlots, SLOTS, spoken } from "@/lib/hours";

const MAX_GUESTS = 11;
/** A second tap of a double tap lands on the next step's button. It does not count. */
const DOUBLE_TAP_MS = 500;
const FAVOURITE = "20:00";

/** A soft light in the corner of the panel, the colour of the sky at the chosen hour. */
function glowAt(time: string | null) {
  if (!time || time < "19:00") return "#f5a03d";
  if (time < "20:30") return "#e8502a";
  if (time < "21:30") return "#a2387a";
  return "#4a63c4";
}

type Step = "when" | "who" | "done";
type Errors = { time?: string; name?: string; phone?: string };
type Props = { now: Date; onClose: () => void; onFinished: () => void };

export function ReserveForm({ now, onClose, onFinished }: Props) {
  const evenings = nextEvenings(now);
  const [reached, setStep] = useState<Step>("when");
  const [guests, setGuests] = useState(2);
  const [picked, setDay] = useState<string | null>(null);
  const [wanted, setWanted] = useState<string | null>(FAVOURITE);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Errors>({});

  // The panel can be left half done and reopened hours later, so the choice is checked against the time now.
  const day = (evenings.find((evening) => evening.open && evening.iso === picked) ?? evenings.find((evening) => evening.open)!).iso;
  const slots = openSlots(day, now);
  const time = wanted && slots.includes(wanted) ? wanted : null;
  const step = reached === "who" && (!time || picked !== day) ? "when" : reached;
  const evening = evenings.find(({ iso }) => iso === day);
  const people = guests === 1 ? "1 guest" : `${guests} guests`;

  // Focus each step's heading as it appears, so keyboard and screen reader users follow along.
  const heading = useRef<HTMLHeadingElement>(null);
  const changedAt = useRef(0);
  useEffect(() => {
    heading.current?.focus();
    heading.current?.closest("dialog")?.scrollTo(0, 0);
    changedAt.current = performance.now();
  }, [step, now]);
  const isDoubleTap = (event: { timeStamp: number }) => event.timeStamp - changedAt.current < DOUBLE_TAP_MS;

  function chooseEvening(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isDoubleTap(event)) return;
    if (!time) {
      setErrors({ time: "Choose a time for this evening." });
      event.currentTarget.querySelector<HTMLInputElement>("input[name=time]:enabled")?.focus();
      return;
    }
    setErrors({});
    setDay(day);
    setStep("who");
  }

  function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isDoubleTap(event)) return;
    if (!time || !openSlots(day, new Date()).includes(time)) {
      setWanted(null);
      setErrors({ time: "That time has just passed. Choose another." });
      setStep("when");
      return;
    }
    const found: Errors = {};
    if (!name.trim()) found.name = "Tell us whose name to put on the table.";
    if (!isPhone(phone)) found.phone = PHONE_HELP;
    setErrors(found);
    const first = found.name ? "name" : found.phone ? "phone" : null;
    if (first) {
      event.currentTarget.querySelector<HTMLInputElement>(`[name=${first}]`)?.focus();
      return;
    }
    // A real restaurant would send the booking here. This demo sends and stores nothing.
    setStep("done");
    onFinished();
  }

  const title = { when: "When are you coming?", who: "Who should we expect?", done: `See you at ${time && spoken(time)}.` }[step];

  return (
    <div className="reserve-panel text-butter" style={{ "--glow": glowAt(time) } as CSSProperties}>
      <div className="flex items-start justify-between gap-4">
        <h2 id="reserve-title" ref={heading} tabIndex={-1} className="display pt-1 text-[2.75rem] leading-[0.95] font-medium text-balance outline-none md:text-[4rem]">
          {title}
        </h2>
        <button type="button" onClick={onClose} aria-label="Close" className="reserve-close">
          <svg aria-hidden viewBox="0 0 24 24" className="size-5 fill-none stroke-current stroke-[2.5]" strokeLinecap="round">
            <path d="M5 5l14 14M19 5 5 19" />
          </svg>
        </button>
      </div>

      {step === "when" && (
        <form noValidate onSubmit={chooseEvening} className="reserve-body">
          <div>
            <div role="group" aria-labelledby="guests-label" className="reserve-guests">
              <p id="guests-label" className="text-lg font-semibold">Guests</p>
              <div className="flex items-center gap-1">
                <button type="button" className="reserve-step" aria-label="One guest fewer" aria-disabled={guests === 1} onClick={() => setGuests(Math.max(1, guests - 1))}>
                  &minus;
                </button>
                <output className="w-11 text-center text-2xl font-semibold tabular-nums">{guests}</output>
                <button type="button" className="reserve-step" aria-label="One guest more" aria-disabled={guests === MAX_GUESTS} onClick={() => setGuests(Math.min(MAX_GUESTS, guests + 1))}>
                  +
                </button>
              </div>
            </div>
            {guests === MAX_GUESTS && <p className="mt-3">Coming with 12 or more? <Link href="/private-events" onClick={onClose} className="font-semibold underline underline-offset-4">Take the whole roof</Link>.</p>}
          </div>

          <fieldset className="min-w-0">
            <legend className="reserve-label">Evening</legend>
            <div className="reserve-days">
              {evenings.map(({ iso, weekday, day: number, month, label, open }) => (
                <label key={iso} className="reserve-choice reserve-day">
                  <input type="radio" name="day" value={iso} checked={iso === day} disabled={!open} aria-label={`${weekday === "Today" ? "Today, " : ""}${label}${open ? "" : isClosed(iso) ? ", closed" : ", too late to book"}`} onChange={() => { setDay(iso); setErrors({}); }} />
                  <span>{weekday}</span>
                  <span className="text-2xl leading-tight font-semibold">{number}</span>
                  <span>{open ? month : isClosed(iso) ? "Closed" : "Too late"}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset aria-describedby={errors.time ? "time-error" : undefined}>
            <legend className="reserve-label">Time</legend>
            <div className="grid grid-cols-4 gap-2">
              {SLOTS.map((slot) => (
                <label key={slot} className="reserve-choice reserve-time">
                  <input type="radio" name="time" value={slot} checked={slot === time} disabled={!slots.includes(slot)} onChange={() => { setWanted(slot); setErrors({}); }} />
                  <span>{spoken(slot)}</span>
                </label>
              ))}
            </div>
            {errors.time && <p id="time-error" role="alert" className="reserve-error">{errors.time}</p>}
          </fieldset>

          <div className="reserve-foot">
            <p className="leading-snug">
              <span className="block font-semibold">{people}{time && `, ${spoken(time)}`}</span>
              <span className="block opacity-80">{evening && `${evening.weekday}, ${evening.day} ${evening.month}`}</span>
            </p>
            <button type="submit" className="reserve-submit px-7">Continue</button>
          </div>
        </form>
      )}

      {step === "who" && (
        <form noValidate onSubmit={confirm} className="reserve-body">
          <div className="reserve-guests">
            <p className="leading-snug">
              <span className="block text-lg font-semibold">{people}{time && `, ${spoken(time)}`}</span>
              <span className="block opacity-80">{evening && `${evening.weekday}, ${evening.day} ${evening.month}`}</span>
            </p>
            <button type="button" onClick={() => setStep("when")} className="min-h-11 cursor-pointer px-3 font-semibold underline underline-offset-4">
              Change
            </button>
          </div>
          <div>
            <label htmlFor="reserve-name" className="reserve-label">Name</label>
            <input id="reserve-name" name="name" aria-required autoComplete="name" className="reserve-field" value={name} aria-invalid={!!errors.name} aria-describedby={errors.name ? "name-error" : undefined} onChange={(event) => { setName(event.target.value); setErrors((all) => ({ ...all, name: undefined })); }} />
            {errors.name && <p id="name-error" className="reserve-error">{errors.name}</p>}
          </div>
          <div>
            <label htmlFor="reserve-phone" className="reserve-label">Phone</label>
            <input id="reserve-phone" name="phone" type="tel" aria-required autoComplete="tel" className="reserve-field" value={phone} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? "phone-error" : undefined} onChange={(event) => { setPhone(event.target.value); setErrors((all) => ({ ...all, phone: undefined })); }} />
            {errors.phone && <p id="phone-error" className="reserve-error">{errors.phone}</p>}
          </div>
          <div>
            <label htmlFor="reserve-note" className="reserve-label">Allergies, birthdays, anything else (optional)</label>
            <textarea id="reserve-note" name="note" rows={2} className="reserve-field" value={note} onChange={(event) => setNote(event.target.value)} />
          </div>
          <p className="opacity-80">This is a demo. Nothing you type is sent or stored.</p>
          <div className="reserve-foot">
            <button type="submit" className="reserve-submit w-full">Reserve {time && spoken(time)}</button>
          </div>
        </form>
      )}

      {step === "done" && (
        <div className="reserve-body">
          <dl className="reserve-ticket">
            {[["Name", name.trim()], ["Table", people], ["Evening", evening?.label], ["Time", time && spoken(time)], ...(note.trim() ? [["Note", note.trim()]] : [])].map(([term, value]) => (
              <div key={term} className="grid grid-cols-[5.5rem_1fr] gap-3">
                <dt className="opacity-80">{term}</dt>
                <dd className="font-semibold wrap-anywhere">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="leading-relaxed">
            Shaam is a fictional restaurant, so no table has really been booked and nothing you typed was sent or stored.
          </p>
          <div className="reserve-foot">
            <button type="button" onClick={(event) => !isDoubleTap(event) && onClose()} className="reserve-submit w-full">Back to the evening</button>
          </div>
        </div>
      )}
    </div>
  );
}
