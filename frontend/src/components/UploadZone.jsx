import React, { useState, useRef } from 'react';
import { UploadCloud, Camera, Sparkles, FileText, CheckCircle2, RefreshCw, AlertCircle, Scan, Target, ArrowRight } from 'lucide-react';

export default function UploadZone({
  samples,
  onRunSample,
  onRunCustom,
  isLoading,
  activeSampleId
}) {
  const [activeTab, setActiveTab] = useState('samples');
  const [docFile, setDocFile] = useState(null);
  const [docPreview, setDocPreview] = useState(null);
  const [selfieFile, setSelfieFile] = useState(null);
  const [selfiePreview, setSelfiePreview] = useState(null);
  const [isCameraActive, setIsCameraActive] = useState(false);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const docInputRef = useRef(null);
  const selfieInputRef = useRef(null);

  const handleDocChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setDocFile(file);
      setDocPreview(URL.createObjectURL(file));
    }
  };

  const handleSelfieChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelfieFile(file);
      setSelfiePreview(URL.createObjectURL(file));
    }
  };

  const startCamera = async () => {
    try {
      setIsCameraActive(true);
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      alert("Unable to access webcam. Please check browser camera permissions.");
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };

  const captureSelfie = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(videoRef.current, 0, 0);
    
    canvas.toBlob((blob) => {
      if (blob) {
        const file = new File([blob], "camera_selfie.jpg", { type: "image/jpeg" });
        setSelfieFile(file);
        setSelfiePreview(URL.createObjectURL(blob));
        stopCamera();
      }
    }, 'image/jpeg', 0.95);
  };

  const handleCustomSubmit = (e) => {
    e.preventDefault();
    if (!docFile) {
      alert("Please select a document image to screen.");
      return;
    }
    onRunCustom(docFile, selfieFile);
  };

  return (
    <div className="glass-panel-light rounded-3xl p-6 relative overflow-hidden shadow-lg">
      {/* Background Soft Pastel Glow */}
      <div className="absolute -top-24 -left-24 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-72 h-72 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eadfd3] pb-4 mb-6 relative z-10">
        <div className="flex items-center gap-2 p-1.5 bg-[#f5f0ea] rounded-2xl border border-[#e8dcc9] shadow-inner">
          <button
            onClick={() => { setActiveTab('samples'); stopCamera(); }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all duration-300 ${
              activeTab === 'samples'
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Demo Cases
          </button>

          <button
            onClick={() => { setActiveTab('upload'); stopCamera(); }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all duration-300 ${
              activeTab === 'upload'
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <UploadCloud className="w-3.5 h-3.5" />
            Upload ID
          </button>

          <button
            onClick={() => { setActiveTab('camera'); startCamera(); }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all duration-300 ${
              activeTab === 'camera'
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            Live Capture
          </button>
        </div>

        <div className="text-xs text-slate-600 font-medium hidden md:block">
          A thoughtful check for identity, forgery, and document integrity
        </div>
      </div>

      {/* TAB 1: PRE-LOADED SAMPLES */}
      {activeTab === 'samples' && (
        <div className="relative z-10">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {samples?.map((sample) => {
              const isSelected = activeSampleId === sample.id;
              const isAuthentic = sample.expected_verdict === 'AUTHENTIC';
              const isSuspicious = sample.expected_verdict === 'SUSPICIOUS';

              return (
                <div
                  key={sample.id}
                  onClick={() => !isLoading && onRunSample(sample.id)}
                  className={`group relative text-left p-5 rounded-2xl border transition-all duration-300 cursor-pointer ${
                    isSelected
                      ? 'border-indigo-600 bg-indigo-50/80 shadow-md ring-2 ring-indigo-500/20'
                      : 'border-slate-200 bg-white hover:bg-slate-50/80 hover:border-slate-300 hover:shadow-lg'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <span className="font-extrabold text-sm text-slate-900 group-hover:text-indigo-600 transition-colors">
                      {sample.name}
                    </span>
                    <span
                      className={`text-[10px] uppercase font-black px-2.5 py-0.5 rounded-full border shadow-sm ${
                        isAuthentic
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : isSuspicious
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}
                    >
                      {sample.expected_verdict}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed mb-4 min-h-[36px]">
                    {sample.description}
                  </p>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-3 border-t border-slate-100">
                    <span className="font-mono bg-slate-100 px-2 py-0.5 rounded border border-slate-200 text-slate-700 font-semibold">
                      {sample.doc_type}
                    </span>
                    <span className="text-indigo-600 font-bold group-hover:translate-x-1 transition-transform duration-200 flex items-center gap-1">
                      {isLoading && isSelected ? 'Scanning Pipeline...' : 'Run Analysis →'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: UPLOAD CUSTOM ID */}
      {activeTab === 'upload' && (
        <form onSubmit={handleCustomSubmit} className="relative z-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
            {/* Document Box */}
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-2 flex items-center justify-between">
                <span>1. Primary ID Document <span className="text-rose-500">*</span></span>
                <span className="text-slate-500 font-normal text-[11px]">Passports, Drivers Licenses, National IDs</span>
              </label>

              <div
                onClick={() => docInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-300 min-h-[180px] ${
                  docPreview
                    ? 'border-indigo-500 bg-indigo-50/50 shadow-md'
                    : 'border-slate-300 bg-slate-50/70 hover:bg-white hover:border-indigo-400'
                }`}
              >
                <input
                  type="file"
                  ref={docInputRef}
                  onChange={handleDocChange}
                  accept="image/*"
                  className="hidden"
                />
                {docPreview ? (
                  <div className="relative w-full flex flex-col items-center">
                    <img src={docPreview} alt="Doc preview" className="max-h-32 rounded-lg object-contain mb-2 shadow-md border border-slate-200" />
                    <span className="text-xs font-bold text-slate-800">{docFile?.name}</span>
                    <span className="text-[10px] text-indigo-600 font-semibold mt-0.5">Click to replace file</span>
                  </div>
                ) : (
                  <>
                    <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 mb-3 shadow-sm">
                      <FileText className="w-6 h-6" />
                    </div>
                    <span className="text-xs font-bold text-slate-800">Drag & Drop or Browse Document</span>
                    <span className="text-[11px] text-slate-500 mt-1">Supports PNG, JPG, JPEG up to 15MB</span>
                  </>
                )}
              </div>
            </div>

            {/* Selfie Box */}
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-2 flex items-center justify-between">
                <span>2. Selfie Photo <span className="text-slate-500 font-normal">(Optional for 1:1 Face Match)</span></span>
                <span className="text-slate-500 font-normal text-[11px]">Frontal face portrait</span>
              </label>

              <div
                onClick={() => selfieInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-300 min-h-[180px] ${
                  selfiePreview
                    ? 'border-sky-500 bg-sky-50/50 shadow-md'
                    : 'border-slate-300 bg-slate-50/70 hover:bg-white hover:border-sky-400'
                }`}
              >
                <input
                  type="file"
                  ref={selfieInputRef}
                  onChange={handleSelfieChange}
                  accept="image/*"
                  className="hidden"
                />
                {selfiePreview ? (
                  <div className="relative w-full flex flex-col items-center">
                    <img src={selfiePreview} alt="Selfie preview" className="max-h-32 rounded-full object-cover w-32 h-32 mb-2 shadow-md border-2 border-sky-500" />
                    <span className="text-xs font-bold text-slate-800">{selfieFile?.name}</span>
                    <span className="text-[10px] text-sky-600 font-semibold mt-0.5">Click to replace selfie</span>
                  </div>
                ) : (
                  <>
                    <div className="w-12 h-12 rounded-2xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600 mb-3 shadow-sm">
                      <Camera className="w-6 h-6" />
                    </div>
                    <span className="text-xs font-bold text-slate-800">Upload Live Selfie Portrait</span>
                    <span className="text-[11px] text-slate-500 mt-1">Used for deep facial cosine matching & liveness</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={!docFile || isLoading}
            className={`w-full py-3.5 rounded-2xl font-extrabold text-sm flex items-center justify-center gap-2 transition-all duration-300 shadow-md ${
              !docFile || isLoading
                ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                : 'bg-gradient-to-r from-indigo-600 via-indigo-700 to-sky-600 text-white hover:opacity-95 shadow-indigo-500/20 hover:scale-[1.005]'
            }`}
          >
            {isLoading ? (
              <>
                <RefreshCw className="w-5 h-5 animate-spin" />
                Executing Multi-Stage AI Forensic Analysis...
              </>
            ) : (
              <>
                <Scan className="w-5 h-5" />
                Screen Document & Verify Authenticity
              </>
            )}
          </button>
        </form>
      )}

      {/* TAB 3: LIVE CAMERA STUDIO */}
      {activeTab === 'camera' && (
        <div className="relative z-10 flex flex-col items-center justify-center py-4">
          <div className="relative w-full max-w-lg bg-slate-900 rounded-3xl overflow-hidden border-2 border-slate-300 shadow-xl mb-5 aspect-video flex items-center justify-center">
            {isCameraActive ? (
              <>
                <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                
                {/* Face Guide Oval */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-56 h-72 border-2 border-sky-400 rounded-[48%] shadow-[0_0_30px_rgba(56,189,248,0.5)] animate-light-radar flex items-center justify-center">
                    <div className="w-full h-full border border-dashed border-sky-200 rounded-[48%]" />
                  </div>
                </div>

                {/* Corner Crosshairs */}
                <div className="absolute top-4 left-4 w-6 h-6 border-t-2 border-l-2 border-sky-400 pointer-events-none" />
                <div className="absolute top-4 right-4 w-6 h-6 border-t-2 border-r-2 border-sky-400 pointer-events-none" />
                <div className="absolute bottom-4 left-4 w-6 h-6 border-b-2 border-l-2 border-sky-400 pointer-events-none" />
                <div className="absolute bottom-4 right-4 w-6 h-6 border-b-2 border-r-2 border-sky-400 pointer-events-none" />

                <div className="absolute bottom-3 bg-slate-950/80 backdrop-blur-md px-3 py-1 rounded-full border border-sky-500/40 text-[11px] font-mono text-sky-300">
                  Align face inside reticle & hold steady
                </div>
              </>
            ) : (
              <div className="text-center p-8 text-slate-400">
                <Camera className="w-16 h-16 mx-auto mb-3 opacity-60 text-sky-400" />
                <p className="text-xs text-slate-300 font-medium">Camera stream ready for biometric liveness capture</p>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            {isCameraActive ? (
              <>
                <button
                  type="button"
                  onClick={captureSelfie}
                  className="px-6 py-3 bg-gradient-to-r from-sky-500 to-indigo-600 hover:opacity-95 text-white font-extrabold rounded-2xl text-xs flex items-center gap-2 shadow-lg shadow-sky-500/20 transition-all hover:scale-105"
                >
                  <Target className="w-4 h-4" />
                  Capture Facial Snapshot
                </button>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="px-5 py-3 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-2xl text-xs font-bold"
                >
                  Stop Camera
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={startCamera}
                className="px-7 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-2xl text-xs flex items-center gap-2 shadow-md shadow-indigo-600/20"
              >
                <Camera className="w-4 h-4" />
                Launch Live Camera
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
