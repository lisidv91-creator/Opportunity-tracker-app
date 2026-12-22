// Supabase Edge Function: fetch-meta
// Reads a public page server-side and returns its title + description, so the
// app's "Add from link" can auto-fill the name. Deploy with:
//   supabase functions deploy fetch-meta
// Keep JWT verification ON (the default) so only signed-in users can call it.

import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function pick(html: string, re: RegExp) { const m = html.match(re); return m ? m[1].trim() : ""; }
function decode(s: string) {
  return s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
          .replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, " ");
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const { url } = await req.json();
    const u = new URL(url);
    if (u.protocol !== "http:" && u.protocol !== "https:") throw new Error("Only http(s) links are allowed");
    const res = await fetch(u.toString(), {
      headers: { "User-Agent": "Mozilla/5.0 (OpportunityTracker link reader)" },
      redirect: "follow",
    });
    const html = (await res.text()).slice(0, 500000);
    const title =
      pick(html, /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i) ||
      pick(html, /<title[^>]*>([^<]+)<\/title>/i);
    const description =
      pick(html, /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i) ||
      pick(html, /<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i);
    return new Response(JSON.stringify({ title: decode(title), description: decode(description) }), {
      headers: { ...CORS, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e && (e as Error).message || e) }), {
      status: 400, headers: { ...CORS, "Content-Type": "application/json" },
    });
  }
});
