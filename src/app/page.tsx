"use client";

import { useMemo, useState } from "react";
import { SankeyPayoutFlow } from "@/components/SankeyPayoutFlow";
import {
  INITIAL_ESCROW_DEALS,
  applyEscrowTransition,
  buildSepaPain001Xml,
  canTransitionEscrow,
  computeEscrowSplit,
  formatEur,
  toCents,
  verifyDoubleEntryBalance,
} from "@/domain/escrowEngine";
import type { EscrowDeal, EscrowStatus, LedgerPosting, Locale } from "@/domain/types";
import { TREUHAND_DICTIONARIES } from "@/i18n/dictionaries";
import { ArrowUpRight, CheckCircle2, Download, ShieldAlert } from "lucide-react";

const STATE_FLOW: readonly EscrowStatus[] = [
  "CREATED",
  "FUNDED",
  "IN_REVIEW",
  "RELEASED",
  "SETTLED",
];

function nowTime(): string {
  return new Date().toLocaleTimeString("de-DE", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export default function TreuhandPage() {
  const [locale, setLocale] = useState<Locale>("de");
  const [deals, setDeals] = useState<EscrowDeal[]>([...INITIAL_ESCROW_DEALS]);
  const [selectedDealId, setSelectedDealId] = useState<string>(INITIAL_ESCROW_DEALS[0]!.id);
  const [guardError, setGuardError] = useState<string | null>(null);
  const [journal, setJournal] = useState<LedgerPosting[]>([
    {
      id: "jrn-init-1",
      timestamp: "02:35:00",
      dealId: "esc-cnc",
      accountDebit: "1200 · SEPA Bank-Treuhand",
      accountCredit: "3810 · Treuhand-Verbindlichkeit",
      amountCents: toCents(1850000),
      memo: "SEPA Einzahlung TRH-2026-8841",
    },
  ]);

  const dict = TREUHAND_DICTIONARIES[locale];
  const activeDeal = deals.find((d) => d.id === selectedDealId) ?? deals[0]!;
  const split = useMemo(
    () => computeEscrowSplit(activeDeal.milestoneAmountCents, activeDeal.feeBps),
    [activeDeal],
  );
  const dealJournal = journal.filter((j) => j.dealId === activeDeal.id);
  const balance = useMemo(() => verifyDoubleEntryBalance(dealJournal), [dealJournal]);

  const runTransition = (target: EscrowStatus) => {
    const res = applyEscrowTransition(activeDeal, target, nowTime());
    if (!res.ok) {
      setGuardError(
        `${dict.labels.illegalGuardPrefix}: ${activeDeal.status} → ${target} (${res.errorCode})`,
      );
      return;
    }
    setGuardError(null);
    setDeals((prev) => prev.map((d) => (d.id === activeDeal.id ? res.updatedDeal : d)));
    if (res.newPostings.length > 0) {
      setJournal((prev) => [...res.newPostings, ...prev]);
    }
  };

  const downloadSepaXml = () => {
    const xml = buildSepaPain001Xml(activeDeal, split.sellerNetPayoutCents);
    const blob = new Blob([xml], { type: "application/xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sepa-${activeDeal.referenceCode}.xml`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const currentIdx = STATE_FLOW.indexOf(activeDeal.status);

  return (
    <div className="min-h-screen flex flex-col max-w-[1620px] mx-auto px-3 sm:px-6 py-4 gap-5">
      {/* Fluid Glass Floating Navigation Bar (Stripe / Jeton style) */}
      <header className="sticky top-3 z-30 rounded-full border border-white/10 bg-[#0b111e]/85 backdrop-blur-xl px-4 sm:px-6 h-14 flex items-center justify-between gap-3 shadow-lg">
        <div className="flex items-center gap-3 whitespace-nowrap">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#e5c478] to-[#b48a34] font-mono-tech text-xs font-bold text-[#050811] shadow-sm">
            T.
          </div>
          <span className="font-display text-sm font-bold tracking-tight text-white">
            {dict.brand.name}
          </span>
          <span className="hidden md:inline-block rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 font-mono-tech text-[10px] text-slate-300">
            {dict.brand.badge}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <a
            href="https://www.devdivo.my.id"
            target="_blank"
            rel="noreferrer"
            className="hidden sm:inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-[var(--tr-gold)]/50 hover:text-white transition-colors"
          >
            <span>{dict.brand.portfolioBack}</span>
            <ArrowUpRight className="h-3 w-3" />
          </a>

          <div className="flex rounded-full border border-white/10 bg-black/40 p-0.5 font-mono-tech text-[11px]">
            {(["de", "en"] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                data-testid={`tr-lang-${lang}`}
                onClick={() => setLocale(lang)}
                className={`rounded-full px-2.5 py-0.5 font-semibold uppercase cursor-pointer transition-colors ${
                  locale === lang
                    ? "bg-[var(--tr-gold)] text-[#050811]"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {lang}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Hero Stage + Fluid Sankey & Connected Progress Tracker */}
      <section className="tr-monolith p-5 sm:p-7 space-y-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between border-b border-white/10 pb-5">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--tr-gold)]/30 bg-[var(--tr-gold-soft)] px-3 py-1 font-mono-tech text-[10px] font-semibold tracking-wider text-[var(--tr-gold)]">
              <span>SEPA PAIN.001 · DOUBLE-ENTRY CUSTODY</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {locale === "de" ? (
                <>
                  Treuhand-Zahlungen, die sich{" "}
                  <span className="font-serif-editorial italic font-normal text-3xl sm:text-4xl text-[var(--tr-gold)]">
                    mathematisch beweisen
                  </span>
                  .
                </>
              ) : (
                <>
                  Escrow Infrastructure that{" "}
                  <span className="font-serif-editorial italic font-normal text-3xl sm:text-4xl text-[var(--tr-gold)]">
                    proves
                  </span>{" "}
                  every cent.
                </>
              )}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 max-w-3xl leading-relaxed">
              {dict.hero.lead}
            </p>
          </div>

          <span className="self-start lg:self-auto inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-400/10 px-3.5 py-1.5 font-mono-tech text-[11px] font-semibold text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>{dict.hero.balanceBadge}</span>
          </span>
        </div>

        {/* Fluid Two-Wing Capital Stream + Connected Stepper Rail */}
        <div className="grid grid-cols-1 xl:grid-cols-[1.15fr_0.85fr] gap-5 items-center">
          <SankeyPayoutFlow locale={locale} deal={activeDeal} split={split} />

          <div className="space-y-4">
            {/* Connected Fluid Milestone Nodes */}
            <div className="space-y-2">
              <div className="font-mono-tech text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                ESCROW STATE MACHINE
              </div>
              <div className="relative grid grid-cols-2 sm:grid-cols-5 gap-2">
                {STATE_FLOW.map((step, idx) => {
                  const isCurrent = activeDeal.status === step;
                  const isPast = currentIdx > idx;
                  return (
                    <div
                      key={step}
                      className={`rounded-2xl border px-3 py-2.5 transition-all ${
                        isCurrent
                          ? "border-[var(--tr-gold)]/70 bg-gradient-to-b from-[var(--tr-gold-soft)] to-transparent text-[var(--tr-gold)] shadow-[0_0_24px_-8px_rgba(229,196,120,0.45)]"
                          : isPast
                            ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300"
                            : "border-white/10 bg-white/[0.025] text-slate-500"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono-tech text-[9px] opacity-75">0{idx + 1}</span>
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isCurrent
                              ? "bg-[var(--tr-gold)] animate-pulse"
                              : isPast
                                ? "bg-emerald-400"
                                : "bg-slate-600"
                          }`}
                        />
                      </div>
                      <div className="mt-1 truncate font-mono-tech text-[10px] font-semibold">
                        {dict.statusNames[step]}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="tr-vault-well p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="font-mono-tech text-[10px] uppercase tracking-wider text-slate-400">
                  ACTIVE CUSTODY CONTRACT
                </div>
                <div className="font-display text-sm font-semibold text-white">
                  {activeDeal.buyerName} → {activeDeal.sellerName}
                </div>
                <div className="font-mono-tech text-[11px] text-slate-400">
                  IBAN Creditor: {activeDeal.sellerIban}
                </div>
              </div>
              <span
                data-testid="active-deal-status"
                className="rounded-full bg-[var(--tr-gold)] px-3.5 py-1 font-mono-tech text-[10px] font-bold text-[#050811] shadow-sm"
              >
                {activeDeal.status}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Fluid Asymmetric Vault Workspace */}
      <main className="grid w-full flex-1 grid-cols-1 gap-5 lg:grid-cols-[310px_minmax(0,1fr)_360px]">
        {/* Deals Book */}
        <aside className="tr-monolith flex flex-col overflow-hidden">
          <div className="border-b border-white/10 bg-white/[0.03] px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-[var(--tr-gold)]">
            {dict.hero.dealsTitle}
          </div>
          <div className="p-3 space-y-2">
            {deals.map((d) => {
              const active = d.id === activeDeal.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  data-testid={`deal-${d.id}`}
                  onClick={() => {
                    setSelectedDealId(d.id);
                    setGuardError(null);
                  }}
                  className={`w-full rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                    active
                      ? "border-[var(--tr-gold)]/60 bg-gradient-to-br from-[var(--tr-gold-soft)] to-transparent"
                      : "border-white/5 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-mono-tech text-[10px]">
                    <span className="font-bold text-[var(--tr-gold)]">{d.referenceCode}</span>
                    <span className="rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[9px] text-slate-200">
                      {d.status}
                    </span>
                  </div>
                  <div className="mt-1.5 font-display text-xs font-semibold text-white">
                    {locale === "de" ? d.titleDe : d.titleEn}
                  </div>
                  <div className="mt-2 flex items-center justify-between font-mono-tech text-[11px] text-slate-400">
                    <span className="truncate">{d.buyerName}</span>
                    <span className="font-bold text-slate-100 shrink-0">
                      {formatEur(d.milestoneAmountCents, locale)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Center Transition Controls & Integer Split */}
        <section className="tr-monolith flex flex-col overflow-hidden">
          <div className="border-b border-white/10 bg-white/[0.03] px-5 py-3.5 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-200">
              {dict.hero.stateTitle}
            </span>
            <button
              type="button"
              data-testid="export-sepa-xml"
              onClick={downloadSepaXml}
              className="tr-pill-btn inline-flex items-center gap-1.5 border border-[var(--tr-gold)]/50 bg-[var(--tr-gold-soft)] px-3.5 py-1.5 text-xs font-semibold text-[var(--tr-gold)] hover:bg-[var(--tr-gold)] hover:text-[#050811] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{dict.hero.sepaExportBtn}</span>
            </button>
          </div>

          <div className="p-5 space-y-4">
            {guardError && (
              <div
                data-testid="state-guard-alert"
                className="flex items-center gap-2 rounded-2xl border border-rose-400/40 bg-rose-500/10 px-4 py-3 font-mono-tech text-xs font-medium text-rose-300"
              >
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>{guardError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono-tech text-xs">
              {(
                [
                  ["FUNDED", dict.actions.fund],
                  ["IN_REVIEW", dict.actions.review],
                  ["RELEASED", dict.actions.release],
                  ["SETTLED", dict.actions.settle],
                ] as const
              ).map(([target, label]) => {
                const legal = canTransitionEscrow(activeDeal.status, target);
                return (
                  <button
                    key={target}
                    type="button"
                    data-testid={`transition-${target}`}
                    onClick={() => runTransition(target)}
                    className={`tr-pill-btn border px-4 py-3 font-semibold text-xs cursor-pointer ${
                      legal
                        ? "border-emerald-400/50 bg-emerald-400/12 text-emerald-300 hover:bg-emerald-400 hover:text-[#050811] hover:shadow-[0_6px_20px_-6px_rgba(52,211,153,0.45)]"
                        : "border-white/10 bg-white/[0.025] text-slate-400 hover:border-rose-400/50 hover:text-rose-200"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="tr-vault-well p-4 sm:p-5 space-y-2.5 font-mono-tech text-xs">
              <div className="text-[10px] font-semibold uppercase tracking-widest text-[var(--tr-gold)]">
                {dict.hero.splitTitle}
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span>{dict.labels.gross}</span>
                <span className="font-bold text-white">{formatEur(split.grossCents, locale)}</span>
              </div>
              <div className="flex items-center justify-between text-slate-400">
                <span>
                  {dict.labels.feeNet} ({(activeDeal.feeBps / 100).toFixed(1)}%)
                </span>
                <span>- {formatEur(split.platformFeeNetCents, locale)}</span>
              </div>
              <div className="flex items-center justify-between text-slate-400">
                <span>{dict.labels.feeVat}</span>
                <span>- {formatEur(split.platformFeeVatCents, locale)}</span>
              </div>
              <div className="flex items-center justify-between border-t border-white/10 pt-3 text-base font-bold text-emerald-300">
                <span>{dict.labels.sellerPayout}</span>
                <span data-testid="seller-net-payout">
                  {formatEur(split.sellerNetPayoutCents, locale)}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Double-Entry Ledger Timeline */}
        <aside className="tr-monolith flex flex-col overflow-hidden">
          <div className="border-b border-white/10 bg-white/[0.03] px-4 py-3.5 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-200">
              {dict.hero.ledgerTitle}
            </span>
            <span className="whitespace-nowrap shrink-0 rounded-full border border-emerald-400/40 bg-emerald-400/10 px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold text-emerald-300">
              {balance.balanced ? "0,00 Δ" : "ERR"}
            </span>
          </div>

          <div data-testid="journal-entries" className="flex-1 p-3.5 space-y-2.5 overflow-y-auto">
            {dealJournal.map((j) => (
              <div
                key={j.id}
                className="tr-vault-well p-3.5 space-y-1.5 font-mono-tech text-[11px] hover:border-white/20"
              >
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="truncate">{j.memo}</span>
                  <span className="shrink-0">{j.timestamp}</span>
                </div>
                <div className="grid grid-cols-1 gap-0.5 text-[10px]">
                  <div className="text-emerald-300">SOLL: {j.accountDebit}</div>
                  <div className="text-[var(--tr-gold)]">HABEN: {j.accountCredit}</div>
                </div>
                <div className="text-right font-bold text-white">
                  {formatEur(j.amountCents, locale)}
                </div>
              </div>
            ))}
          </div>
        </aside>
      </main>
    </div>
  );
}
