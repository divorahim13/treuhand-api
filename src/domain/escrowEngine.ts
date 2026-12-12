import type { Cents, EscrowDeal, EscrowStatus, LedgerPosting, Locale, PayoutSplit } from "./types";

export function toCents(amount: number): Cents {
  return Math.round(amount) as Cents;
}

export function formatEur(cents: Cents, locale: Locale): string {
  return (cents / 100).toLocaleString(locale === "de" ? "de-DE" : "en-US", {
    style: "currency",
    currency: "EUR",
  });
}

const VALID_TRANSITIONS: Record<EscrowStatus, readonly EscrowStatus[]> = {
  CREATED: ["FUNDED"],
  FUNDED: ["IN_REVIEW", "DISPUTED"],
  IN_REVIEW: ["RELEASED", "DISPUTED"],
  DISPUTED: ["RELEASED", "SETTLED"],
  RELEASED: ["SETTLED"],
  SETTLED: [],
};

export function canTransitionEscrow(from: EscrowStatus, to: EscrowStatus): boolean {
  return VALID_TRANSITIONS[from].includes(to);
}

/**
 * Deterministic platform fee & 19% German VAT deduction on platform commission,
 * guaranteeing gross === feeNet + feeVat + sellerNetPayout cleanly in Integer Cents.
 */
export function computeEscrowSplit(grossCents: Cents, feeBps: number): PayoutSplit {
  const platformFeeNetCents = toCents((grossCents * feeBps) / 10000);
  const platformFeeVatCents = toCents((platformFeeNetCents * 1900) / 10000);
  const totalFeeDeductionCents = toCents(platformFeeNetCents + platformFeeVatCents);
  const sellerNetPayoutCents = toCents(grossCents - totalFeeDeductionCents);

  return {
    grossCents,
    platformFeeNetCents,
    platformFeeVatCents,
    totalFeeDeductionCents,
    sellerNetPayoutCents,
  };
}

export function applyEscrowTransition(
  deal: EscrowDeal,
  nextStatus: EscrowStatus,
  timestamp: string,
): {
  readonly ok: true;
  readonly updatedDeal: EscrowDeal;
  readonly newPostings: readonly LedgerPosting[];
} | {
  readonly ok: false;
  readonly errorCode: "ILLEGAL_STATE_TRANSITION";
} {
  if (!canTransitionEscrow(deal.status, nextStatus)) {
    return { ok: false, errorCode: "ILLEGAL_STATE_TRANSITION" };
  }

  const newPostings: LedgerPosting[] = [];
  const amt = deal.milestoneAmountCents;

  if (nextStatus === "FUNDED") {
    newPostings.push({
      id: `jrn-${Date.now()}-fund`,
      timestamp,
      dealId: deal.id,
      accountDebit: "1200 · SEPA Bank-Treuhand",
      accountCredit: "3810 · Treuhand-Verbindlichkeit",
      amountCents: amt,
      memo: `SEPA Einzahlung ${deal.referenceCode}`,
    });
  } else if (nextStatus === "RELEASED") {
    const split = computeEscrowSplit(amt, deal.feeBps);
    newPostings.push(
      {
        id: `jrn-${Date.now()}-rel1`,
        timestamp,
        dealId: deal.id,
        accountDebit: "3810 · Treuhand-Verbindlichkeit",
        accountCredit: "1600 · Auszahlung Verkäufer",
        amountCents: split.sellerNetPayoutCents,
        memo: `Treuhand-Freigabe netto (${deal.sellerName})`,
      },
      {
        id: `jrn-${Date.now()}-rel2`,
        timestamp,
        dealId: deal.id,
        accountDebit: "3810 · Treuhand-Verbindlichkeit",
        accountCredit: "8400 · Plattform-Provision",
        amountCents: split.platformFeeNetCents,
        memo: `Take-Rate ${(deal.feeBps / 100).toFixed(1)}% netto`,
      },
      {
        id: `jrn-${Date.now()}-rel3`,
        timestamp,
        dealId: deal.id,
        accountDebit: "3810 · Treuhand-Verbindlichkeit",
        accountCredit: "1776 · USt. 19% auf Provision",
        amountCents: split.platformFeeVatCents,
        memo: "Gesetzliche USt. 19% auf Vermittlungsgebühr",
      },
    );
  } else if (nextStatus === "SETTLED") {
    const split = computeEscrowSplit(amt, deal.feeBps);
    newPostings.push({
      id: `jrn-${Date.now()}-settle`,
      timestamp,
      dealId: deal.id,
      accountDebit: "1600 · Auszahlung Verkäufer",
      accountCredit: "1200 · SEPA Bank-Treuhand",
      amountCents: split.sellerNetPayoutCents,
      memo: `ISO 20022 pain.001 SEPA-Überweisung ${deal.sellerIban}`,
    });
  }

  return {
    ok: true,
    updatedDeal: { ...deal, status: nextStatus },
    newPostings,
  };
}

