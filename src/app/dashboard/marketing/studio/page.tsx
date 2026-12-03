import AddonModuleGuard from "@/components/dashboard/AddonModuleGuard";
import { TAAAAC_ADDONS } from "@/lib/taaaac-client";
import StudioGrafico, { type PresetCampagna } from "@/components/marketing/StudioGrafico";
import { Sparkles } from "lucide-react";

export const dynamic = "force-dynamic";

const PRESETS: PresetCampagna[] = [
  { id: "collezione", nome: "Nuova Collezione", kicker: "✦ CREAZIONI D'AUTORE ✦", titolo: "Nuova Collezione Atelier", sottotitolo: "Pezzi unici lavorati a mano disponibili in anteprima in showroom.", badge: "Pezzi Unici", temaAI: "luxury handcrafted gold jewelry display on dark velvet studio lighting" },
  { id: "vernissage", nome: "Evento / Apertura", kicker: "✦ INVITO IN ATELIER ✦", titolo: "Apertura Straordinaria", sottotitolo: "Un calice di benvenuto per scoprire dal vivo le ultime lavorazioni.", badge: "Su Invito", temaAI: "elegant artisan showroom gallery warm candlelit atmosphere" },
  { id: "sumisura", nome: "Creazione su Misura", kicker: "✦ FATTO A MANO PER TE ✦", titolo: "Il Tuo Pezzo su Misura", sottotitolo: "Progettiamo insieme in bottega un gioiello o regalo irripetibile.", badge: "Prenota Ora", temaAI: "master goldsmith workbench with precious stones and warm light" },
  { id: "regalo", nome: "Voucher d'Autore", kicker: "✦ IDEA REGALO ✦", titolo: "Regala un'Emozione", sottotitolo: "Buono regalo elegante per scegliere liberamente in atelier.", badge: "Buono Regalo", temaAI: "luxury cream and gold gift box with satin ribbon" },
];

export default function ShowlyStudioGraficoPage() {
  return (
    <AddonModuleGuard
      addonId={TAAAAC_ADDONS.MARKETING_1CLICK}
      title="Studio Grafico AI per Atelier & Bottega"
      description="Crea locandine d'autore, inviti, post e storie con il tuo logo, il QR vetrina e sfondi fotografici."
      icon="🎨"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-amber-600" />
              Studio Grafico AI
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Descrivi la creazione o l&apos;evento in atelier, genera locandina e foto con AI e condividila su WhatsApp, Instagram o in vetrina.
            </p>
          </div>
          <a
            href="/dashboard/marketing"
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 transition"
          >
            ← Torna alla Cabina Marketing
          </a>
        </div>
        <StudioGrafico settore="artigiano" presets={PRESETS} />
      </div>
    </AddonModuleGuard>
  );
}
