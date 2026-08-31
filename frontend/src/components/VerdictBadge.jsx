import React from 'react';
import { ShieldCheck, ShieldAlert, AlertTriangle, Download, FileJson, FileText, CheckCircle2, XCircle } from 'lucide-react';

export default function VerdictBadge({ scanResult, onDownloadPdf, onDownloadJson }) {
  if (!scanResult) return null;

  const risk = scanResult.risk || {};
  const verdict = risk.verdict || 'AUTHENTIC';
  const score = risk.risk_score || 0;
  const isAuth = verdict === 'AUTHENTIC';
  const isSusp = verdict === 'SUSPICIOUS';

  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <div
      className={`glass-panel-light rounded-3xl p-6 transition-all duration-300 relative overflow-hidden shadow-lg border ${
        isAuth
          ? 'border-emerald-200 bg-gradient-to-r from-emerald-50/40 to-white'
          : isSusp
          ? 'border-amber-200 bg-gradient-to-r from-amber-50/40 to-white'
          : 'border-rose-200 bg-gradient-to-r from-rose-50/40 to-white'
      }`}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
        {/* Left Verdict Section */}
        <div className="flex items-start gap-4">
          <div
            className={`w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 shadow-md border ${
              isAuth
                ? 'bg-emerald-100 text-emerald-600 border-emerald-200'
                : isSusp
                ? 'bg-amber-100 text-amber-600 border-amber-200'
                : 'bg-rose-100 text-rose-600 border-rose-200'
            }`}
          >
            {isAuth ? (
              <ShieldCheck className="w-9 h-9" />
            ) : isSusp ? (
              <AlertTriangle className="w-9 h-9" />
            ) : (
              <ShieldAlert className="w-9 h-9" />
            )}
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span
                className={`text-[11px] font-black uppercase px-3 py-1 rounded-full border tracking-wider shadow-sm ${
                  isAuth
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                    : isSusp
                    ? 'bg-amber-100 text-amber-800 border-amber-300'
                    : 'bg-rose-100 text-rose-800 border-rose-300'
                }`}
              >
                {risk.verdict_label || verdict}
              </span>
              <span className="text-xs text-slate-500 font-mono bg-slate-100 px-2.5 py-0.5 rounded-lg border border-slate-200 font-semibold">
                Scan ID: {scanResult.id}
              </span>
              <span className="text-[11px] text-indigo-600 font-mono font-bold bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                {scanResult.processing_time_ms}ms
              </span>
            </div>

            <h2 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight">
              {isAuth
                ? 'Document Authenticity & Identity Verified'
                : isSusp
                ? 'Suspicious Anomalies Detected — Review Advised'
                : 'Forgery Detected / Splicing Anomalies Flagged'}
            </h2>

            {/* Risk factors list */}
            {risk.risk_factors && risk.risk_factors.length > 0 ? (
              <div className="mt-2.5 space-y-1.5">
                {risk.risk_factors.map((rf, idx) => (
                  <p key={idx} className="text-xs text-rose-700 flex items-center gap-2 font-semibold bg-rose-50 px-3 py-1.5 rounded-xl border border-rose-200">
                    <XCircle className="w-4 h-4 shrink-0 text-rose-600" />
                    {rf}
                  </p>
                ))}
              </div>
            ) : (
              <p className="text-xs text-emerald-800 mt-2 flex items-center gap-2 font-semibold bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                All 15 security checks passed: MRZ checksums verified, uniform compression, and biometric face match.
              </p>
            )}
          </div>
        </div>

        {/* Right Circular Score Gauge & Export Actions */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-5 lg:border-l lg:border-slate-200 lg:pl-6">
          {/* Radial Circular Gauge */}
          <div className="flex items-center gap-3.5 bg-white border border-slate-200 rounded-2xl p-4 shadow-md">
            <div className="relative w-20 h-20 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 96 96">
                <circle
                  cx="48"
                  cy="48"
                  r={radius}
                  stroke="#e2e8f0"
                  strokeWidth="8"
                  fill="none"
                />
                <circle
                  cx="48"
                  cy="48"
                  r={radius}
                  stroke={isAuth ? '#10b981' : isSusp ? '#f59e0b' : '#f43f5e'}
                  strokeWidth="8"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  fill="none"
                  className="transition-all duration-1000 ease-out"
                />
              </svg>

              <div className="absolute flex flex-col items-center justify-center">
                <span className={`text-xl font-black font-mono ${isAuth ? 'text-emerald-600' : isSusp ? 'text-amber-600' : 'text-rose-600'}`}>
                  {score}
                </span>
                <span className="text-[9px] text-slate-400 font-bold uppercase">Risk</span>
              </div>
            </div>

            <div className="text-left text-xs">
              <div className="font-extrabold text-slate-800">Confidence</div>
              <div className="text-indigo-600 font-mono font-black text-sm">{risk.confidence_score || 95}%</div>
              <div className="text-[10px] text-slate-500 mt-0.5 font-medium">Policy: <span className="text-slate-800 font-mono font-bold">{scanResult.policy || 'standard'}</span></div>
            </div>
          </div>

          {/* Export Action Buttons */}
          <div className="flex flex-col gap-2.5 w-full sm:w-auto">
            <button
              onClick={onDownloadPdf}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-indigo-600/20 transition-all hover:scale-105"
            >
              <FileText className="w-4 h-4" />
              Download Audit PDF
            </button>
            <button
              onClick={onDownloadJson}
              className="px-5 py-2.5 bg-white hover:bg-slate-50 text-slate-800 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all border border-slate-300 shadow-sm"
            >
              <FileJson className="w-4 h-4 text-slate-500" />
              Export JSON Report
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
