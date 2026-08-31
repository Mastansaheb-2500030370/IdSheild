import React from 'react';
import { apiUrl } from '../lib/api';
import { ShieldCheck, Files, Download, SlidersHorizontal, Lock, CheckCircle2 } from 'lucide-react';

export default function Header({
  stats,
  onReset,
  policy,
  onPolicyChange,
  onOpenBatch
}) {
  return (
    <header className="border-b border-[#e7dccc] bg-[#fffdfb]/90 backdrop-blur-xl sticky top-0 z-40 shadow-[0_8px_24px_rgba(31,41,55,0.04)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 cursor-pointer group" onClick={onReset}>
          <div className="relative">
            <div className="absolute -inset-1 bg-gradient-to-r from-indigo-300 via-violet-300 to-amber-200 rounded-2xl blur-sm opacity-70 group-hover:opacity-100 transition duration-300" />
            <div className="relative w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center shadow-md border border-white/40">
              <ShieldCheck className="w-6 h-6 text-white group-hover:scale-110 transition-transform duration-300" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-[1.55rem] font-black tracking-[-0.05em] text-slate-800 flex items-center gap-1.5">
                Id<span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 via-violet-600 to-amber-500">Shield</span>
              </h1>
              <span className="text-[10px] font-mono font-bold tracking-[0.18em] px-2.5 py-1 rounded-full bg-[#f3edff] text-[#4f46e5] border border-indigo-200 shadow-sm">
                HUMAN-LED
              </span>
            </div>
            <p className="text-[11px] text-slate-600 flex items-center gap-1.5 font-medium">
              <Lock className="w-2.5 h-2.5 text-violet-600" /> Trusted screening for real people and real documents
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden lg:flex items-center gap-2 bg-[#f7f2ed] border border-[#eadfd3] rounded-2xl px-3 py-1.5 shadow-sm">
            <SlidersHorizontal className="w-3.5 h-3.5 text-violet-600" />
            <span className="text-slate-600 text-[11px] font-semibold">Policy:</span>
            <select
              value={policy}
              onChange={(e) => onPolicyChange(e.target.value)}
              className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none cursor-pointer pr-1"
            >
              <option value="standard_kyc">Standard KYC</option>
              <option value="fintech_strict">Strict AML</option>
              <option value="fast_onboarding">Fast Check-In</option>
            </select>
          </div>

          <button
            onClick={onOpenBatch}
            className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 bg-[#f3efe8] hover:bg-[#efe6dc] text-slate-700 rounded-2xl text-xs font-bold border border-[#e8dcc9] transition-all shadow-sm"
          >
            <Files className="w-3.5 h-3.5 text-violet-600" />
            Batch Review
          </button>

          <a
            href={apiUrl('/api/history/csv')}
            download
            className="hidden md:flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-[#fdf9f5] text-slate-700 rounded-2xl text-xs font-semibold border border-[#eadfd3] transition-all shadow-sm"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            Export
          </a>

          <div className="flex items-center gap-2 bg-[#edf8f1] border border-[#cfe7d7] rounded-full px-3.5 py-1.5 text-xs text-[#1f7a4d] font-bold shadow-sm">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600" />
            </span>
            Secure & Live
          </div>
        </div>
      </div>
    </header>
  );
}
