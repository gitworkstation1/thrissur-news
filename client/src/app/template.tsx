/// <reference types="react/canary" />
import { ViewTransition } from "react";

// Pages cross-fade when you navigate. The browser animates two snapshots, so it costs nothing while reading,
// and browsers without View Transitions simply switch pages as before.
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
