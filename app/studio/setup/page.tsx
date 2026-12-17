import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getAuth } from "../../lib/auth";
import { SetupForm } from "./setup-form";

export const metadata: Metadata = { title: "Set up" };

export default async function SetupPage() {
  await connection();
  const ctx = await getAuth().$context;
  if (!process.env.STUDIO_SETUP_TOKEN || await ctx.internalAdapter.countTotalUsers() > 0) notFound();
  return (
    <main className="studio-main studio-main--narrow" id="main">
      <div className="studio-card">
        <h1>Create the admin account</h1>
        <p className="studio-hint">This page works once. After the first account exists it disappears.</p>
        <SetupForm />
      </div>
    </main>
  );
}
