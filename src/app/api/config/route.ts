import { puoOperare } from "@/lib/accesso";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { DEFAULT_SHOWLY_CONFIG, ShowlyConfig } from "@/lib/config";
import { isAdminAuthenticated } from "@/lib/auth";
import { leggiConfigSalvata, proteggiDatiAttivita } from "@/lib/anagrafica-attivita";

export async function GET() {
  const risposta = await configCompleta();
  if (await puoOperare()) return risposta;
  // al pubblico la vetrina senza i pezzi riservati (Cassaforte) e quelli nascosti
  const cfg = await risposta.json();
  if (Array.isArray(cfg.catalog?.items)) {
    cfg.catalog.items = cfg.catalog.items.filter((i: { visibilita?: string }) => i.visibilita !== "CASSAFORTE" && i.visibilita !== "NASCOSTO");
  }
  return NextResponse.json(cfg);
}

async function configCompleta() {
  let whatsappEnabled = true;
  let coreWhatsappPhone: string | undefined;

  const coreUrl = process.env.TAAAAC_CORE_URL || "https://taaaac.eu";
  const domain =
    process.env.TAAAAC_TENANT_DOMAIN ||
    process.env.TAAAAC_DOMAIN ||
    "showly-demo.taaaac.eu";
  const token =
    process.env.TAAAAC_TENANT_TOKEN ||
    process.env.TAAAAC_TOKEN ||
    "demo-token-showly";

  const isDemo =
    process.env.NODE_ENV === "development" ||
    domain.includes("demo") ||
    domain.includes("localhost") ||
    domain.includes("vercel.app");

  if (!isDemo) {
    try {
      const endpoint = `${coreUrl}/api/public/tenant-config?domain=${encodeURIComponent(
        domain
      )}&token=${encodeURIComponent(token)}`;
      const res = await fetch(endpoint, {
        cache: "no-store",
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(3000),
      });
      if (res.ok) {
        const data = await res.json();
        const tenantNode = data?.tenant || {};
        const rawModules: string[] = Array.isArray(data?.enabledModules)
          ? data.enabledModules
          : Array.isArray(tenantNode?.moduliAttivi)
          ? tenantNode.moduliAttivi
          : [];
        whatsappEnabled =
          Boolean(tenantNode?.whatsappEnabled) ||
          rawModules.some((m) => String(m).toUpperCase().includes("WHATSAPP"));
        coreWhatsappPhone =
          tenantNode?.whatsappDisplayNumber ||
          data?.contact?.phone ||
          data?.phone ||
          undefined;
      }
    } catch {}
  }

  try {
    const impostazioni = await prisma.impostazioni.findUnique({
      where: { id: "singleton" },
    });

    if (impostazioni && impostazioni.showcaseConfig && impostazioni.showcaseConfig !== "{}") {
      try {
        const parsed = JSON.parse(impostazioni.showcaseConfig) as Partial<ShowlyConfig>;
        const resolvedAtelier = {
          ...DEFAULT_SHOWLY_CONFIG.atelier,
          ...(parsed.atelier || {}),
        };
        if (
          (!resolvedAtelier.whatsappButtonText ||
            resolvedAtelier.whatsappButtonText.trim() === "") &&
          (impostazioni.telefono || coreWhatsappPhone)
        ) {
          resolvedAtelier.whatsappButtonText =
            impostazioni.telefono ||
            coreWhatsappPhone ||
            DEFAULT_SHOWLY_CONFIG.atelier.whatsappButtonText;
        }
        return NextResponse.json({
          ...DEFAULT_SHOWLY_CONFIG,
          ...parsed,
          whatsappEnabled,
          brand: { ...DEFAULT_SHOWLY_CONFIG.brand, ...(parsed.brand || {}) },
          business: { ...DEFAULT_SHOWLY_CONFIG.business!, ...(parsed.business || {}) },
          pricing: { ...DEFAULT_SHOWLY_CONFIG.pricing, ...(parsed.pricing || {}) },
          navigation: { ...DEFAULT_SHOWLY_CONFIG.navigation, ...(parsed.navigation || {}) },
          hero: { ...DEFAULT_SHOWLY_CONFIG.hero, ...(parsed.hero || {}) },
          showgallery: { ...DEFAULT_SHOWLY_CONFIG.showgallery, ...(parsed.showgallery || {}) },
          catalog: { ...DEFAULT_SHOWLY_CONFIG.catalog, ...(parsed.catalog || {}) },
          atelier: resolvedAtelier,
          reserveModal: { ...DEFAULT_SHOWLY_CONFIG.reserveModal, ...(parsed.reserveModal || {}) },
          footer: { ...DEFAULT_SHOWLY_CONFIG.footer, ...(parsed.footer || {}) },
        });
      } catch {
        // fallback
      }
    }
    let fidelityRules: any = null;
    try {
      fidelityRules = impostazioni?.fidelityRules ? JSON.parse(impostazioni.fidelityRules) : null;
    } catch {
      fidelityRules = null;
    }
    return NextResponse.json({
      ...DEFAULT_SHOWLY_CONFIG,
      whatsappEnabled,
      fidelitySettings: {
        enabled: Boolean(impostazioni?.fidelityEnabled),
        pointsPerEuro: fidelityRules?.pointsPerEuro || 1,
        welcomeBonusPoints: fidelityRules?.welcomeBonusPoints ?? 15,
        minPointsToRedeem: fidelityRules?.minPointsToRedeem || 60,
        rewardVoucherMonths: fidelityRules?.rewardVoucherMonths ?? 6,
        compleanno: fidelityRules?.compleanno,
        rewards: fidelityRules?.rewards || [
          { id: "rew_s1", name: "Pulizia e lucidatura gioielli omaggio", pointsRequired: 60, rewardType: "FREE_ITEM", freeItemName: "Pulizia e lucidatura di un gioiello" },
          { id: "rew_s2", name: "Sconto 20€ sul prossimo acquisto", pointsRequired: 120, rewardType: "DISCOUNT", discountAmount: 20 },
          { id: "rew_s3", name: "Pezzo in omaggio fino a 50€", pointsRequired: 250, rewardType: "FREE_ITEM", freeItemName: "Gioiello a scelta fino a 50€" },
        ],
      },
      atelier: {
        ...DEFAULT_SHOWLY_CONFIG.atelier,
        whatsappButtonText:
          impostazioni?.telefono ||
          coreWhatsappPhone ||
          DEFAULT_SHOWLY_CONFIG.atelier.whatsappButtonText,
      },
    });
  } catch {
    return NextResponse.json({
      ...DEFAULT_SHOWLY_CONFIG,
      whatsappEnabled,
    });
  }
}

