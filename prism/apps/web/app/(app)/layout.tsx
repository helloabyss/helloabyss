import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Shell } from "@/components/shell";
import { COOKIE } from "@/lib/server";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  if (!(await cookies()).get(COOKIE)) redirect("/login");
  return <Shell>{children}</Shell>;
}
