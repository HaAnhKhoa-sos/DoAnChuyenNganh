// src/server/supabaseClient.js
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const key =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;

if (!url || !key) {
  console.error("Missing SUPABASE_URL or SUPABASE_*_KEY envs");
  process.exit(1);
}

export const supabase = createClient(url, key, {
  auth: { persistSession: false },
});
