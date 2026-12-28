import { getSupabaseAdmin } from "../_supabase.js";

const ORG_ID = "nexavault";

export default async function handler(req, res) {
  try {
    const supabase = getSupabaseAdmin();

    if (req.method === "GET") {
      const { data, error } = await supabase
        .from("staff_users")
        .select("id, full_name, email, role, is_active, created_at")
        .eq("org_id", ORG_ID)
        .order("created_at", { ascending: false });

      if (error) return res.status(500).json({ error: error.message });
      return res.status(200).json({ users: data || [] });
    }

    if (req.method === "DELETE") {
      const { targetUserId, actorEmail, mode = "hard" } = req.body || {};
      const actor = String(actorEmail || "").trim().toLowerCase();
      if (!targetUserId || !actor) {
        return res.status(400).json({ error: "targetUserId aur actorEmail zaroori hai." });
      }

      const { data: adminRow } = await supabase
        .from("staff_users")
        .select("email, role, is_active")
        .eq("org_id", ORG_ID)
        .eq("email", actor)
        .maybeSingle();

      if (!adminRow || !adminRow.is_active || !String(adminRow.role).includes("Admin")) {
        return res.status(403).json({ error: "Sirf Director / Admin user delete/disable kar sakta hai." });
      }

      const { data: targetRow } = await supabase
        .from("staff_users")
        .select("id, email")
        .eq("org_id", ORG_ID)
        .eq("id", targetUserId)
        .maybeSingle();

      if (!targetRow) return res.status(404).json({ error: "User nahi mila." });
      if (targetRow.email === adminRow.email) {
        return res.status(400).json({ error: "Apna khud ka account delete/disable nahi kar sakte." });
      }

      if (mode === "soft") {
        const { error } = await supabase
          .from("staff_users")
          .update({ is_active: false })
          .eq("id", targetUserId);
        if (error) return res.status(500).json({ error: error.message });
        return res.status(200).json({ ok: true, mode: "soft" });
      }

      const { error } = await supabase.from("staff_users").delete().eq("id", targetUserId);
      if (error) return res.status(500).json({ error: error.message });
      return res.status(200).json({ ok: true, mode: "hard" });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Users API error" });
  }
}
