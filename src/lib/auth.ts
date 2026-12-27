import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "./session";

// Lapisan akses data (DAL): satu tempat untuk semak pentadbir.
// Dipanggil oleh setiap halaman admin (melalui AdminGate) DAN setiap server action,
// kerana server action boleh dipanggil terus tanpa melalui halaman.
export const getAdmin = cache(async () => {
  const user = await getSessionUser();
  return user?.role === "admin" ? user : null;
});

export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}
