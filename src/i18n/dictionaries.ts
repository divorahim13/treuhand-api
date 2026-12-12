import type { EscrowStatus, Locale } from "@/domain/types";

export interface TreuhandDictionary {
  readonly brand: {
    readonly name: string;
    readonly badge: string;
    readonly portfolioBack: string;
  };
  readonly hero: {
    readonly lead: string;
    readonly dealsTitle: string;
    readonly stateTitle: string;
    readonly ledgerTitle: string;
    readonly splitTitle: string;
    readonly sepaExportBtn: string;
    readonly balanceBadge: string;
  };
  readonly actions: {
    readonly fund: string;
    readonly review: string;
    readonly release: string;
    readonly settle: string;
    readonly dispute: string;
    readonly testIllegalBtn: string;
  };
  readonly labels: {
    readonly gross: string;
    readonly feeNet: string;
    readonly feeVat: string;
    readonly sellerPayout: string;
    readonly illegalGuardPrefix: string;
  };
  readonly statusNames: Record<EscrowStatus, string>;
}

export const TREUHAND_DICTIONARIES: Record<Locale, TreuhandDictionary> = {
  de: {
    brand: {
      name: "TreuhandAPI",
      badge: "B2B ESCROW // SEPA PAIN.001",
      portfolioBack: "Portfolio · devdivo.my.id",
    },
    hero: {
      lead: "Deterministische B2B-Treuhand-State-Machine, doppelte Buchführung (Soll = Haben), Take-Rate/MwSt.-Split & ISO 20022 SEPA-Export.",
      dealsTitle: "01 · Aktive Treuhand-Verträge",
      stateTitle: "02 · Zustandsautomat & Auszahlungs-Split",
      ledgerTitle: "03 · Doppelte Buchführung (GoBD Journal)",
      splitTitle: "Integer-Cent Auszahlungsaufteilung",
      sepaExportBtn: "SEPA pain.001 XML",
      balanceBadge: "SOLL = HABEN · AUSGEGLICHEN",
    },
    actions: {
      fund: "SEPA einzahlen (FUNDED)",
      review: "Abnahme starten (IN_REVIEW)",
      release: "Freigeben (RELEASED)",
      settle: "SEPA auszahlen (SETTLED)",
      dispute: "Streitfall (DISPUTED)",
      testIllegalBtn: "Test: Ungültiger Sprung",
    },
    labels: {
      gross: "Meilenstein Brutto",
      feeNet: "Plattform-Provision",
      feeVat: "USt. 19% auf Provision",
      sellerPayout: "Auszahlung Verkäufer",
      illegalGuardPrefix: "STATE GUARD BLOCKIERT",
    },
    statusNames: {
      CREATED: "ERSTELLT",
      FUNDED: "GEDECKT (TREUHAND)",
      IN_REVIEW: "IN ABNAHME",
      RELEASED: "FREIGEGEBEN",
      DISPUTED: "STREITFALL",
      SETTLED: "AUSGEZAHLT",
    },
  },
  en: {
    brand: {
      name: "TreuhandAPI",
      badge: "B2B ESCROW // SEPA PAIN.001",
      portfolioBack: "Portfolio · devdivo.my.id",
    },
    hero: {
      lead: "Deterministic B2B milestone escrow state machine, double-entry journal invariant (Debit = Credit), VAT fee split & ISO 20022 SEPA XML.",
      dealsTitle: "01 · Active Escrow Contracts",
      stateTitle: "02 · State Machine & Payout Split",
      ledgerTitle: "03 · Double-Entry Ledger (Audit Journal)",
      splitTitle: "Integer-Cent Payout Breakdown",
      sepaExportBtn: "SEPA pain.001 XML",
      balanceBadge: "DEBIT = CREDIT · BALANCED",
    },
    actions: {
      fund: "Fund via SEPA (FUNDED)",
      review: "Start Review (IN_REVIEW)",
      release: "Release Funds (RELEASED)",
      settle: "Settle Payout (SETTLED)",
      dispute: "Raise Dispute (DISPUTED)",
      testIllegalBtn: "Test: Illegal Jump",
    },
    labels: {
      gross: "Gross Milestone",
      feeNet: "Platform Take-Rate",
      feeVat: "19% VAT on Fee",
      sellerPayout: "Net Seller Payout",
      illegalGuardPrefix: "STATE GUARD BLOCKED",
    },
    statusNames: {
      CREATED: "CREATED",
      FUNDED: "FUNDED",
      IN_REVIEW: "IN REVIEW",
      RELEASED: "RELEASED",
      DISPUTED: "DISPUTED",
      SETTLED: "SETTLED",
    },
  },
};
