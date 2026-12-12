"use client";

import { formatEur } from "@/domain/escrowEngine";
import type { EscrowDeal, Locale, PayoutSplit } from "@/domain/types";

interface SankeyPayoutFlowProps {
  readonly locale: Locale;
  readonly deal: EscrowDeal;
  readonly split: PayoutSplit;
}

/**
 * Fluid SVG Bezier Sankey Capital Stream showing live integer-cent splits
 * with organic gradient luminosity and staggered animated liquidity beads.
 */
export function SankeyPayoutFlow({ locale, deal, split }: SankeyPayoutFlowProps) {
  const gross = Math.max(1, split.grossCents);
  const sellerShare = split.sellerNetPayoutCents / gross;
  const feeShare = split.platformFeeNetCents / gross;
  const vatShare = split.platformFeeVatCents / gross;

  const isReleased = deal.status === "RELEASED" || deal.status === "SETTLED";

  return (
    <div className="tr-vault-well p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="inline-flex items-center gap-2 font-mono-tech font-semibold uppercase tracking-widest text-[var(--tr-gold)]">
          <span className="h-2 w-2 rounded-full bg-[var(--tr-jade)] animate-pulse" />
          {locale === "de" ? "Echtzeit-Treuhandfluss · SEPA Split" : "Live Capital Split-Stream"}
        </span>
        <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 font-mono-tech text-[10px] text-slate-300">
          {deal.referenceCode} · {(deal.feeBps / 100).toFixed(1)}% Fee + 19% USt
        </span>
      </div>

      <svg
        viewBox="0 0 680 164"
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label={locale === "de" ? "Escrow Sankey Auszahlungsfluss" : "Escrow Sankey Payout Flow"}
      >
        <defs>
          <linearGradient id="tr-flow-seller" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#e5c478" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#34d399" stopOpacity="0.92" />
          </linearGradient>
          <linearGradient id="tr-flow-fee" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#e5c478" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#e5c478" stopOpacity="0.92" />
          </linearGradient>
          <linearGradient id="tr-flow-vat" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#94a3b8" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#94a3b8" stopOpacity="0.7" />
          </linearGradient>
          <filter id="tr-soft-glow" x="-10%" y="-20%" width="120%" height="140%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Source Custody Node */}
        <rect
          x="2"
          y="22"
          width="156"
          height="120"
          rx="12"
          fill="#0b1324"
          stroke="rgba(229,196,120,0.45)"
          strokeWidth="1.2"
        />
        <text x="16" y="45" className="font-mono-tech fill-slate-400 text-[9px] font-medium uppercase tracking-wider">
          Escrow Custody (100%)
        </text>
        <text x="16" y="72" className="font-mono-tech fill-[var(--tr-gold)] text-[16px] font-bold">
          {formatEur(split.grossCents, locale)}
        </text>
        <text x="16" y="96" className="fill-slate-200 text-[10px]">
          {deal.buyerName.slice(0, 21)}
        </text>
        <rect x="16" y="108" width="96" height="20" rx="10" fill="rgba(52,211,153,0.14)" />
        <text x="26" y="121" className="font-mono-tech fill-[#34d399] text-[9px] font-semibold">
          {deal.status}
        </text>

        {/* Soft Fluid Ribbons */}
        <path
          id="sankey-seller-path"
          d="M 158 56 C 285 56, 355 34, 486 34"
          fill="none"
          stroke="url(#tr-flow-seller)"
          strokeWidth={Math.max(12, sellerShare * 26)}
          strokeLinecap="round"
          strokeOpacity={isReleased ? "0.9" : "0.6"}
          filter="url(#tr-soft-glow)"
        />
        <path
          id="sankey-fee-path"
          d="M 158 92 C 295 92, 355 86, 486 86"
          fill="none"
          stroke="url(#tr-flow-fee)"
          strokeWidth={Math.max(5, feeShare * 180)}
          strokeLinecap="round"
          strokeOpacity="0.82"
        />
        <path
          id="sankey-vat-path"
          d="M 158 118 C 305 118, 360 132, 486 132"
          fill="none"
          stroke="url(#tr-flow-vat)"
          strokeWidth={Math.max(3, vatShare * 210)}
          strokeLinecap="round"
          strokeOpacity="0.65"
        />

        {/* Animated Staggered Liquidity Flow Particles */}
        <circle r="3.6" fill="#6ee7b7">
          <animateMotion dur="2s" repeatCount="indefinite">
            <mpath href="#sankey-seller-path" />
          </animateMotion>
        </circle>
        <circle r="2.4" fill="#34d399" opacity="0.7">
          <animateMotion dur="2s" begin="1s" repeatCount="indefinite">
            <mpath href="#sankey-seller-path" />
          </animateMotion>
        </circle>
        <circle r="2.6" fill="#fde68a">
          <animateMotion dur="2.6s" repeatCount="indefinite">
            <mpath href="#sankey-fee-path" />
          </animateMotion>
        </circle>

        {/* Destination Nodes */}
        <rect x="488" y="14" width="190" height="44" rx="11" fill="#0b1324" stroke="rgba(52,211,153,0.45)" strokeWidth="1.2" />
        <text x="502" y="30" className="font-mono-tech fill-[#34d399] text-[9px] font-semibold uppercase">
          Seller Net Payout ({(sellerShare * 100).toFixed(1)}%)
        </text>
        <text x="502" y="48" className="font-mono-tech fill-white text-[13px] font-bold">
          {formatEur(split.sellerNetPayoutCents, locale)}
        </text>

        <rect x="488" y="66" width="190" height="40" rx="11" fill="#0b1324" stroke="rgba(229,196,120,0.4)" strokeWidth="1" />
        <text x="502" y="81" className="font-mono-tech fill-[var(--tr-gold)] text-[9px] font-semibold uppercase">
          8400 · Fee ({(feeShare * 100).toFixed(2)}%)
        </text>
        <text x="502" y="97" className="font-mono-tech fill-white text-[12px] font-bold">
          {formatEur(split.platformFeeNetCents, locale)}
        </text>

        <rect x="488" y="114" width="190" height="38" rx="11" fill="#0b1324" stroke="rgba(148,163,184,0.3)" strokeWidth="1" />
        <text x="502" y="128" className="font-mono-tech fill-slate-400 text-[9px] font-semibold uppercase">
          1776 · USt 19% Reserve
        </text>
        <text x="502" y="144" className="font-mono-tech fill-slate-200 text-[11px] font-bold">
          {formatEur(split.platformFeeVatCents, locale)}
        </text>
      </svg>
    </div>
  );
}
