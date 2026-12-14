// Secondo fattore OBBLIGATORIO per il titolare (modulo 1.3.0).
// Vale come secondo fattore: il codice dell'app (TOTP) oppure almeno un dispositivo con passkey attivo.
// Interruttore di emergenza: SECONDO_FATTORE_OBBLIGATORIO=false nel file .env del gestionale.
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { prisma } from "./db";
import { isAdminAuthenticated, haSessioneConfigurazione } from "./auth";
import { verifyTotpToken, verifyAndConsumeBackupCode } from "./security";

export const secondoFattoreObbligatorio = () => process.env.SECONDO_FATTORE_OBBLIGATORIO !== "false";

export const utenteTitolare = () => prisma.user.findFirst({ orderBy: { createdAt: "asc" } });

/** Il codice dell'app è salvato sul titolare locale: se non esiste (accesso gestito dal Core) lo crea, con password casuale. */
export async function assicuraUtenteTitolare() {
  const esistente = await utenteTitolare();
  if (esistente) return esistente;
  return prisma.user.create({
    data: {
      email: process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase() || "titolare@showly.locale",
      passwordHash: await bcrypt.hash(randomBytes(32).toString("base64url"), 10),
      nome: "Titolare",
    },
  });
}

export async function statoSecondoFattore(): Promise<{ codice: boolean; passkey: boolean }> {
  const [utente, dispositivi] = await Promise.all([utenteTitolare(), prisma.registeredDevice.count({ where: { status: "ACTIVE" } })]);
  return { codice: Boolean(utente?.mfaEnabled && utente?.mfaSecret), passkey: dispositivi > 0 };
}

/** Codice a 6 cifre dell'app, oppure un codice di recupero (che viene consumato). */
export async function verificaCodiceSecondoFattore(inserito: string): Promise<boolean> {
  const utente = await utenteTitolare();
  if (!utente?.mfaSecret) return false;
  if (verifyTotpToken(utente.mfaSecret, inserito)) return true;
  const recupero = verifyAndConsumeBackupCode(inserito, utente.mfaBackupCodes);
  if (!recupero.valid) return false;
  await prisma.user.update({ where: { id: utente.id }, data: { mfaBackupCodes: recupero.updatedJson } });
  return true;
}

/** Chi può configurare il secondo fattore: il titolare collegato, oppure chi ha la sessione limitata e non ne ha ancora nessuno. */
export async function puoConfigurareSicurezza(): Promise<boolean> {
  if (await isAdminAuthenticated()) return true;
  if (!(await haSessioneConfigurazione())) return false;
  const s = await statoSecondoFattore();
  return !s.codice && !s.passkey;
}
