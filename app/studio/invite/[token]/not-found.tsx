import Link from "next/link";

export default function LinkNotFound() {
  return (
    <main className="studio-main studio-main--narrow" id="main">
      <div className="studio-card">
        <h1>This link doesn’t work</h1>
        <p className="studio-hint">It has expired, was already used, or was replaced by a newer link. Ask the studio admin to send you a new one.</p>
        <Link className="studio-button" href="/studio/login">Go to sign in</Link>
      </div>
    </main>
  );
}
