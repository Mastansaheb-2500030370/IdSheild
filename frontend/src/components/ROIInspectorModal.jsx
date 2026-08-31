import React from 'react';
import { Target, XCircle, ShieldCheck, ShieldAlert, Sparkles, Activity } from 'lucide-react';

export default function ROIInspectorModal({ roiData, onClose }) {
  if (!roiData) return null;

  const isTampered = roiData.is_tampered_patch;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in duration-200">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">Micro-Patch Forensic Diagnostic</h3>
              <p className="text-[11px] text-slate-500 font-medium">Pixel Coordinates: X: {roiData.x}px, Y: {roiData.y}px</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors text-lg font-bold"
          >
            &times;
          </button>
        </div>

        {/* Micro Image Patch Preview */}
        <div className="flex items-center gap-4 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
          <div className="w-24 h-24 rounded-xl bg-white border border-slate-300 overflow-hidden flex items-center justify-center shrink-0 shadow-sm">
            {roiData.patch_image ? (
              <img src={roiData.patch_image} alt="Patch" className="w-full h-full object-cover" />
            ) : (
              <div className="text-[10px] text-slate-400">No preview</div>
            )}
          </div>

          <div className="flex-1 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500 font-medium">Local ELA Compression:</span>
              <span className={`font-mono font-black ${roiData.ela_error_level > 28 ? 'text-rose-600' : 'text-slate-900'}`}>
                {roiData.ela_error_level}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 font-medium">Laplacian Sharpness:</span>
              <span className="font-mono font-bold text-slate-900">{roiData.laplacian_sharpness}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 font-medium">RGB Profile:</span>
              <span className="font-mono text-[11px] text-slate-700 font-semibold">
                ({roiData.average_color_rgb?.join(', ')})
              </span>
            </div>
          </div>
        </div>

        {/* Verdict Badge */}
        <div
          className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center gap-2.5 ${
            isTampered
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {isTampered ? <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0" /> : <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />}
          <div>
            <div>{isTampered ? 'Splicing Anomaly Detected in this Patch' : 'Normal Substrate & Uniform Compression'}</div>
            <p className="text-[10px] opacity-80 font-normal mt-0.5 leading-relaxed">
              {isTampered
                ? 'This area exhibits local compression residues or frequency anomalies diverging from the document baseline.'
                : 'Pixel energy and compression noise match surrounding document elements.'}
            </p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors shadow-sm"
        >
          Close Inspector
        </button>
      </div>
    </div>
  );
}
