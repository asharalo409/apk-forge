import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** True only when real Supabase environment variables were provided. */
export const isSupabaseConfigured = Boolean(url && anonKey);

/** Public project URL + anon key (safe in the browser; RLS guards the data). */
export const supabaseUrl = url ?? "";
export const supabaseAnonKey = anonKey ?? "";

/** Build dispatch runs as a Supabase Edge Function (the Vercel serverless
 *  runtime in this project cannot start functions — see dispatch-build). */
export const dispatchBuildUrl = `${supabaseUrl}/functions/v1/dispatch-build`;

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
