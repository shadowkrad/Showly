// Lettura del catalogo (usata dal gestionale, dalla vetrina e dalla Cassaforte).
// Sta qui e non nel file della rotta: una rotta può esportare solo i suoi metodi.
import { prisma } from "@/lib/db";
import { DEFAULT_SHOWLY_CONFIG } from "@/lib/config";

export interface ArticoloDTO {
  id: string;
  codice: string;
  titolo: string;
  categoria: string;
  specifiche: string;
  prezzo: string;
  mostraPrezzo: boolean;
  visibilita: "PUBBLICO" | "CASSAFORTE" | "NASCOSTO";
  inEvidenza: boolean;
  ordineVetrina: number;
  fotoPrincipale: string;
  fotoStillLife: string[];
  posX: number;
  posY: number;
  zoom: number;
  disponibile: boolean;
}

// Memoria condivisa di fallback per ambienti serverless read-only (es. demo Vercel)
export const globalForCatalog = globalThis as unknown as {
  memoryCatalog?: ArticoloDTO[];
};

function getInitialSeedCatalog(): ArticoloDTO[] {
  return DEFAULT_SHOWLY_CONFIG.catalog.items.map((item, idx) => ({
    id: item.id,
    codice: item.code || `AUR-${101 + idx}`,
    titolo: item.title,
    categoria: item.category,
    specifiche: item.specs,
    prezzo: item.price,
    mostraPrezzo: item.showPriceOverride ?? true,
    visibilita: item.visibilita || "PUBBLICO",
    inEvidenza: Boolean(item.inEvidenza),
    ordineVetrina: idx,
    fotoPrincipale: item.imageUrl,
    fotoStillLife: item.galleryImages || [],
    posX: item.posX ?? 50,
    posY: item.posY ?? 50,
    zoom: item.zoom ?? 1,
    disponibile: true,
  }));
}

export async function loadArticoli(): Promise<ArticoloDTO[]> {
  try {
    const rows = await prisma.prodottoCreazione.findMany({
      orderBy: { ordineVetrina: "asc" },
    });

    if (rows.length === 0) {
      const seed = getInitialSeedCatalog();
      try {
        for (const item of seed) {
          await prisma.prodottoCreazione.create({
            data: {
              id: item.id,
              codice: item.codice,
              titolo: item.titolo,
              categoria: item.categoria,
              specifiche: item.specifiche,
              prezzo: item.prezzo,
              mostraPrezzo: item.mostraPrezzo,
              visibilita: item.visibilita,
              inEvidenza: item.inEvidenza,
              ordineVetrina: item.ordineVetrina,
              fotoPrincipale: item.fotoPrincipale,
              fotoStillLife: JSON.stringify(item.fotoStillLife),
              posX: item.posX,
              posY: item.posY,
              zoom: item.zoom,
              disponibile: item.disponibile,
            },
          });
        }
      } catch {
        // Se SQLite è in sola lettura su Vercel, usa memoryCatalog
      }
      globalForCatalog.memoryCatalog = seed;
      return seed;
    }

    const mapped: ArticoloDTO[] = rows.map((r) => {
      let gallery: string[] = [];
      try {
        gallery = JSON.parse(r.fotoStillLife || "[]");
      } catch {
        gallery = [];
      }
      return {
        id: r.id,
        codice: r.codice || "AUR-001",
        titolo: r.titolo,
        categoria: r.categoria,
        specifiche: r.specifiche || "",
        prezzo: r.prezzo || "€ 0",
        mostraPrezzo: r.mostraPrezzo,
        visibilita: (r.visibilita as "PUBBLICO" | "CASSAFORTE" | "NASCOSTO") || "PUBBLICO",
        inEvidenza: r.inEvidenza,
        ordineVetrina: r.ordineVetrina,
        fotoPrincipale: r.fotoPrincipale,
        fotoStillLife: gallery,
        posX: r.posX ?? 50,
        posY: r.posY ?? 50,
        zoom: r.zoom ?? 1,
        disponibile: r.disponibile,
      };
    });

    globalForCatalog.memoryCatalog = mapped;
    return mapped;
  } catch {
    if (!globalForCatalog.memoryCatalog) {
      globalForCatalog.memoryCatalog = getInitialSeedCatalog();
    }
    return globalForCatalog.memoryCatalog;
  }
}
