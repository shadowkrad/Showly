"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Sliders,
  Settings,
  Shield,
  ExternalLink,
  ChevronRight,
  LogOut,
  Gem,
  Clock,
  Sparkles,
  Package,
  Lock,
  Users,
  Gift,
  Award,
  Megaphone, Palette, Images,
} from "lucide-react";
import { TaaaacLogo, ShowlyModuleIcon } from "@/components/common/TaaaacLogo";
import SidebarGruppi, { ElementoMenu } from "@/components/dashboard/SidebarGruppi";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [brandName, setBrandName] = useState("Atelier Aurora");

  useEffect(() => {
    fetch("/api/config")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.brand?.name) setBrandName(d.brand.name);
      })
      .catch(() => {});
  }, [pathname]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  const baseNavLinks = [
    {
      href: "/dashboard",
      label: "Panoramica",
      icon: LayoutDashboard,
    },
    {
      href: "/dashboard/catalogo",
      label: "Articoli e foto",
      icon: Package,
    },
    {
      href: "/dashboard/cassaforte",
      label: "Cassaforte VIP",
      icon: Lock,
    },
    {
      href: "/dashboard/clienti",
      label: "Clienti",
      icon: Users,
    },
    {
      href: "/dashboard/studio",
      label: "Vetrina online",
      icon: Sliders,
    },
  ];

  const vocePer = (href: string) => baseNavLinks.find((l) => l.href === href)!;

  // Le voci proprie del modulo sono raccolte in gruppi apribili: il menu mostra meno cose insieme
  const baseNavVoci: ElementoMenu[] = [
    vocePer("/dashboard"),
    {
      gruppo: "Showroom",
      icona: Package,
      voci: [vocePer("/dashboard/catalogo"), vocePer("/dashboard/cassaforte"), vocePer("/dashboard/studio")],
    },
    vocePer("/dashboard/clienti"),
  ];

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    return pathname.startsWith(href);
  };

  const vociBarraBassa = [
    { href: "/dashboard", label: "Panoramica", icon: "🏠" },
    { href: "/dashboard/catalogo", label: "Articoli", icon: "💎" },
    { href: "/dashboard/cassaforte", label: "Cassaforte", icon: "🔒" },
    { href: "/dashboard/clienti", label: "Clienti", icon: "👥" },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Mobile Top Bar */}
      <div className="lg:hidden flex items-center justify-between px-4 py-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-40">
        <Link href="/dashboard" className="flex items-center gap-2 min-w-0">
          <TaaaacLogo iconSize={20} textSize="text-base" showBadge={true} badgeText="Showly" />
        </Link>
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="hidden md:flex min-w-[44px] min-h-[44px] items-center justify-center rounded-lg text-slate-300 hover:bg-slate-800 cursor-pointer"
          aria-label="Menu"
        >
          {mobileOpen ? "✕" : "☰"}
        </button>
      </div>

      {/* Drawer Overlay Mobile */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-slate-950/60 z-[46] backdrop-blur-xs"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <div className="flex-1 flex flex-col lg:flex-row">
        {/* SIDEBAR UNIFICATA TAAAAC */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 w-64 max-w-[85vw] bg-slate-900 text-slate-100 border-r border-slate-800 flex flex-col h-[100dvh] max-h-[100dvh] transition-transform duration-200 ease-in-out ${
            mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
          }`}
        >
          {/* Brand Header */}
          <div className="px-4 py-4 border-b border-slate-800 flex items-center justify-between">
            <Link href="/dashboard" className="flex items-center gap-2 min-w-0 flex-1">
              <TaaaacLogo iconSize={22} textSize="text-base" showBadge={true} badgeText="Showly" />
            </Link>
            <button
              onClick={() => setMobileOpen(false)}
              className="lg:hidden text-slate-400 hover:text-white p-1 rounded-lg"
            >
              ✕
            </button>
          </div>

          {/* Atelier Card */}
          <div className="px-3 py-2.5 mx-3 my-3 bg-slate-800/80 rounded-2xl border border-slate-700/60 flex items-center gap-3">
            <ShowlyModuleIcon size={36} />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-white truncate">{brandName}</p>
              <p className="text-[10px] text-amber-400 font-mono truncate">
                Bottega d&apos;Autore &amp; Showroom
              </p>
            </div>
          </div>

          {/* Navigazione Principale */}
          <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3 pb-1">
              Gestione Showroom
            </p>
            <SidebarGruppi
              elementi={baseNavVoci}
              isActive={isActive}
              onNavigate={() => setMobileOpen(false)}
              attivo="bg-amber-500 text-slate-950 font-bold"
              inattivo="text-slate-300 hover:bg-slate-800 hover:text-white"
              chevron="text-slate-400"
              linea="border-slate-700"
            />

            {/* Sezione Moduli Add-On Taaaac */}
            <div className="pt-4 pb-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3 pb-1 flex items-center justify-between">
                <span>Promozione e clienti</span>
                <span className="text-amber-400 font-extrabold text-[9px] bg-amber-500/10 px-1.5 py-0.5 rounded-full border border-amber-500/30">
                  ⚡ Taaaac
                </span>
              </div>
              <Link
                href="/dashboard/gift-cards"
                onClick={() => setMobileOpen(false)}
                className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                  isActive("/dashboard/gift-cards")
                    ? "bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/25"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Gift className="w-4 h-4 shrink-0 text-amber-400" />
                  <span className="truncate">Buoni</span>
                </div>
                <span className="text-[9px] px-1.5 py-0.5 rounded-md font-semibold bg-amber-500/20 text-amber-300">
                  Voucher
                </span>
              </Link>
              <Link
                href="/dashboard/grafica-carte"
                onClick={() => setMobileOpen(false)}
                className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                  isActive("/dashboard/grafica-carte")
                    ? "bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/25"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Palette className="w-4 h-4 shrink-0 text-amber-400" />
                  <span className="truncate">Grafica carte e buoni</span>
                </div>
                <span className="text-[9px] px-1.5 py-0.5 rounded-md font-semibold bg-amber-500/20 text-amber-300">
                  Stile
                </span>
              </Link>
              <Link
                href="/dashboard/galleria-ai"
                onClick={() => setMobileOpen(false)}
                className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                  isActive("/dashboard/galleria-ai")
                    ? "bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/25"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Images className="w-4 h-4 shrink-0 text-amber-400" />
                  <span className="truncate">Foto AI</span>
                </div>
                <span className="text-[9px] px-1.5 py-0.5 rounded-md font-semibold bg-amber-500/20 text-amber-300">
                  AI
                </span>
              </Link>
              <Link
                href="/dashboard/fedelta"
                onClick={() => setMobileOpen(false)}
                className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                  isActive("/dashboard/fedelta")
                    ? "bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/25"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Award className="w-4 h-4 shrink-0 text-amber-400" />
                  <span className="truncate">Fedeltà e punti</span>
                </div>
                <span className="text-[9px] px-1.5 py-0.5 rounded-md font-semibold bg-amber-500/20 text-amber-300">
                  Fidelity
                </span>
              </Link>
              <Link
                href="/dashboard/marketing"
                onClick={() => setMobileOpen(false)}
                className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                  isActive("/dashboard/marketing")
                    ? "bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/25"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Megaphone className="w-4 h-4 shrink-0 text-amber-400" />
                  <span className="truncate">Promozioni</span>
                </div>
                <span className="text-[9px] px-1.5 py-0.5 rounded-md font-semibold bg-amber-500/20 text-amber-300">
                  Promo
                </span>
              </Link>
            </div>

            {/* Sezione Configurazione Standard Taaaac */}
            <div className="pt-4 pb-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3 pb-1">
                Configurazione
              </p>
              <Link
                href="/dashboard/orari"
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                  isActive("/dashboard/orari")
                    ? "bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/25"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Clock className="w-4 h-4 shrink-0" />
                <span>Orari &amp; Festività</span>
              </Link>
              <Link
                href="/dashboard/impostazioni"
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                  isActive("/dashboard/impostazioni")
                    ? "bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/25"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Settings className="w-4 h-4 shrink-0" />
                <span>Impostazioni &amp; Canali</span>
              </Link>


            </div>
          </nav>

          {/* Bottom Bar: Link Vetrina & Logout */}
          <div className="p-3 border-t border-slate-800 bg-slate-900/90 space-y-2">
            <Link
              href="/"
              target="_blank"
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-800/80 text-slate-300 hover:text-white text-xs transition"
            >
              <span className="flex items-center gap-2">
                <ExternalLink className="w-3.5 h-3.5 text-amber-400" />
                Sito vetrina
              </span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>

            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Esci dal Gestionale</span>
            </button>

            <div className="flex items-center justify-between px-1 text-[10px] text-slate-400/70 font-mono pt-1">
              <span>Showly · Taaaac</span>
              <span>
                v{process.env.NEXT_PUBLIC_APP_VERSION || "1.0.0"}
                {process.env.NEXT_PUBLIC_GIT_COMMIT ? ` · ${process.env.NEXT_PUBLIC_GIT_COMMIT}` : ""}
              </span>
            </div>
          </div>
        </aside>

        {/* CONTENUTO PRINCIPALE */}
        <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
          <main className="flex-1 p-3 pb-24 md:pb-6 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto min-w-0">
            {children}
          </main>
        </div>
      </div>

      {/* Barra in basso (solo telefono): le cose di ogni giorno + il menu completo */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 grid pb-[env(safe-area-inset-bottom)]"
        style={{ gridTemplateColumns: `repeat(${vociBarraBassa.length + 1}, minmax(0, 1fr))` }}
        aria-label="Navigazione principale"
      >
        {vociBarraBassa.map((v) => {
          const attiva = isActive(v.href);
          return (
            <Link
              key={v.href}
              href={v.href}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[56px] text-[11px] font-semibold ${attiva ? "text-indigo-600" : "text-slate-500"}`}
            >
              <span className="text-xl leading-none">{v.icon}</span>
              <span>{v.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 min-h-[56px] text-[11px] font-semibold text-slate-500 cursor-pointer"
        >
          <span className="text-xl leading-none">☰</span>
          <span>Altro</span>
        </button>
      </nav>
    </div>
  );
}
