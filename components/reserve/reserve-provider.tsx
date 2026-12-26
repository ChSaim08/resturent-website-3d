"use client";

import { createContext, useContext, useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { ReserveForm } from "./reserve-form";

const OpenReserve = createContext<() => void>(() => {});
const ReserveIsOpen = createContext(false);

export const useReserveIsOpen = () => useContext(ReserveIsOpen);

type Visit = { id: number; now: Date; finished: boolean };

export function ReserveProvider({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [visit, setVisit] = useState<Visit | null>(null);
  const [showing, setShowing] = useState(false);

  function open() {
    const now = new Date();
    // Closing halfway keeps what was typed. After a confirmation we start again.
    setVisit((last) =>
      last && !last.finished ? { ...last, now } : { id: (last?.id ?? 0) + 1, now, finished: false },
    );
    dialog.current?.showModal();
    setShowing(true);
  }

  const close = () => dialog.current?.close();
  const pressed = useRef<EventTarget | null>(null);

  // The Back button changes the page underneath, so the panel goes with it.
  const path = usePathname();
  useEffect(() => dialog.current?.close(), [path]);

  return (
    <OpenReserve value={open}>
      <ReserveIsOpen value={showing}>
      {children}
      <dialog
        ref={dialog}
        aria-labelledby="reserve-title"
        className="reserve"
        data-lenis-prevent
        onClose={() => setShowing(false)}
        onPointerDown={(event) => {
          pressed.current = event.target;
        }}
        onClick={(event) => {
          // Only a press that began outside closes it, not a text selection dragged past the edge.
          if (event.target === event.currentTarget && pressed.current === event.currentTarget) close();
        }}
      >
        {visit && (
          <ReserveForm
            key={visit.id}
            now={visit.now}
            onClose={close}
            onFinished={() => setVisit((last) => last && { ...last, finished: true })}
          />
        )}
      </dialog>
      </ReserveIsOpen>
    </OpenReserve>
  );
}

export function ReserveButton({ children = "Reserve a table", ...props }: Omit<ComponentProps<"button">, "onClick" | "type">) {
  const open = useContext(OpenReserve);
  return (
    <button {...props} type="button" aria-haspopup="dialog" onClick={open}>
      {children}
    </button>
  );
}
