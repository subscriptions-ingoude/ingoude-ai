/**
 * Fallback when the / → /index.html rewrite is bypassed.
 * The real landing is public/index.html.
 */
export default function Page() {
  return (
    <main style={{ fontFamily: "system-ui", padding: "2rem", maxWidth: 40 }}>
      <p>
        <a href="/index.html">Open Ingoude AI Development landing</a>
      </p>
    </main>
  );
}
