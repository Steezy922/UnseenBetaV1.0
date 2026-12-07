import { createClient } from "npm:@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("https://fmrvziptiqwwrocapftc.supabase.co");
const anonKey = Deno.env.get("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZtcnZ6aXB0aXF3d3JvY2FwZnRjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ4NDk3ODUsImV4cCI6MjExMDQyNTc4NX0.eaUj45Upz4q0yhZul7LUMbQE-EFx-Sq8bFre27o22K4");
const serviceRoleKey = Deno.env.get("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZtcnZ6aXB0aXF3d3JvY2FwZnRjIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5NDg0OTc4NSwiZXhwIjoyMTEwNDI1Nzg1fQ.cjs1Re8yaP9wLYGey2UY7qiVUYWMlWGlLqny5PgowDk");

if (!supabaseUrl || !anonKey || !serviceRoleKey) {
  throw new Error("Missing required Supabase Edge Function environment variables.");
}

const authClient = createClient(supabaseUrl, anonKey, {
  auth: { autoRefreshToken: false, persistSession: false }
});
const lookupClient = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false }
});

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};

function respond(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" }
  });
}

Deno.serve(async function (request) {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "POST") {
    return respond({ error: "Use POST for username sign-in." }, 405);
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return respond({ error: "Invalid request body." }, 400);
  }
  if (!payload || typeof payload !== "object") {
    return respond({ error: "Invalid request body." }, 400);
  }

  const body = payload as Record<string, unknown>;
  const username = typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!/^[A-Za-z0-9_]{3,24}$/.test(username) || password.length < 8 || password.length > 128) {
    return respond({ error: "Invalid username or password." }, 400);
  }

  const lookup = await lookupClient
    .from("chat_login_lookup")
    .select("auth_email")
    .eq("username_key", username.toLowerCase())
    .maybeSingle();
  if (lookup.error) {
    console.error("Username sign-in lookup failed:", lookup.error.message);
    return respond({ error: "Username sign-in is not set up. Run the updated supabase-chat.sql, then try again." }, 500);
  }
  if (!lookup.data) {
    return respond({ error: "Invalid username or password." }, 401);
  }

  const signIn = await authClient.auth.signInWithPassword({
    email: lookup.data.auth_email,
    password
  });
  if (signIn.error || !signIn.data.session) {
    return respond({ error: "Invalid username or password." }, 401);
  }
  return respond({ session: signIn.data.session });
});
