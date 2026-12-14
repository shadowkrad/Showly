// TEMPORANEA (solo ramo demo): dice perché l'archivio di prova non si apre. Solo sì/no, nessun dato.
import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const demo = path.join(process.cwd(), "prisma", "demo.db");
  let copia = "non provata";
  try {
    fs.copyFileSync(demo, path.join("/tmp", "diagnosi.db"));
    copia = "riuscita";
  } catch (e: any) {
    copia = String(e?.code || "fallita");
  }
  let interroga = "non provata";
  try {
    const { prisma } = await import("@/lib/db");
    await prisma.impostazioni.count();
    interroga = "riuscita";
  } catch (e: any) {
    interroga = String(e?.message || "").trim().split("\n").pop()!.slice(0, 160);
  }
  return NextResponse.json({
    vercel: Boolean(process.env.VERCEL),
    cartella: process.cwd(),
    demoPresente: fs.existsSync(demo),
    copia,
    indirizzo: (process.env.DATABASE_URL || "").startsWith("file:/tmp/") ? "tmp" : (process.env.DATABASE_URL || "").startsWith("file:") ? "file altrove" : process.env.DATABASE_URL ? "altro" : "vuoto",
    interroga,
  });
}
