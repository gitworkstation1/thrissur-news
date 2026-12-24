"use client";

// Last resort: the whole page, header included, failed to load.
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#f5f5f7", color: "#1d1d1f", fontFamily: "system-ui, sans-serif", textAlign: "center", padding: 16 }}>
        <div>
          <h1 style={{ fontSize: 30, margin: "0 0 8px" }}>Fides News didn&apos;t load</h1>
          <p style={{ color: "#636368", margin: "0 0 24px" }}>Wait a moment, then try again.</p>
          <button onClick={reset} style={{ height: 48, padding: "0 24px", border: 0, borderRadius: 999, background: "#e3000f", color: "#fff", fontSize: 16, fontWeight: 600, cursor: "pointer" }}>Try again</button>
        </div>
      </body>
    </html>
  );
}
