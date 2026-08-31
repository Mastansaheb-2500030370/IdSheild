import React, { useState, useRef } from 'react';
import { apiUrl } from '../lib/api';
import { Eye, Layers, Zap, Sliders, Info, ShieldAlert, CheckCircle2, Columns, Target, Sparkles } from 'lucide-react';
import SplitComparisonSlider from './SplitComparisonSlider';
import ROIInspectorModal from './ROIInspectorModal';

export default function ForensicsVisualizer({ scanResult }) {
  const [activeLayer, setActiveLayer] = useState('ela');
  const [roiData, setRoiData] = useState(null);
  const [isInspectingRoi, setIsInspectingRoi] = useState(false);
  const imageRef = useRef(null);

  if (!scanResult) return null;

  const { document_preview, forensics = {}, id: scanId } = scanResult;
  const { ela = {}, noise = {}, copy_move = {}, metadata = {}, moire = {} } = forensics;

  let displayImage = document_preview;
  if (activeLayer === 'ela') {
    displayImage = ela.overlay_image || ela.heatmap_image || document_preview;
  } else if (activeLayer === 'noise') {
    displayImage = noise.overlay_image || noise.noise_map_image || document_preview;
  } else if (activeLayer === 'copy_move') {
    displayImage = copy_move.visualization_image || document_preview;
  } else if (activeLayer === 'moire') {
    displayImage = moire.spectrum_image || document_preview;
  }

  const layers = [
    { id: 'ela', label: 'ELA Heatmap', badge: `${ela.score || 0}/100`, verdict: ela.verdict },
    { id: 'split', label: 'Split Comparison', badge: 'Interactive' },
    { id: 'noise', label: 'Noise Discrepancy', badge: `${noise.score || 0}/100`, verdict: noise.verdict },
    { id: 'copy_move', label: 'Copy-Move Cloning', badge: `${copy_move.cloned_clusters_count || 0} Clones`, verdict: copy_move.verdict },
    { id: 'moire', label: 'Display Moiré (FFT)', badge: `${moire.score || 0}/100`, verdict: moire.verdict },
    { id: 'original', label: 'Original Doc', badge: 'Raw' },
  ];

  const handleImageClick = async (e) => {
    if (!imageRef.current || !scanId) return;
    const rect = imageRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;
    
    const scaleX = (scanResult.image_dimensions?.width || 800) / rect.width;
    const scaleY = (scanResult.image_dimensions?.height || 540) / rect.height;
    
    const realX = Math.round(clickX * scaleX);
    const realY = Math.round(clickY * scaleY);

    setIsInspectingRoi(true);
    try {
      const res = await fetch(apiUrl('/api/forensics/roi'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scan_id: scanId, x: realX, y: realY, radius: 32 })
      });
      if (res.ok) {
        setRoiData(await res.json());
      }
    } catch (err) {
      console.error("ROI inspection failed:", err);
    } finally {
      setIsInspectingRoi(false);
    }
  };

  return (
    <div className="glass-panel-light rounded-3xl p-6 relative overflow-hidden shadow-lg">
      {/* ROI Modal */}
      {roiData && <ROIInspectorModal roiData={roiData} onClose={() => setRoiData(null)} />}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/90 pb-4 mb-5">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-600" />
            Visual Forensics Laboratory
          </h3>
          <p className="text-xs text-slate-500 font-medium">
            Multi-spectral image overlays, split comparison slider, and micro-patch pixel diagnostics
          </p>
        </div>

        {/* Layer Select Buttons */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1.5 rounded-2xl border border-slate-200 shadow-inner">
          {layers.map((l) => {
            const isActive = activeLayer === l.id;
            const isFlagged = l.verdict === 'FLAGGED';
            const isWarn = l.verdict === 'SUSPICIOUS';

            return (
              <button
                key={l.id}
                onClick={() => setActiveLayer(l.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all duration-200 ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                }`}
              >
                <span>{l.label}</span>
                {l.badge && (
                  <span
                    className={`text-[9px] px-1.5 py-0.2 rounded-md font-mono font-bold ${
                      isActive
                        ? 'bg-indigo-700 text-white'
                        : isFlagged
                        ? 'bg-rose-100 text-rose-700 border border-rose-200'
                        : isWarn
                        ? 'bg-amber-100 text-amber-700 border border-amber-200'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {l.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Visual Display & Analysis Side Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Visual Canvas (2 cols) */}
        <div className="lg:col-span-2 relative bg-slate-100 rounded-2xl border border-slate-200 overflow-hidden flex items-center justify-center p-3.5 min-h-[340px] shadow-inner">
          {activeLayer === 'split' ? (
            <SplitComparisonSlider
              originalImage={document_preview}
              overlayImage={ela.overlay_image || ela.heatmap_image || document_preview}
              overlayLabel="ELA Tamper Overlay"
            />
          ) : displayImage ? (
            <div className="relative group cursor-crosshair">
              <img
                ref={imageRef}
                onClick={handleImageClick}
                src={displayImage}
                alt="Forensic View"
                className="max-h-[380px] w-auto object-contain rounded-xl shadow-xl transition-all border border-slate-200"
              />
              <div className="absolute bottom-2.5 right-2.5 bg-white/95 backdrop-blur-md px-3 py-1 rounded-full text-[11px] font-bold text-indigo-600 border border-indigo-200 shadow-md opacity-80 group-hover:opacity-100 transition-opacity flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5" /> Click anywhere to inspect micro-pixels
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-400 font-medium">No image data available</div>
          )}

          {/* Active Layer Watermark Badge */}
          <div className="absolute top-3.5 left-3.5 bg-white/90 backdrop-blur-md border border-slate-200 rounded-xl px-3 py-1 text-[11px] font-mono text-slate-700 font-bold flex items-center gap-2 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse" />
            Layer: <span className="text-indigo-600 uppercase">{activeLayer.replace('_', ' ')}</span>
          </div>
        </div>

        {/* Forensic Metrics Sidebar (1 col) */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between shadow-sm">
          <div>
            <h4 className="text-xs font-black uppercase text-slate-500 tracking-wider mb-3.5 flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-indigo-600" />
              Layer Diagnostic
            </h4>

            {activeLayer === 'ela' && (
              <div className="space-y-3 text-xs">
                <p className="text-slate-600 leading-relaxed font-medium">
                  <b className="text-slate-900">Error Level Analysis (ELA):</b> Highlights differences in JPEG compression error rates. Altered or spliced text/dates glow with distinct high-contrast error artifacts.
                </p>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex justify-between text-slate-600">
                    <span>Mean Compression Error:</span>
                    <span className="font-mono font-bold text-slate-900">{ela.mean_error || 0}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Anomalous Regions:</span>
                    <span className="font-mono text-rose-600 font-black">{ela.suspicious_regions_count || 0} detected</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Tamper Risk Verdict:</span>
                    <span className={`font-black ${ela.verdict === 'FLAGGED' ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {ela.verdict || 'PASSED'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {activeLayer === 'split' && (
              <div className="space-y-3 text-xs">
                <p className="text-slate-600 leading-relaxed font-medium">
                  <b className="text-slate-900">Split-Screen Real-Time Comparison:</b> Slide the cyan divider to reveal underneath compression artifacts and verify spliced text baselines directly against the original substrate.
                </p>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5 text-slate-600 font-medium">
                  <div>&bull; Left side: Original Document</div>
                  <div>&bull; Right side: ELA Heatmap Overlay</div>
                </div>
              </div>
            )}

            {activeLayer === 'noise' && (
              <div className="space-y-3 text-xs">
                <p className="text-slate-600 leading-relaxed font-medium">
                  <b className="text-slate-900">Noise Consistency:</b> Analyzes local Laplacian variance. Elements cut-and-pasted from other cameras exhibit inconsistent sensor noise profiles.
                </p>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex justify-between text-slate-600">
                    <span>Global Noise Variance:</span>
                    <span className="font-mono font-bold text-slate-900">{noise.global_noise_mean || 0}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Noise Inconsistency:</span>
                    <span className="font-mono font-bold text-slate-900">{noise.inconsistent_regions_count || 0} patches</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Layer Verdict:</span>
                    <span className={`font-black ${noise.verdict === 'FLAGGED' ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {noise.verdict || 'PASSED'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {activeLayer === 'copy_move' && (
              <div className="space-y-3 text-xs">
                <p className="text-slate-600 leading-relaxed font-medium">
                  <b className="text-slate-900">Copy-Move Detection:</b> Keypoint descriptor matching flags cloned security stamps, duplicated numbers, or spliced graphics within the document.
                </p>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex justify-between text-slate-600">
                    <span>Cloned Clusters:</span>
                    <span className="font-mono text-rose-600 font-black">{copy_move.cloned_clusters_count || 0} clusters</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Matched Feature Points:</span>
                    <span className="font-mono font-bold text-slate-900">{copy_move.matched_keypoints_count || 0} pts</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Layer Verdict:</span>
                    <span className={`font-black ${copy_move.verdict === 'FLAGGED' ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {copy_move.verdict || 'PASSED'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {activeLayer === 'moire' && (
              <div className="space-y-3 text-xs">
                <p className="text-slate-600 leading-relaxed font-medium">
                  <b className="text-slate-900">Display Moiré / Recapture (FFT):</b> Computes 2D Fast Fourier Transform frequency peaks to detect if this document is a photograph taken of a computer/phone screen.
                </p>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex justify-between text-slate-600">
                    <span>High-Freq Peak Ratio:</span>
                    <span className="font-mono font-bold text-slate-900">{moire.peak_frequency_ratio || 0}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Specular Screen Glare:</span>
                    <span className="font-mono font-bold text-slate-900">{moire.screen_glare_detected ? 'Yes' : 'No'}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Screen Replay Verdict:</span>
                    <span className={`font-black ${moire.is_screen_capture ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {moire.is_screen_capture ? 'SCREEN REPLAY DETECTED' : 'ORIGINAL PHYSICAL ID'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {activeLayer === 'original' && (
              <div className="space-y-3 text-xs">
                <p className="text-slate-600 leading-relaxed font-medium">
                  Raw input image submitted for AI document screening.
                </p>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex justify-between text-slate-600">
                    <span>Scan Timestamp:</span>
                    <span className="font-mono font-bold text-slate-900">{scanResult.timestamp}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Processing Speed:</span>
                    <span className="font-mono text-indigo-600 font-black">{scanResult.processing_time_ms} ms</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Software Signature alert */}
          {metadata.editing_software_detected && (
            <div className="mt-3.5 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">
              <div className="font-bold flex items-center gap-1.5 mb-1">
                <ShieldAlert className="w-4 h-4 text-rose-600" />
                Editing Software Detected:
              </div>
              <span className="font-mono font-bold">{metadata.software_list?.join(', ')}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
