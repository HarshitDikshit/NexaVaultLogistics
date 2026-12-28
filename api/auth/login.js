import crypto from "crypto";
import { getSupabaseAdmin } from "../_supabase.js";

function verifyPassword(password, stored) {
  const [salt, key] = String(stored || "").split(":");
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, "hex");
  return derived.length === keyBuf.length && crypto.timingSafeEqual(derived, keyBuf);
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const { email, password } = req.body || {};
    const cleanEmail = String(email || "").trim().toLowerCase();

    const supabase = getSupabaseAdmin();
    const { data: user, error } = await supabase
      .from("staff_users")
      .select("id, org_id, full_name, email, role, password_hash, is_active")
      .eq("email", cleanEmail)
      .maybeSingle();

    if (error || !user || !verifyPassword(password || "", user.password_hash)) {
      return res.status(401).json({ error: "Invalid email ya password." });
    }
    if (!user.is_active) {
      return res.status(403).json({ error: "Account disabled hai. Admin se contact karein." });
    }

    return res.status(200).json({
      user: {
        id: user.id,
        orgId: user.org_id,
        fullName: user.full_name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Login error" });
  }
}
