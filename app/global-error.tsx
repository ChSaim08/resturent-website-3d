"use client";

/** The last safety net. It replaces the whole page, so it brings its own styles. */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", alignContent: "center", gap: 20, padding: 24, boxSizing: "border-box", background: "#3a1a40", color: "#fbefc6", fontFamily: "Georgia, serif" }}>
        <title>Something went wrong | Shaam</title>
        <h1 style={{ margin: 0, fontSize: 48, lineHeight: 1 }}>Something burned.</h1>
        <p style={{ margin: 0, fontSize: 20 }}>Shaam stopped working for a moment.</p>
        <button type="button" onClick={() => retry()} style={{ justifySelf: "start", padding: "16px 28px", border: 0, borderRadius: 14, background: "#f5b83d", color: "#2b1430", font: "inherit", fontSize: 18, cursor: "pointer" }}>
          Try again
        </button>
      </body>
    </html>
  );
}
