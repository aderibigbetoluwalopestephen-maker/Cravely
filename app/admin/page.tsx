import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import AdminWorkspace from "@/components/admin-workspace";

export default async function AdminPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "ADMIN") redirect("/customer");
  return <AdminWorkspace username={session.username} />;
}
