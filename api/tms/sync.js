import { getSupabaseAdmin } from "../_supabase.js";

const ORG_ID = "nexavault";

export default async function handler(req, res) {
  try {
    const supabase = getSupabaseAdmin();

    if (req.method === "GET") {
      const { data, error } = await supabase
        .from("org_state")
        .select("data, updated_at")
        .eq("org_id", ORG_ID)
        .single();

      if (error) return res.status(500).json({ error: error.message });
      return res.status(200).json(data);
    }

    if (req.method === "POST") {
      const { data: payload } = req.body || {};
      if (!payload || typeof payload !== "object") {
        return res.status(400).json({ error: "Invalid payload" });
      }

      const { error } = await supabase.from("org_state").upsert({
        org_id: ORG_ID,
        data: payload,
        updated_at: new Date().toISOString(),
      });

      if (error) return res.status(500).json({ error: error.message });
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Sync API error" });
  }
}
