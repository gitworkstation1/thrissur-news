import { ReactNode } from "react";

// Previously a framer-motion fade/slide on every filter change. Now a plain wrapper:
// the key still resets the section when category/ward changes, without shipping an animation library.
export default function PageTransition({ children, transitionKey }: { children: ReactNode; transitionKey: string }) {
  return <div key={transitionKey}>{children}</div>;
}
