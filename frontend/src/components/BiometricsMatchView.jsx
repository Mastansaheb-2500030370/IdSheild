import React from 'react';
import { UserCheck, UserX, ScanFace, CheckCircle2, XCircle, ShieldCheck, ShieldAlert, Sparkles, Zap } from 'lucide-react';

export default function BiometricsMatchView({ scanResult }) {
  if (!scanResult) return null;

  const bio = scanResult.biometrics || {};
  const hasSelfie = bio.has_selfie;
  const matchScore = bio.match_score || 0;
  const isMatched = bio.matched;
  const liveness = bio.liveness || {};
  const isLive = liveness.is_live;

  return (
    <div className="glass-panel-light rounded-3xl p-6 relative overflow-hidden shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/90 pb-4 mb-5">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <ScanFace className="w-5 h-5 text-indigo-600" />
            Biometric Face Matching & Liveness Verification
          </h3>
          <p className="text-xs text-slate-500 font-medium">
            High-dimensional facial feature vector comparison & anti-spoofing presentation attack detection
          </p>
        </div>

        {hasSelfie ? (
          <span
            className={`text-xs px-3.5 py-1 rounded-full font-bold border flex items-center gap-1.5 shadow-sm ${
              isMatched && isLive
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-rose-50 text-rose-700 border-rose-200'
            }`}
          >
            {isMatched && isLive ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <XCircle className="w-4 h-4 text-rose-600" />}
            {isMatched && isLive ? 'Biometric 1:1 Match Verified' : !isMatched ? 'Face Biometric Mismatch' : 'Spoof / Replay Suspected'}
          </span>
        ) : (
          <span className="text-xs px-3 py-1 rounded-full font-medium bg-slate-100 text-slate-600 border border-slate-200">
            Selfie Not Provided
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
        {/* Document Portrait Box */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col items-center text-center shadow-sm">
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
            1. Document Portrait
          </span>
          <div className="relative w-36 h-44 rounded-2xl bg-slate-100 border-2 border-slate-200 overflow-hidden flex items-center justify-center mb-3 shadow-md">
            {bio.doc_face_image ? (
              <>
                <img src={bio.doc_face_image} alt="Doc Face" className="w-full h-full object-cover" />
                <div className="absolute top-2 left-2 w-3 h-3 border-t-2 border-l-2 border-indigo-600" />
                <div className="absolute top-2 right-2 w-3 h-3 border-t-2 border-r-2 border-indigo-600" />
                <div className="absolute bottom-2 left-2 w-3 h-3 border-b-2 border-l-2 border-indigo-600" />
                <div className="absolute bottom-2 right-2 w-3 h-3 border-b-2 border-r-2 border-indigo-600" />
              </>
            ) : (
              <div className="text-xs text-slate-400">No face extracted</div>
            )}
          </div>
          <span className="text-[11px] text-slate-600 font-mono bg-slate-100 px-2.5 py-0.5 rounded border border-slate-200 font-semibold">
            Auto-Extracted from ID
          </span>
        </div>

        {/* Match Meter & Liveness Center Column */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col items-center justify-center text-center shadow-md relative overflow-hidden">
          {hasSelfie ? (
            <>
              <div className="text-xs text-slate-500 font-bold uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-indigo-600" />
                Facial Vector Similarity
              </div>

              <div
                className={`text-5xl font-black font-mono tracking-tight my-2 ${
                  isMatched ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                {matchScore}%
              </div>

              {/* Match Progress Bar */}
              <div className="w-full bg-slate-100 rounded-full h-3.5 overflow-hidden my-3 border border-slate-200 shadow-inner">
                <div
                  className={`h-full rounded-full transition-all duration-1000 ${
                    isMatched
                      ? 'bg-gradient-to-r from-emerald-500 via-sky-500 to-indigo-600 shadow-sm'
                      : 'bg-rose-500'
                  }`}
                  style={{ width: `${Math.max(8, matchScore)}%` }}
                />
              </div>

              <div className="text-xs text-slate-500 font-mono mb-4 font-medium">
                Cosine Metric: <b className="text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">{bio.cosine_similarity || 0}</b>
              </div>

              {/* Liveness anti-spoof badge */}
              <div
                className={`w-full p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 shadow-sm ${
                  isLive
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {isLive ? <ShieldCheck className="w-4 h-4 text-emerald-600" /> : <ShieldAlert className="w-4 h-4 text-rose-600" />}
                Liveness: {isLive ? 'Live Human Confirmed' : 'Presentation Attack Suspected'}
                <span className="font-mono text-[10px] ml-1 bg-white px-1.5 py-0.5 rounded border border-slate-200 font-bold">
                  {liveness.liveness_score || 0}/100
                </span>
              </div>
            </>
          ) : (
            <div className="py-8 text-slate-500 text-xs">
              <ScanFace className="w-10 h-10 mx-auto mb-2 text-slate-400" />
              <p className="font-bold text-slate-800 mb-1">Selfie Verification Optional</p>
              <p className="text-[11px] text-slate-500">Provide a live selfie image or use the camera to perform 1:1 biometric cross-matching.</p>
            </div>
          )}
        </div>

        {/* Selfie Capture Box */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col items-center text-center shadow-sm">
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
            2. Live Capture Portrait
          </span>
          <div className="relative w-36 h-44 rounded-2xl bg-slate-100 border-2 border-slate-200 overflow-hidden flex items-center justify-center mb-3 shadow-md">
            {bio.selfie_face_image ? (
              <>
                <img src={bio.selfie_face_image} alt="Selfie Face" className="w-full h-full object-cover" />
                <div className="absolute top-2 left-2 w-3 h-3 border-t-2 border-l-2 border-sky-500" />
                <div className="absolute top-2 right-2 w-3 h-3 border-t-2 border-r-2 border-sky-500" />
                <div className="absolute bottom-2 left-2 w-3 h-3 border-b-2 border-l-2 border-sky-500" />
                <div className="absolute bottom-2 right-2 w-3 h-3 border-b-2 border-r-2 border-sky-500" />
              </>
            ) : (
              <div className="text-xs text-slate-400">Selfie not provided</div>
            )}
          </div>
          <span className="text-[11px] text-slate-600 font-mono bg-slate-100 px-2.5 py-0.5 rounded border border-slate-200 font-semibold">
            Live Stream Snapshot
          </span>
        </div>
      </div>
    </div>
  );
}
