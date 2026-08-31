import React, { useState } from 'react';
import { apiUrl } from '../lib/api';
import { Files, UploadCloud, RefreshCw, CheckCircle2, XCircle, Download, AlertCircle } from 'lucide-react';

export default function BatchProcessingModal({ isOpen, onClose, onRefreshStats }) {
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [results, setResults] = useState(null);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    if (e.target.files) {
      setSelectedFiles(Array.from(e.target.files));
    }
  };

  const handleRunBatch = async () => {
    if (selectedFiles.length === 0) return;
    setIsProcessing(true);
    try {
      const formData = new FormData();
      selectedFiles.forEach((file) => {
        formData.append('documents', file);
      });

      const res = await fetch(apiUrl('/api/verify/batch'), {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) throw new Error("Batch processing failed");
      const data = await res.json();
      setResults(data);
      if (onRefreshStats) onRefreshStats();
    } catch (err) {
      alert("Batch error: " + err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shadow-sm">
              <Files className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">Batch Document Screening Studio</h3>
              <p className="text-xs text-slate-500 font-medium">Screen multiple ID documents concurrently in parallel</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors text-xl font-bold"
          >
            &times;
          </button>
        </div>

        {!results ? (
          <div className="space-y-4">
            <label className="border-2 border-dashed border-slate-300 hover:border-indigo-500 bg-slate-50 rounded-2xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all">
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <UploadCloud className="w-12 h-12 text-slate-400 mb-2" />
              <span className="text-xs font-bold text-slate-800">
                {selectedFiles.length > 0
                  ? `${selectedFiles.length} document(s) selected`
                  : 'Click or drop multiple ID documents here'}
              </span>
              <span className="text-[11px] text-slate-500 mt-1">Select up to 25 documents at once (JPG, PNG)</span>
            </label>

            {selectedFiles.length > 0 && (
              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-2 max-h-36 overflow-y-auto text-xs">
                {selectedFiles.map((f, i) => (
                  <div key={i} className="flex justify-between text-slate-700 font-medium">
                    <span className="truncate">{f.name}</span>
                    <span className="font-mono text-slate-400">{(f.size / 1024).toFixed(1)} KB</span>
                  </div>
                ))}
              </div>
            )}

            <button
              onClick={handleRunBatch}
              disabled={selectedFiles.length === 0 || isProcessing}
              className={`w-full py-3.5 rounded-2xl font-extrabold text-xs flex items-center justify-center gap-2 transition-all shadow-md ${
                selectedFiles.length === 0 || isProcessing
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-500/20'
              }`}
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Screening {selectedFiles.length} Documents in Parallel...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  Start Batch Verification Queue
                </>
              )}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs">
              <span className="font-bold text-slate-900">Batch Complete: {results.total} Documents Screened</span>
              <a
                href={apiUrl('/api/history/csv')}
                download
                className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold flex items-center gap-1.5 transition-all shadow-sm"
              >
                <Download className="w-3.5 h-3.5" />
                Export Batch CSV
              </a>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto">
              {results.results?.map((r, idx) => {
                const res = r.result;
                const isAuth = res?.risk?.verdict === 'AUTHENTIC';
                const isSusp = res?.risk?.verdict === 'SUSPICIOUS';

                return (
                  <div
                    key={idx}
                    className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-900">{r.filename}</div>
                      <div className="text-[11px] text-slate-500 font-medium">
                        {res?.ocr?.fields?.full_name || 'Holder Unidentified'} &bull; {res?.ocr?.fields?.document_number || 'N/A'}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-mono font-black text-slate-800">
                        {res?.risk?.risk_score}/100
                      </span>
                      <span
                        className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border shadow-sm ${
                          isAuth
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : isSusp
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        {res?.risk?.verdict || 'ERROR'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              onClick={() => { setResults(null); setSelectedFiles([]); }}
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-colors"
            >
              Screen Another Batch
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
