import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { eseguiBuoniCompleanno, leggiRegoleCompleanno, prossimoCompleanno } from "@/lib/compleanni";
import { assicuraTokenTessera, leggiRegole } from "@/lib/fidelity";
import { emettiBuono, TipoValore } from "@/lib/buoni";
import { numeroPerWhatsApp, puoRicevereMessaggi } from "@/lib/phone";

// Caricare punti in cassa o per un appuntamento/ordine conta come visita: i giorni di assenza
// partono dal piu' recente tra l'ultima visita e l'ultimo carico punti.
const piuRecente = (a: Date | null | undefined, b: Date | null | undefined): Date | null =>
  !a ? b ?? null : !b ? a : new Date(a).getTime() >= new Date(b).getTime() ? a : b;

export const dynamic = "force-dynamic";

const MESI_BREVI = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];

function etichettaBuono(b: { tipoValore: string; importoIniziale: number; percentuale: number | null; descrizioneServizio: string | null }): string {
  if (b.tipoValore === "PERCENTUALE" && b.percentuale) return `Sconto -${b.percentuale}%`;
  if (b.tipoValore === "SERVIZIO" && b.descrizioneServizio) return b.descrizioneServizio;
  return `Buono ${b.importoIniziale.toFixed(2).replace(".00", "")} €`;
}

