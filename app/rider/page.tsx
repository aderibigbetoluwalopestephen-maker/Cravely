import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import PortalDashboard from "@/components/portal-dashboard";

export default async function RiderPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "RIDER" && session.role !== "ADMIN") redirect("/login");
  return <PortalDashboard role="RIDER" username={session.username} />;
}