export async function PUT(req: NextRequest) {
  const isAuth = await isAdminAuthenticated();
  if (!isAuth) {
    return NextResponse.json({ error: "Accesso non autorizzato" }, { status: 401 });
  }

  try {
    const { fidelitySettings, ...rawBody } = await req.json();
    // Lo Studio (?da=studio) NON puo' cambiare i dati dell'attivita': restano quelli delle Impostazioni
    const body = new URL(req.url).searchParams.get("da") === "studio"
      ? proteggiDatiAttivita(rawBody, await leggiConfigSalvata())
      : rawBody;
    const fidelityData: Record<string, unknown> =
      fidelitySettings !== undefined
        ? { fidelityEnabled: Boolean(fidelitySettings?.enabled), fidelityRules: JSON.stringify(fidelitySettings) }
        : {};
    await prisma.impostazioni.upsert({
      where: { id: "singleton" },
      update: {
        nomeAttivita: body.brand?.name || "Atelier Aurora",
        telefono: body.business?.telefono || "+39 0575 889211",
        indirizzo: body.atelier?.addressText || "Via del Corso 24, Arezzo",
        showcaseConfig: JSON.stringify(body),
        mostraPrezzi: body.pricing?.showPricesGlobally ?? true,
        ...fidelityData,
      },
      create: {
        id: "singleton",
        nomeAttivita: body.brand?.name || "Atelier Aurora",
        telefono: body.business?.telefono || "+39 0575 889211",
        indirizzo: body.atelier?.addressText || "Via del Corso 24, Arezzo",
        showcaseConfig: JSON.stringify(body),
        mostraPrezzi: body.pricing?.showPricesGlobally ?? true,
        ...fidelityData,
      },
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
