import { describe, expect, it } from "vitest";
import {
  INITIAL_ESCROW_DEALS,
  applyEscrowTransition,
  buildSepaPain001Xml,
  computeEscrowSplit,
  verifyDoubleEntryBalance,
} from "../escrowEngine";

describe("TreuhandAPI Escrow & Ledger Engine", () => {
  it("calculates exact split payout with 2.5% fee + 19% VAT in integer cents", () => {
    // 10.000,00 EUR = 1000000 cents -> 2.5% = 25000 cents fee, 19% VAT = 4750 cents
    // total deduction = 29750 -> seller net = 970250
    const split = computeEscrowSplit(1000000 as never, 250);
    expect(split.platformFeeNetCents).toBe(25000);
    expect(split.platformFeeVatCents).toBe(4750);
    expect(split.totalFeeDeductionCents).toBe(29750);
    expect(split.sellerNetPayoutCents).toBe(970250);
    expect(split.totalFeeDeductionCents + split.sellerNetPayoutCents).toBe(split.grossCents);
  });

  it("rejects illegal state transition CREATED -> SETTLED without funding or release", () => {
    const dealCreated = INITIAL_ESCROW_DEALS[2]!;
    const invalid = applyEscrowTransition(dealCreated, "SETTLED", "02:55:00");
    expect(invalid.ok).toBe(false);
  });

  it("maintains double-entry invariant and valid SEPA pain.001 XML across full lifecycle", () => {
    const deal = INITIAL_ESCROW_DEALS[1]!; // IN_REVIEW, 6400 EUR
    const rel = applyEscrowTransition(deal, "RELEASED", "02:55:10");
    expect(rel.ok).toBe(true);
    if (!rel.ok) return;

    expect(rel.newPostings).toHaveLength(3);
    const inv = verifyDoubleEntryBalance(rel.newPostings);
    expect(inv.balanced).toBe(true);
    expect(inv.debitSumCents).toBe(640000);

    const xml = buildSepaPain001Xml(rel.updatedDeal, rel.newPostings[0]!.amountCents);
    expect(xml).toContain("pain.001.001.09");
    expect(xml).toContain("DE44500105175407324931");
  });
});
