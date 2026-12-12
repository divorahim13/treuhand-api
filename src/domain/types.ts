export type Locale = "de" | "en";

export type EscrowStatus = "CREATED" | "FUNDED" | "IN_REVIEW" | "RELEASED" | "DISPUTED" | "SETTLED";

export type Cents = number & { readonly __brand: "Cents" };

export interface EscrowDeal {
  readonly id: string;
  readonly referenceCode: string;
  readonly buyerName: string;
  readonly sellerName: string;
  readonly sellerIban: string;
  readonly titleDe: string;
  readonly titleEn: string;
  readonly milestoneAmountCents: Cents;
  readonly feeBps: number; // e.g. 250 = 2.5%
  readonly status: EscrowStatus;
}

export interface LedgerPosting {
  readonly id: string;
  readonly timestamp: string;
  readonly dealId: string;
  readonly accountDebit: string;
  readonly accountCredit: string;
  readonly amountCents: Cents;
  readonly memo: string;
}

export interface PayoutSplit {
  readonly grossCents: Cents;
  readonly platformFeeNetCents: Cents;
  readonly platformFeeVatCents: Cents;
  readonly totalFeeDeductionCents: Cents;
  readonly sellerNetPayoutCents: Cents;
}
