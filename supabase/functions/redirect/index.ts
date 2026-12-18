import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors })
  const url = new URL(req.url)
  const id = url.pathname.split("/").filter(Boolean).pop()
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
    return new Response("Not found", { status: 404, headers: cors })
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false } },
  )
  const { data, error } = await supabase.from("photos")
    .select("redirect_url").eq("id", id).maybeSingle()

  if (error || !data?.redirect_url) {
    return new Response("Not found", { status: 404, headers: cors })
  }

  let destination: URL
  try {
    destination = new URL(data.redirect_url)
    if (!["http:", "https:"].includes(destination.protocol)) throw new Error("invalid")
  } catch {
    return new Response("Invalid destination", { status: 400, headers: cors })
  }

  return new Response(null, {
    status: 302,
    headers: { ...cors, "Location": destination.toString(), "Cache-Control": "no-store" },
  })
})