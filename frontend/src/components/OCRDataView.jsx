import React from 'react';
import { FileText, CheckCircle2, XCircle, AlertCircle, Hash, User, Calendar, Globe, ShieldCheck } from 'lucide-react';

export default function OCRDataView({ scanResult }) {
  if (!scanResult) return null;

  const ocr = scanResult.ocr || {};
  const fields = ocr.fields || {};
  const mrz = ocr.mrz || {};
  const checksums = mrz.checksum_results || {};

  return (
    <div className="glass-panel rounded-3xl p-6 relative overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4 mb-5">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-400" />
            Extracted Identity Profile & MRZ Validator
          </h3>
          <p className="text-xs text-slate-400">
            Optical Character Recognition extraction & ICAO Doc 9303 modulo-10 parity validation
          </p>
        </div>

        {mrz.has_mrz && (
          <span
            className={`text-xs px-3 py-1 rounded-full font-bold border flex items-center gap-1.5 shadow-sm ${
              mrz.is_valid
                ? 'bg-emerald-950/90 text-emerald-400 border-emerald-500/50 shadow-emerald-950/50'
                : 'bg-rose-950/90 text-rose-400 border-rose-500/50 shadow-rose-950/50'
            }`}
          >
            {mrz.is_valid ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
            ICAO 9303 Checksums: {mrz.is_valid ? 'Pass (Verified)' : 'Failed (Corrupted Check Digits)'}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Identity Fields Grid */}
        <div className="bg-slate-950/60 border border-slate-800/90 rounded-2xl p-5 shadow-inner">
          <h4 className="text-xs font-bold uppercase text-slate-400 tracking-wider mb-4 flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-cyan-400" />
            Structured Document Credentials
          </h4>

          <div className="grid grid-cols-2 gap-3.5 text-xs">
            <div className="p-3 bg-slate-900/90 rounded-xl border border-slate-800 shadow-sm">
              <span className="text-slate-500 text-[11px] block mb-1">Full Legal Name</span>
              <span className="font-bold text-white text-sm tracking-tight">{fields.full_name || 'N/A'}</span>
            </div>

            <div className="p-3 bg-slate-900/90 rounded-xl border border-slate-800 shadow-sm">
              <span className="text-slate-500 text-[11px] block mb-1">Document Number</span>
              <span className="font-mono font-bold text-cyan-400 text-sm tracking-wider">{fields.document_number || 'N/A'}</span>
            </div>

            <div className="p-3 bg-slate-900/90 rounded-xl border border-slate-800 shadow-sm">
              <span className="text-slate-500 text-[11px] block mb-1">Document Classification</span>
              <span className="font-semibold text-slate-200">{fields.document_type || mrz.format || 'ID Document'}</span>
            </div>

            <div className="p-3 bg-slate-900/90 rounded-xl border border-slate-800 shadow-sm">
              <span className="text-slate-500 text-[11px] block mb-1">Issuing Authority / Country</span>
              <span className="font-semibold text-slate-200">{fields.issuing_country || fields.nationality || 'N/A'}</span>
            </div>

            <div className="p-3 bg-slate-900/90 rounded-xl border border-slate-800 shadow-sm">
              <span className="text-slate-500 text-[11px] block mb-1">Date of Birth</span>
              <span className="font-semibold text-slate-200">{fields.date_of_birth || 'N/A'}</span>
            </div>

            <div className="p-3 bg-slate-900/90 rounded-xl border border-slate-800 shadow-sm">
              <span className="text-slate-500 text-[11px] block mb-1">Expiration Date</span>
              <span className="font-semibold text-slate-200">{fields.expiry_date || 'N/A'}</span>
            </div>
          </div>
        </div>

        {/* ICAO 9303 Checksum Breakdown */}
        <div className="bg-slate-950/60 border border-slate-800/90 rounded-2xl p-5 flex flex-col justify-between shadow-inner">
          <div>
            <h4 className="text-xs font-bold uppercase text-slate-400 tracking-wider mb-4 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Hash className="w-3.5 h-3.5 text-indigo-400" />
                ICAO Modulo-10 Check Digits
              </span>
              <span className="text-[11px] font-mono text-cyan-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                {mrz.format || 'Machine Readable Zone'}
              </span>
            </h4>

            {mrz.has_mrz ? (
              <div className="space-y-2.5 text-xs">
                {Object.entries(checksums).map(([key, data]) => {
                  const isValid = data.valid;
                  const label = key.replace(/_/g, ' ').toUpperCase();

                  return (
                    <div
                      key={key}
                      className={`p-2.5 rounded-xl border flex items-center justify-between transition-all ${
                        isValid
                          ? 'bg-emerald-950/30 border-emerald-800/50 text-emerald-300'
                          : 'bg-rose-950/40 border-rose-800/70 text-rose-300'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        {isValid ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                        )}
                        <span className="font-semibold text-slate-200">{label}</span>
                      </div>

                      <div className="font-mono text-xs">
                        {data.check_digit ? (
                          <span>
                            Digit: <b className="text-white px-1.5 py-0.5 bg-slate-900 rounded border border-slate-800">{data.check_digit}</b>{' '}
                            {isValid ? <span className="text-emerald-400 font-bold ml-1">Verified</span> : <span className="text-rose-400 font-bold ml-1">(Expected {data.calculated})</span>}
                          </span>
                        ) : (
                          <span className={isValid ? 'text-emerald-400' : 'text-rose-400'}>{isValid ? 'Verified' : 'Failed'}</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-6 bg-slate-900/60 rounded-xl border border-slate-800 text-center text-xs text-slate-400">
                <p className="font-semibold text-slate-300">Non-MRZ Credential Layout</p>
                <p className="text-[11px] text-slate-500 mt-1">State Driver Licenses and non-passport IDs utilize 1D/PDF417 barcodes rather than optical MRZ bands.</p>
              </div>
            )}
          </div>

          {/* Raw MRZ line preview */}
          {mrz.raw_lines && mrz.raw_lines.length > 0 && (
            <div className="mt-4 p-3 bg-slate-950 rounded-xl border border-slate-800 font-mono text-[11px] text-slate-300 overflow-x-auto shadow-inner">
              {mrz.raw_lines.map((l, i) => (
                <div key={i} className="tracking-widest py-0.5">{l}</div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
