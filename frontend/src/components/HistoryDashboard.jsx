import React from 'react';
import { apiUrl } from '../lib/api';
import { History, Eye, ShieldCheck, ShieldAlert, AlertTriangle, ArrowRight, Download } from 'lucide-react';

export default function HistoryDashboard({ history, onSelectScan, currentScanId }) {
  if (!history || history.length === 0) {
    return (
      <div className="glass-panel-light rounded-3xl p-6 text-center shadow-md">
        <h3 className="text-sm font-bold text-slate-700 flex items-center justify-center gap-2 mb-1">
          <History className="w-4 h-4 text-slate-400" />
          Screening Audit Log
        </h3>
        <p className="text-xs text-slate-500">No identity screening records recorded yet in this session.</p>
      </div>
    );
  }

  return (
    <div className="glass-panel-light rounded-3xl p-6 relative overflow-hidden shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/90 pb-4 mb-5">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <History className="w-5 h-5 text-indigo-600" />
            Screening Audit Log ({history.length})
          </h3>
          <p className="text-xs text-slate-500 font-medium">Review past verification events and forensic verdicts</p>
        </div>

        <a
          href={apiUrl('/api/history/csv')}
          download
          className="px-3.5 py-1.5 bg-white hover:bg-slate-50 text-slate-800 rounded-xl text-xs font-bold border border-slate-200 flex items-center gap-1.5 transition-all shadow-sm"
        >
          <Download className="w-3.5 h-3.5 text-indigo-600" />
          Download Full Audit CSV
        </a>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] tracking-wider bg-slate-50">
              <th className="py-3 px-4">Scan ID</th>
              <th className="py-3 px-4">Timestamp</th>
              <th className="py-3 px-4">Holder / Document</th>
              <th className="py-3 px-4">Doc #</th>
              <th className="py-3 px-4">Fraud Risk</th>
              <th className="py-3 px-4">Verdict</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {history.map((scan) => {
              const isSelected = currentScanId === scan.id;
              const isAuth = scan.verdict === 'AUTHENTIC';
              const isSusp = scan.verdict === 'SUSPICIOUS';

              return (
                <tr
                  key={scan.id}
                  onClick={() => onSelectScan(scan.id)}
                  className={`hover:bg-slate-50 cursor-pointer transition-colors ${
                    isSelected ? 'bg-indigo-50/70 border-l-4 border-indigo-600 font-semibold' : ''
                  }`}
                >
                  <td className="py-3.5 px-4 font-mono font-bold text-indigo-600">{scan.id}</td>
                  <td className="py-3.5 px-4 text-slate-500 font-medium">{scan.timestamp}</td>
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-slate-900 text-xs">{scan.full_name || 'Unknown'}</div>
                    <div className="text-[10px] text-slate-500">{scan.document_type}</div>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-700 font-semibold">{scan.document_number}</td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`font-mono font-black text-sm ${
                        isAuth ? 'text-emerald-600' : isSusp ? 'text-amber-600' : 'text-rose-600'
                      }`}
                    >
                      {scan.risk_score}/100
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase border shadow-sm ${
                        isAuth
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : isSusp
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}
                    >
                      {scan.verdict}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectScan(scan.id);
                      }}
                      className="px-3 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 transition-all inline-flex items-center gap-1 text-[11px] font-bold"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Inspect
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
