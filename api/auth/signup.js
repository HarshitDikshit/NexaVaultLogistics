import crypto from "crypto";
import { getSupabaseAdmin } from "../_supabase.js";

const ORG_ID = "nexavault";
const ORG_DOMAIN = "@nexavaultlogistics.com";

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const { fullName, email, password, role } = req.body || {};
    const cleanEmail = String(email || "").trim().toLowerCase();

    if (!cleanEmail.endsWith(ORG_DOMAIN)) {
      return res.status(400).json({ error: `Sirf ${ORG_DOMAIN} email allowed hai.` });
    }
    if (!String(fullName || "").trim() || String(password || "").length < 8) {
      return res.status(400).json({ error: "Full name aur min 8-char password zaroori hai." });
    }

    const supabase = getSupabaseAdmin();
    const { data: existing } = await supabase
      .from("staff_users")
      .select("id")
      .eq("email", cleanEmail)
      .maybeSingle();

    if (existing) {
      return res.status(409).json({ error: "Yeh email already registered hai. Login karein." });
    }

    const { count } = await supabase
      .from("staff_users")
      .select("*", { count: "exact", head: true })
      .eq("org_id", ORG_ID);

    const assignedRole = count === 0 ? "Admin" : role || "MIS Executive";

    const { data: user, error } = await supabase
      .from("staff_users")
      .insert({
        org_id: ORG_ID,
        full_name: String(fullName).trim(),
        email: cleanEmail,
        role: assignedRole,
        password_hash: hashPassword(password),
        is_active: true,
      })
      .select("id, org_id, full_name, email, role, is_active")
      .single();

    if (error) return res.status(500).json({ error: error.message });

    return res.status(201).json({
      user: {
        id: user.id,
        orgId: user.org_id,
        fullName: user.full_name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Signup error" });
  }
}
