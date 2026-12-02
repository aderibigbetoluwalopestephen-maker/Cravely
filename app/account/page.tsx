import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import PortalDashboard from "@/components/portal-dashboard";

export default async function AccountPage() {
  const session = await getSession();

  if (!session) redirect("/login");
  if (session.role !== "CUSTOMER" && session.role !== "ADMIN") redirect("/login");

  return <PortalDashboard role="CUSTOMER" username={session.username} />;
}
