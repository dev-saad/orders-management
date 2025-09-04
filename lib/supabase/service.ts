import type { Database } from "@/lib/types/database";
import { createClient } from "@supabase/supabase-js";

/**
 * Service client for server-only code (API routes, webhooks, cron).
 * DO NOT import this from client components.
 */
export function createServiceClient() {
 const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
 const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

 if (!url || !serviceKey) {
  throw new Error(
   "Missing Supabase envs: NEXT_PUBLIC_SUPABASE_URL and/or SUPABASE_SERVICE_ROLE_KEY"
  );
 }

 return createClient<Database>(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
 });
}

/** UUID of the “system” user to stamp on webhook/import rows */
export function getSystemUserId() {
 const id = process.env.IMPORT_USER_ID;
 if (!id) {
  throw new Error(
   "Missing IMPORT_USER_ID (set to the UUID of your system/admin user)"
  );
 }
 return id;
}
