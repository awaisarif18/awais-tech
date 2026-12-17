import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getStudioUser } from "../../lib/studio/session";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ setup?: string; reset?: string; invite?: string }> }) {
  if (await getStudioUser()) redirect("/studio");
  const { setup, reset, invite } = await searchParams;
  return (
    <main className="studio-main studio-main--narrow" id="main">
      <div className="studio-card">
        <h1>Studio sign in</h1>
        {setup === "done" && <p className="studio-alert studio-alert--ok">Your admin account is ready. Sign in, then set up two-factor authentication.</p>}
        {reset === "done" && <p className="studio-alert studio-alert--ok">Your password is changed. Sign in with the new one.</p>}
        {invite === "done" && <p className="studio-alert studio-alert--ok">Your account is ready. Sign in, then set up two-factor authentication.</p>}
        <LoginForm />
      </div>
    </main>
  );
}
