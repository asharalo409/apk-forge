import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** True only when real Supabase environment variables were provided. */
export const isSupabaseConfigured = Boolean(url && anonKey);

/**
 * The single Supabase client for the browser. It uses the ANON key only —
 * the service-role key must never appear in frontend code. All data access
 * is protected by Row Level Security policies (see supabase/migrations).
 * When env vars are missing this is null and the UI shows a clear setup
 * state instead of pretending to have a backend.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url!, anonKey!)
  : null;
