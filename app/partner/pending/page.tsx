import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function PartnerPendingPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "RESTAURANT" && session.role !== "ADMIN") redirect("/");
  const restaurant = await prisma.restaurant.findFirst({
    where: { ownerId: session.userId },
    orderBy: { createdAt: "desc" },
    select: { name: true, status: true, address: true }
  });
  if (!restaurant) redirect("/partner/register");
  if (restaurant.status === "ACTIVE") redirect("/restaurant");
  return <main className="auth-shell">
    <section className="auth-story"><Link href="/" className="brand"><span className="brand-mark">c</span>cravely<span style={{color:"var(--orange)"}}>.</span></Link><div className="auth-story-copy"><div className="eyebrow">Partner application received</div><h1>Your kitchen.<br/><span>Our community.</span></h1><p>Thanks for choosing Cravely. We are reviewing your restaurant details before opening your partner workspace.</p></div><div className="auth-story-foot">Cravely · Ibadan, Nigeria</div></section>
    <section className="auth-panel"><div className="auth-card"><div className="section-kicker">Application status</div><h2>Under review</h2><p className="auth-muted">Your application for <strong>{restaurant.name}</strong> has been saved successfully.</p><div className="portal-placeholder" style={{margin:"24px 0"}}><div className="placeholder-icon">◷</div><h2>Pending approval</h2><p>Our team will review your restaurant details. Your restaurant will not appear to customers until it is approved.</p><p><strong>Location:</strong> {restaurant.address}</p></div><Link className="btn" href="/">Back to Cravely home</Link><p className="account-switch">Need to sign in later? <Link href="/login">Go to login</Link></p></div></section>
  </main>;
}
