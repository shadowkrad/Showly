// Dove ogni gestionale tiene la configurazione "showcase" (qui anche le scelte grafiche `cartaGraficaV2`).
// QUESTO È L'UNICO FILE DEL MOTORE CHE CAMBIA DA UN MODULO ALL'ALTRO: non viene copiato da sync-carta.mjs.
import { prisma, ensureDatabase } from "@/lib/db";

/** Configurazione grezza + colore di riferimento dell'attività (serve se l'esercente non ne ha scelto uno). */
export async function leggiShowcase(): Promise<{ raw: Record<string, any>; coloreAccento: string }> {
  await ensureDatabase();
  const imp = await prisma.impostazioni.findUnique({ where: { id: "singleton" } });
  let raw: Record<string, any> = {};
  try {
    if (imp?.showcaseConfig) raw = typeof imp.showcaseConfig === "string" ? JSON.parse(imp.showcaseConfig) : imp.showcaseConfig;
  } catch {
    raw = {};
  }
  return { raw, coloreAccento: "#3F4B2A" };
}

export async function scriviShowcase(raw: Record<string, any>): Promise<void> {
  await prisma.impostazioni.upsert({
    where: { id: "singleton" },
    create: { id: "singleton", showcaseConfig: JSON.stringify(raw) },
    update: { showcaseConfig: JSON.stringify(raw) },
  });
}
