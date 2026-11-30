import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import PortalDashboard from "@/components/portal-dashboard";

export default async function RestaurantPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "RESTAURANT" && session.role !== "ADMIN") redirect("/login");
  return <PortalDashboard role="RESTAURANT" username={session.username} />;
}