import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { DownloaderApp } from "@/components/DownloaderApp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function AppPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }
  return <DownloaderApp username={user.username} isAdmin={user.isAdmin} />;
}
