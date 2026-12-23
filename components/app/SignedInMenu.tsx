"use client";

import { useAuth } from "@/components/AuthProvider";
import { DashMenu, type DashTab } from "./AppShell";

/** The same floating menu on screens outside AppShell (admin, privacy, terms), for signed-in people only. */
export default function SignedInMenu({ tab = null }: { tab?: DashTab | null }) {
  const { session } = useAuth();
  if (!session) return null;
  return <div className="nm-host"><DashMenu tab={tab} /></div>;
}
