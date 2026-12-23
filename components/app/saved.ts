"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { isConfigured, supabase } from "@/lib/supabase";
import { DEFAULT_PREFS, type Prefs, type Saved } from "@/lib/reminders";

const COLS = "id,first_name,last_name,birth_month,birth_day,birth_year,relation,remind_days";
export const savedChanged = () => window.dispatchEvent(new Event("ww:saved"));

/** Your saved birthdays (friends and family), refreshed whenever one is added, changed or removed. */
export function useSaved() {
  const { session } = useAuth();
  const uid = session?.user.id;
  const [list, setList] = useState<Saved[] | null>(null);
  const load = useCallback(async () => {
    if (!uid || !isConfigured) return;
    const { data } = await supabase().from("saved_birthdays").select(COLS).order("birth_month").order("birth_day");
    setList((data as Saved[] | null) ?? []);
  }, [uid]);
  useEffect(() => {
    load();
    window.addEventListener("ww:saved", load);
    return () => window.removeEventListener("ww:saved", load);
  }, [load]);
  return list;
}

export async function loadSaved(): Promise<Saved[]> {
  const { data } = await supabase().from("saved_birthdays").select(COLS);
  return (data as Saved[] | null) ?? [];
}

/** Account-wide notification defaults (Account › Notifications). */
export function usePrefs() {
  const { session } = useAuth();
  const uid = session?.user.id;
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [loaded, setLoaded] = useState(false);
  const load = useCallback(async () => {
    if (!uid || !isConfigured) return;
    const { data } = await supabase().from("notification_prefs").select("remind_days,wishes,channels,send_hour,timezone").eq("user_id", uid).maybeSingle();
    if (data) setPrefs(data as Prefs);
    setLoaded(true);
  }, [uid]);
  useEffect(() => {
    load();
    window.addEventListener("ww:prefs", load);
    return () => window.removeEventListener("ww:prefs", load);
  }, [load]);
  return { prefs, loaded };
}
export async function loadPrefs(uid: string): Promise<Prefs> {
  const { data } = await supabase().from("notification_prefs").select("remind_days,wishes,channels,send_hour,timezone").eq("user_id", uid).maybeSingle();
  return (data as Prefs | null) ?? DEFAULT_PREFS;
}