export async function GET(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  }

  await eseguiBuoniCompleanno({ host: req.headers.get("host") }).catch(() => null);

  const oggi = new Date();
  const inizioOggi = new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate());
  const msGiorno = 86400000;

  const [imp, regoleCompleanno, regoleFedelta, clientiRaw, buoniCompleanno] = await Promise.all([
    prisma.impostazioni.findUnique({ where: { id: "singleton" }, select: { nomeAttivita: true } }),
    leggiRegoleCompleanno(),
    leggiRegole(),
    prisma.clienteNewsletter.findMany({
      where: {
        OR: [{ telefono: null }, { NOT: { telefono: { startsWith: "CANCELLATO" } } }],
      },
      include: {
        pointsMovements: { select: { createdAt: true }, orderBy: { createdAt: "desc" } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.giftCard.findMany({
      where: { motivo: "COMPLEANNO", stato: "ATTIVA" },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const mappaBuoni = new Map<string, (typeof buoniCompleanno)[number]>();
  for (const b of buoniCompleanno) {
    if (b.clienteId && !mappaBuoni.has(b.clienteId)) mappaBuoni.set(b.clienteId, b);
  }

  let conCellulare = 0;
  let conDataNascita = 0;
  let conConsensoMarketing = 0;

  const compleanni: any[] = [];
  const inattivi: any[] = [];
  const vip: any[] = [];
  const premiOrdinati = [...(regoleFedelta.rewards || [])].sort((a, b) => a.pointsRequired - b.pointsRequired);
  const candidatiPremio: any[] = [];

  for (const c of clientiRaw) {
    const nomeCompleto = c.nome?.trim() || c.email?.split("@")[0] || "Ospite Atelier";
    const tel = c.telefono?.trim() || "";
    const okWa = tel ? puoRicevereMessaggi(tel) : false;
    const waNumero = okWa ? numeroPerWhatsApp(tel) : "";
    const consensoMarketing = Boolean(c.consensoPrivacy && c.stato !== "DISISCRITTO");
    const visite = c.pointsMovements.length;
    const ultimaData = piuRecente(c.ultimoContatto, c.pointsMovements[0]?.createdAt);
    const isVip = c.stato === "VIP" || visite >= 4 || c.loyaltyPoints >= 100;

    if (okWa) conCellulare++;
    if (c.dataNascita) conDataNascita++;
    if (consensoMarketing) conConsensoMarketing++;

    if (c.dataNascita) {
      const pross = prossimoCompleanno(c.dataNascita, oggi);
      const giorniMancanti = Math.round((pross.getTime() - inizioOggi.getTime()) / msGiorno);
      if (giorniMancanti >= 0 && giorniMancanti <= 60) {
        const b = mappaBuoni.get(c.id);
        compleanni.push({
          id: c.id,
          nome: nomeCompleto,
          telefono: tel,
          waNumero,
          email: c.email,
          consensoMarketing,
          punti: c.loyaltyPoints,
          visite,
          giornoMese: `${pross.getDate()} ${MESI_BREVI[pross.getMonth()]}`,
          giorniMancanti,
          annoCompleanno: pross.getFullYear(),
          buono: b ? { id: b.id, codice: b.codice, tokenPubblico: b.tokenPubblico, etichetta: etichettaBuono(b) } : null,
        });
      }
    }

    if (ultimaData && c.stato !== "DISISCRITTO") {
      const giorniAssenza = Math.floor((inizioOggi.getTime() - new Date(ultimaData).getTime()) / msGiorno);
      if (giorniAssenza >= 45) {
        inattivi.push({
          id: c.id,
          nome: nomeCompleto,
          telefono: tel,
          waNumero,
          email: c.email,
          consensoMarketing,
          punti: c.loyaltyPoints,
          visite,
          giorniAssenza,
        });
      }
    }

    if (c.stato !== "DISISCRITTO" && (isVip || visite >= 2 || c.loyaltyPoints >= 30 || c.stato === "ATTIVO")) {
      vip.push({
        id: c.id,
        nome: nomeCompleto,
        telefono: tel,
        waNumero,
        email: c.email,
        consensoMarketing,
        punti: c.loyaltyPoints,
        visite,
        isVip,
      });
    }

    if (regoleFedelta.enabled && premiOrdinati.length > 0 && c.loyaltyPoints > 0) {
      const prossimo = premiOrdinati.find((p) => p.pointsRequired > c.loyaltyPoints);
      const sbloccato = [...premiOrdinati].reverse().find((p) => c.loyaltyPoints >= p.pointsRequired);
      if (sbloccato) {
        candidatiPremio.push({ cliente: c, nomeCompleto, tel, waNumero, consensoMarketing, premioNome: sbloccato.name, puntiRichiesti: sbloccato.pointsRequired, puntiMancanti: 0 });
      } else if (prossimo) {
        const mancanti = prossimo.pointsRequired - c.loyaltyPoints;
        if (mancanti <= Math.max(15, Math.ceil(prossimo.pointsRequired * 0.35))) {
          candidatiPremio.push({ cliente: c, nomeCompleto, tel, waNumero, consensoMarketing, premioNome: prossimo.name, puntiRichiesti: prossimo.pointsRequired, puntiMancanti: mancanti });
        }
      }
    }
  }

  compleanni.sort((a, b) => a.giorniMancanti - b.giorniMancanti || a.nome.localeCompare(b.nome));
  inattivi.sort((a, b) => b.visite - a.visite || a.giorniAssenza - b.giorniAssenza);
  vip.sort((a, b) => Number(b.isVip) - Number(a.isVip) || b.punti - a.punti || b.visite - a.visite);
  candidatiPremio.sort((a, b) => a.puntiMancanti - b.puntiMancanti || b.cliente.loyaltyPoints - a.cliente.loyaltyPoints);

  const quasiAPremio = await Promise.all(
    candidatiPremio.slice(0, 30).map(async (x) => ({
      id: x.cliente.id,
      nome: x.nomeCompleto,
      telefono: x.tel,
      waNumero: x.waNumero,
      email: x.cliente.email,
      consensoMarketing: x.consensoMarketing,
      punti: x.cliente.loyaltyPoints,
      premioNome: x.premioNome,
      puntiRichiesti: x.puntiRichiesti,
      puntiMancanti: x.puntiMancanti,
      tokenTessera: x.cliente.loyaltyToken || (await assicuraTokenTessera(x.cliente.id)),
    }))
  );

  return NextResponse.json({
    nomeAttivita: imp?.nomeAttivita?.trim() || "Atelier Aurora",
    settore: "artigiano",
    regoleCompleanno,
    fedeltaAttiva: regoleFedelta.enabled,
    statisticheRubrica: {
      totaleClienti: clientiRaw.length,
      conCellulare,
      conDataNascita,
      senzaDataNascita: Math.max(0, clientiRaw.length - conDataNascita),
      conConsensoMarketing,
    },
    compleanni,
    quasiAPremio,
    inattivi: inattivi.slice(0, 50),
    vip: vip.slice(0, 50),
  });
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const clienteId = typeof body?.clienteId === "string" ? body.clienteId : "";
  if (!clienteId) return NextResponse.json({ error: "Cliente non valido" }, { status: 400 });

  const cliente = await prisma.clienteNewsletter.findUnique({ where: { id: clienteId } });
  if (!cliente) return NextResponse.json({ error: "Cliente non trovato" }, { status: 404 });

  const regole = await leggiRegoleCompleanno();
  const tipoValore: TipoValore = ["IMPORTO", "PERCENTUALE", "SERVIZIO"].includes(body?.tipoValore) ? body.tipoValore : regole.tipoValore;
  const anno = Number(body?.anno) || new Date().getFullYear();
  const marcatore = `Buono compleanno ${anno}`;

  const esistente = await prisma.giftCard.findFirst({
    where: { clienteId, motivo: "COMPLEANNO", stato: "ATTIVA", note: { contains: marcatore } },
  });
  if (esistente) {
    return NextResponse.json({
      ok: true,
      buono: { id: esistente.id, codice: esistente.codice, tokenPubblico: esistente.tokenPubblico, etichetta: etichettaBuono(esistente) },
    });
  }

  const validitaGiorni = Number.isFinite(Number(body?.validitaGiorni)) ? Number(body.validitaGiorni) : regole.validitaGiorni || 30;
  const scadenza = validitaGiorni > 0 ? new Date(Date.now() + validitaGiorni * 86400000) : null;
  const nomeCompleto = cliente.nome?.trim() || cliente.email?.split("@")[0] || "Ospite Atelier";

  try {
    const creato = await emettiBuono({
      motivo: "COMPLEANNO",
      tipoValore,
      importo: tipoValore === "IMPORTO" ? Number(body?.importo) || regole.importo || 10 : null,
      percentuale: tipoValore === "PERCENTUALE" ? Number(body?.percentuale) || regole.percentuale || 20 : null,
      descrizioneServizio:
        tipoValore === "SERVIZIO" ? (typeof body?.servizio === "string" && body.servizio.trim()) || regole.servizio || "Lucidatura gioiello omaggio" : null,
      dataScadenza: scadenza,
      spesaMinima: regole.spesaMinima > 0 ? regole.spesaMinima : null,
      usoParziale: false,
      clienteId: cliente.id,
      beneficiarioNome: nomeCompleto,
      note: `${marcatore} (da Cabina Marketing)`,
      operatore: "Staff",
    });

    return NextResponse.json({
      ok: true,
      buono: { id: creato.id, codice: creato.codice, tokenPubblico: creato.tokenPubblico, etichetta: etichettaBuono(creato) },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Impossibile creare il buono compleanno" }, { status: 400 });
  }
}
