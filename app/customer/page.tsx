import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
export default async function CustomerPage() {
 const session = await getSession();
 if (!session) redirect("/login");
 if (session.role !== "CUSTOMER" && session.role !== "ADMIN") redirect("/login");
 redirect("/account");
}