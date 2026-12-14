// Fa decadere le sessioni del titolare già aperte (1.3.0): telefono perso o recupero dell'accesso.
// Nessuna colonna nuova: in tokenVersion si scrive il momento della revoca (in secondi).
import { prisma } from "./db";

const SOGLIA = 1_000_000_000; // sotto questo valore è il vecchio contatore: nessuna revoca

/** Vero se una sessione emessa in quel momento (millisecondi) è ancora buona. */
export async function sessioneNonRevocata(emessaIl: number): Promise<boolean> {
  try {
    const t = await prisma.user.findFirst({ orderBy: { createdAt: "asc" }, select: { tokenVersion: true } });
    const v = t?.tokenVersion ?? 0;
    return v < SOGLIA || emessaIl >= v * 1000;
  } catch {
    return false;
  }
}

export async function revocaSessioniTitolare(): Promise<void> {
  const tokenVersion = Math.floor(Date.now() / 1000);
  // in Showly il titolare locale può non esistere ancora (si entra con la password dell'ambiente): va creato
  const { assicuraUtenteTitolare } = await import("./secondo-fattore");
  await assicuraUtenteTitolare();
  await prisma.user.updateMany({ data: { tokenVersion } });
}
