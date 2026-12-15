import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  CostBreakdown,
  MarginMethod,
  PriceRounding,
  TripDraft,
} from '../types';
import { formatIDR, formatPercent } from '../utils/formatters';

interface MarginCalculatorViewProps {
  activeTrip: TripDraft;
  activeCosting: CostBreakdown;
  onApplyToActiveTrip: (patch: Partial<TripDraft>) => void;
}

const SIM_MARGINS = [10, 15, 20, 25, 30];

export const MarginCalculatorView: React.FC<MarginCalculatorViewProps> = ({
  activeTrip,
  activeCosting,
  onApplyToActiveTrip,
}) => {
  const [hppInput, setHppInput] = useState<number>(activeCosting.totalHpp || 5000000);
  const [paxInput, setPaxInput] = useState<number>(activeTrip.participants || 2);
  const [customPct, setCustomPct] = useState<number>(activeTrip.marginPercent || 20);
  const [rounding, setRounding] = useState<PriceRounding>(activeTrip.roundingStep);

  const computeRow = (pct: number, method: MarginMethod) => {
    const raw =
      method === 'markup'
        ? hppInput * (1 + pct / 100)
        : hppInput / (1 - Math.min(99, pct) / 100);
    const rounded =
      rounding > 0 ? Math.round(raw / rounding) * rounding : Math.round(raw);
    const profit = rounded - hppInput;
    const perPax = rounded / Math.max(1, paxInput);
    const actualMarkup = hppInput > 0 ? (profit / hppInput) * 100 : 0;
    const actualGross = rounded > 0 ? (profit / rounded) * 100 : 0;
    return { rounded, profit, perPax, actualMarkup, actualGross };
  };

  const allPcts = [...SIM_MARGINS, customPct];

  return (
    <div className="space-y-6">
      {/* Simulator Inputs */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-base font-bold text-[#0B1F3A]">
              Simulasi &amp; Perbandingan Metode Margin
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Bandingkan hasil Metode Markup dari HPP vs Metode Gross Margin dari Harga Jual sebelum menentukan harga final
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setHppInput(activeCosting.totalHpp);
              setPaxInput(activeTrip.participants);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Ambil dari Draft Perjalanan Aktif ({formatIDR(activeCosting.totalHpp)})
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Total HPP / Modal (Rp)
            </label>
            <input
              type="number"
              min={0}
              step={100000}
              value={hppInput}
              onChange={(e) => setHppInput(Math.max(0, Number(e.target.value) || 0))}
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm font-semibold tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Jumlah Peserta (Orang)
            </label>
            <input
              type="number"
              min={1}
              value={paxInput}
              onChange={(e) =>
                setPaxInput(Math.max(1, Math.round(Number(e.target.value) || 1)))
              }
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm font-semibold tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Custom Persentase (%)
            </label>
            <input
              type="number"
              min={0}
              max={90}
              step={0.5}
              value={customPct}
              onChange={(e) => setCustomPct(Math.max(0, Number(e.target.value) || 0))}
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm font-semibold tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Pembulatan Harga Jual
            </label>
            <select
              value={rounding}
              onChange={(e) => setRounding(Number(e.target.value) as PriceRounding)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value={0}>Tanpa Pembulatan</option>
              <option value={10000}>Ke Rp10.000</option>
              <option value={50000}>Ke Rp50.000</option>
              <option value={100000}>Ke Rp100.000</option>
            </select>
          </div>
        </div>
      </section>

      {/* Formula Explainer */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-bold text-[#0E4B75]">
            Metode 1: Markup dari HPP
          </h3>
          <p className="mt-1 font-mono text-xs text-slate-700">
            Harga Jual = HPP × (1 + Persentase Markup)
          </p>
          <p className="mt-2 text-xs text-slate-600">
            Cocok bila Anda ingin menetapkan target kenaikan modal secara langsung. Contoh: HPP Rp10.000.000 dengan Markup 25% menghasilkan Harga Jual Rp12.500.000 (laba Rp2.500.000 = 20% dari harga jual).
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-bold text-[#0D9488]">
            Metode 2: Gross Margin dari Harga Jual
          </h3>
          <p className="mt-1 font-mono text-xs text-slate-700">
            Harga Jual = HPP / (1 − Persentase Margin)
          </p>
          <p className="mt-2 text-xs text-slate-600">
            Cocok bila Anda ingin memastikan porsi keuntungan bersih dari omzet penjualan tetap terjaga (misal 25% dari uang masuk tamu adalah keuntungan). Contoh: HPP Rp10.000.000 dengan Gross Margin 25% menghasilkan Harga Jual Rp13.333.333.
          </p>
        </div>
      </section>

      {/* Comparison Matrix */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-6 py-4">
          <h3 className="text-base font-bold text-[#0B1F3A]">
            Matriks Perbandingan Harga Jual &amp; Keuntungan
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-5 py-3">Target %</th>
                <th className="px-4 py-3 text-right">Markup: Harga Jual</th>
                <th className="px-4 py-3 text-right">Markup: Laba</th>
                <th className="px-4 py-3 text-right">Gross Margin: Harga Jual</th>
                <th className="px-4 py-3 text-right">Gross Margin: Laba</th>
                <th className="px-5 py-3 text-right">Terapkan ke Draft</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {allPcts.map((pct, index) => {
                const m1 = computeRow(pct, 'markup');
                const m2 = computeRow(pct, 'gross_margin');
                const isCustom = index === allPcts.length - 1;
                return (
                  <tr key={`${pct}-${index}`} className={isCustom ? 'bg-[#F0FDFA]/50' : ''}>
                    <td className="px-5 py-3 font-mono font-bold text-[#0B1F3A] tabular-nums">
                      {formatPercent(pct)} {isCustom ? '(Custom)' : ''}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      <div className="font-semibold text-slate-900">{formatIDR(m1.rounded)}</div>
                      <div className="text-[11px] text-slate-500">
                        {formatIDR(m1.perPax)}/org
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-[#0E4B75] tabular-nums">
                      <div>{formatIDR(m1.profit)}</div>
                      <div className="text-[11px] font-normal text-slate-500">
                        GM {formatPercent(m1.actualGross)}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      <div className="font-semibold text-slate-900">{formatIDR(m2.rounded)}</div>
                      <div className="text-[11px] text-slate-500">
                        {formatIDR(m2.perPax)}/org
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-[#0D9488] tabular-nums">
                      <div>{formatIDR(m2.profit)}</div>
                      <div className="text-[11px] font-normal text-slate-500">
                        MK {formatPercent(m2.actualMarkup)}
                      </div>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            onApplyToActiveTrip({
                              marginMethod: 'markup',
                              marginPercent: pct,
                              roundingStep: rounding,
                              manualSellingPrice: null,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                        >
                          Pakai Markup
                          <ArrowRight className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onApplyToActiveTrip({
                              marginMethod: 'gross_margin',
                              marginPercent: pct,
                              roundingStep: rounding,
                              manualSellingPrice: null,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded bg-[#0D9488] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0F766E] whitespace-nowrap"
                        >
                          Pakai Margin
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
