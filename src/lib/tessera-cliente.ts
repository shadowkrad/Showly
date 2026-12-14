// Come si leggono e si creano i clienti in Showly per la richiesta della tessera.
import { prisma } from "@/lib/db";
import { sendNotificationMail } from "./taaaac-mailer";
import { impDaBrand } from "./brand-locale";

export async function elencoClienti(): Promise<{ id: string; email: string | null; telefono: string | null }[]> {
  const righe = await prisma.clienteNewsletter.findMany({ select: { id: true, email: true, telefono: true } });
  return righe.map((r) => ({ id: r.id, email: r.email, telefono: r.telefono }));
}

export async function leggiCliente(id: string): Promise<{ nome: string; email: string | null } | null> {
  const c = await prisma.clienteNewsletter.findUnique({ where: { id }, select: { nome: true, email: true } });
  return c && { nome: c.nome || "", email: c.email };
}

export async function creaCliente(d: { nome: string; cognome: string; email: string; telefono: string; promozioni: boolean }): Promise<string> {
  return (await prisma.clienteNewsletter.create({ data: { nome: `${d.nome} ${d.cognome}`, telefono: d.telefono, email: d.email, consensoPrivacy: true, stato: d.promozioni ? "ATTIVO" : "DISISCRITTO" }, select: { id: true } })).id;
}

export async function togliToken(id: string): Promise<void> {
  await prisma.clienteNewsletter.update({ where: { id }, data: { loyaltyToken: null } });
}

export async function nomeAttivita(): Promise<string> {
  return (await impDaBrand().catch(() => null))?.brandName || "la nostra attività";
}

export async function inviaEmail(to: string, subject: string, html: string, senderName: string): Promise<boolean> {
  return (await sendNotificationMail({ to, subject, html, senderName })).success;
}

export async function leggiToken(id: string): Promise<string | null> {
  return (await prisma.clienteNewsletter.findUnique({ where: { id }, select: { loyaltyToken: true } }))?.loyaltyToken ?? null;
}
