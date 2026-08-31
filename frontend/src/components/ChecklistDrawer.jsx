import React from 'react';
import { CheckCircle2, XCircle, AlertTriangle, ShieldCheck, ShieldAlert, CheckSquare } from 'lucide-react';

export default function ChecklistDrawer({ checklist }) {
  if (!checklist || checklist.length === 0) return null;

  const categories = {};
  checklist.forEach((item) => {
    const cat = item.category || 'General';
    if (!categories[cat]) categories[cat] = [];
    categories[cat].push(item);
  });

  const passCount = checklist.filter((i) => i.status === 'PASS').length;
  const failCount = checklist.filter((i) => i.status === 'FAIL').length;
  const warnCount = checklist.filter((i) => i.status === 'WARN').length;

  return (
    <div className="glass-panel-light rounded-3xl p-6 relative overflow-hidden shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/90 pb-4 mb-5">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <CheckSquare className="w-5 h-5 text-indigo-600" />
            15-Point Automated Forensic Security Checklist
          </h3>
          <p className="text-xs text-slate-500 font-medium">
            Automated compliance rule validation matrix across digital image forensics, metadata, OCR, and biometrics
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono font-bold">
          <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-sm">
            {passCount} Verified
          </span>
          {warnCount > 0 && (
            <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 shadow-sm">
              {warnCount} Warn
            </span>
          )}
          {failCount > 0 && (
            <span className="px-3 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 shadow-sm">
              {failCount} Anomalies
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Object.entries(categories).map(([catName, items]) => (
          <div key={catName} className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between shadow-sm">
            <div>
              <h4 className="text-xs font-black uppercase text-indigo-700 tracking-wider mb-3 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-indigo-600" />
                {catName}
              </h4>

              <div className="space-y-2.5">
                {items.map((item) => {
                  const isPass = item.status === 'PASS';
                  const isFail = item.status === 'FAIL';

                  return (
                    <div
                      key={item.id}
                      className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 transition-all ${
                        isPass
                          ? 'bg-slate-50/80 border-slate-200 text-slate-800'
                          : isFail
                          ? 'bg-rose-50 border-rose-200 text-rose-900'
                          : 'bg-amber-50 border-amber-200 text-amber-900'
                      }`}
                    >
                      <div className="mt-0.5 shrink-0">
                        {isPass ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        ) : isFail ? (
                          <XCircle className="w-4 h-4 text-rose-600" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-amber-600" />
                        )}
                      </div>

                      <div className="flex-1">
                        <div className="font-bold text-slate-900 text-xs">{item.name}</div>
                        <div className="text-[11px] text-slate-600 mt-0.5 leading-relaxed font-medium">{item.detail}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
