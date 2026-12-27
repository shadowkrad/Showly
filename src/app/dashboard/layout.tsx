import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/auth";
import { headers as intestazioni } from "next/headers";
import { collaboratoreCorrente } from "@/lib/collaboratori";
import { paginaDelCollaboratore, PRIMA_PAGINA } from "@/lib/pagine-collaboratore";
import GuscioDashboard from "@/components/dashboard/GuscioDashboard";
import MenuCollaboratore from "@/components/MenuCollaboratore";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const titolare = await isAdminAuthenticated();
  const collaboratore = titolare ? null : await collaboratoreCorrente();
  if (!titolare && !collaboratore) {
    const dove = (await intestazioni()).get("x-pathname") || "";
    redirect(dove.startsWith("/dashboard") ? `/login?callbackUrl=${encodeURIComponent(dove)}` : "/login");
  }
  const percorso = (await intestazioni()).get("x-pathname") || "";
  if (collaboratore && percorso && !paginaDelCollaboratore(percorso)) {
    redirect(PRIMA_PAGINA);
  }
  if (titolare) return <GuscioDashboard>{children}</GuscioDashboard>;
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <MenuCollaboratore />
      <main className="p-4 sm:p-6 lg:p-8 md:ml-64">{children}</main>
    </div>
  );
}
