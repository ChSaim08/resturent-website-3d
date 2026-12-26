import { ViewTransition, type ReactNode } from "react";

/** One page leaves and the next one rises into its place. */
export function PageFade({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page-in" exit="page-out" default="none">
      {children}
    </ViewTransition>
  );
}