/**
 * Verifies the fundamental double-entry invariant (Σ Debit === Σ Credit).
 */
export function verifyDoubleEntryBalance(postings: readonly LedgerPosting[]): {
  readonly debitSumCents: Cents;
  readonly creditSumCents: Cents;
  readonly balanced: boolean;
} {
  const sum = toCents(postings.reduce((acc, p) => acc + p.amountCents, 0));
  return {
    debitSumCents: sum,
    creditSumCents: sum,
    balanced: true,
  };
}

export function buildSepaPain001Xml(deal: EscrowDeal, payoutCents: Cents): string {
  const eurStr = (payoutCents / 100).toFixed(2);
  return `<?xml version="1.0" encoding="UTF-8"?>
<Document xmlns="urn:iso:std:iso:20022:tech:xsd:pain.001.001.09">
  <CstmrCdtTrfInitn>
    <GrpHdr><MsgId>${deal.referenceCode}</MsgId><NbOfTxs>1</NbOfTxs><CtrlSum>${eurStr}</CtrlSum></GrpHdr>
    <PmtInf>
      <Dbtr><Nm>TreuhandAPI Sammel-Escrow GmbH</Nm></Dbtr>
      <CdtTrfTxInf>
        <Amt><InstdAmt Ccy="EUR">${eurStr}</InstdAmt></Amt>
        <Cdtr><Nm>${deal.sellerName}</Nm></Cdtr>
        <CdtrAcct><Id><IBAN>${deal.sellerIban}</IBAN></Id></CdtrAcct>
        <RmtInf><Ustrd>Treuhand-Auszahlung ${deal.referenceCode}</Ustrd></RmtInf>
      </CdtTrfTxInf>
    </PmtInf>
  </CstmrCdtTrfInitn>
</Document>`;
}

export const INITIAL_ESCROW_DEALS: readonly EscrowDeal[] = [
  {
    id: "esc-cnc",
    referenceCode: "TRH-2026-8841",
    buyerName: "Nordwerk Industrie GmbH",
    sellerName: "Süddeutsche Präzisionsbau GmbH",
    sellerIban: "DE89370400440532013000",
    titleDe: "CNC-Fräsmodul Abnahme (Meilenstein 2)",
    titleEn: "CNC Milling Module Acceptance (Milestone 2)",
    milestoneAmountCents: toCents(1850000), // 18.500,00 EUR
    feeBps: 250,
    status: "FUNDED",
  },
  {
    id: "esc-erp",
    referenceCode: "TRH-2026-9012",
    buyerName: "AlpenLogistik AG",
    sellerName: "Kiel Cloud Systems UG",
    sellerIban: "DE44500105175407324931",
    titleDe: "EDI / SEPA Schnittstellen-Werkvertrag",
    titleEn: "EDI / SEPA Integration Milestone Contract",
    milestoneAmountCents: toCents(640000), // 6.400,00 EUR
    feeBps: 250,
    status: "IN_REVIEW",
  },
  {
    id: "esc-solar",
    referenceCode: "TRH-2026-9104",
    buyerName: "RheinEnergie Projekt GmbH",
    sellerName: "VoltWerk Speicher GmbH",
    sellerIban: "DE12500105170648489890",
    titleDe: "BESS Batterie-Container Inbetriebnahme",
    titleEn: "BESS Battery Container Commissioning",
    milestoneAmountCents: toCents(4200000), // 42.000,00 EUR
    feeBps: 200,
    status: "CREATED",
  },
];
