"use client";

import { useRouter } from "next/navigation";
import { authClient } from "../lib/studio/auth-client";

export function SignOutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      className="studio-button studio-button--ghost"
      onClick={async () => {
        await authClient.signOut();
        router.replace("/studio/login");
        router.refresh();
      }}
    >
      Sign out
    </button>
  );
}
