/// <reference types="react/canary" />
import { ViewTransition } from "react";

// Gives a story photo an identity, so tapping it grows this photo into the article (and back again).
// The same id may only be used once per page: pass on={false} for repeats.
export default function Morph({ id, on = true, children }: { id: string; on?: boolean; children: React.ReactNode }) {
  if (!on) return <>{children}</>;
  return (
    <ViewTransition name={`story-${id}`} share="morph" default="none">
      {children}
    </ViewTransition>
  );
}
