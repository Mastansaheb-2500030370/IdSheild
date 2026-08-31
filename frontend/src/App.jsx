import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import UploadZone from './components/UploadZone';
import VerdictBadge from './components/VerdictBadge';
import ForensicsVisualizer from './components/ForensicsVisualizer';
import OCRDataView from './components/OCRDataView';
import BiometricsMatchView from './components/BiometricsMatchView';
import ChecklistDrawer from './components/ChecklistDrawer';
import HistoryDashboard from './components/HistoryDashboard';
import BatchProcessingModal from './components/BatchProcessingModal';
import { apiUrl } from './lib/api';
import { RefreshCw, ShieldCheck, Sparkles, AlertCircle } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function App() {
  const [samples, setSamples] = useState([]);
  const [activeSampleId, setActiveSampleId] = useState(null);
  const [scanResult, setScanResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [policy, setPolicy] = useState('standard_kyc');
  const [isBatchOpen, setIsBatchOpen] = useState(false);

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      const resSamples = await fetch(apiUrl('/api/samples'));
      if (resSamples.ok) {
        const samplesData = await resSamples.json();
        setSamples(samplesData);
        if (samplesData.length > 0) {
          runSample(samplesData[0].id, policy);
        }
      }
      refreshStatsAndHistory();
    } catch (err) {
      console.error("Initialization error:", err);
    }
  };

  const refreshStatsAndHistory = async () => {
    try {
      const [resHistory, resStats] = await Promise.all([
        fetch(apiUrl('/api/history')),
        fetch(apiUrl('/api/stats'))
      ]);
      if (resHistory.ok) setHistory(await resHistory.json());
      if (resStats.ok) setStats(await resStats.json());
    } catch (err) {
      console.error("Stats refresh error:", err);
    }
  };

  const runSample = async (sampleId, currentPolicy = policy) => {
    setIsLoading(true);
    setError(null);
    setActiveSampleId(sampleId);
    try {
      const res = await fetch(apiUrl(`/api/samples/${sampleId}?policy=${currentPolicy}`), { method: 'POST' });
      if (!res.ok) throw new Error("Failed to process sample scenario");
      const data = await res.json();
      setScanResult(data);
      refreshStatsAndHistory();

      if (data.risk?.verdict === 'AUTHENTIC') {
        confetti({
          particleCount: 50,
          spread: 60,
          origin: { y: 0.7 }
        });
      }
    } catch (err) {
      setError(err.message || "Failed to scan document");
    } finally {
      setIsLoading(false);
    }
  };

  const runCustomUpload = async (docFile, selfieFile) => {
    setIsLoading(true);
    setError(null);
    setActiveSampleId(null);
    try {
      const formData = new FormData();
      formData.append('document', docFile);
      if (selfieFile) {
        formData.append('selfie', selfieFile);
      }
      formData.append('policy', policy);
      formData.append('auto_rectify', 'true');

      const res = await fetch(apiUrl('/api/verify'), {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.detail || "Verification pipeline failed");
      }

      const data = await res.json();
      setScanResult(data);
      refreshStatsAndHistory();

      if (data.risk?.verdict === 'AUTHENTIC') {
        confetti({
          particleCount: 50,
          spread: 60,
          origin: { y: 0.7 }
        });
      }
    } catch (err) {
      setError(err.message || "Upload screening failed");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePolicyChange = (newPolicy) => {
    setPolicy(newPolicy);
    if (activeSampleId) {
      runSample(activeSampleId, newPolicy);
    }
  };

  const handleSelectHistoryScan = async (scanId) => {
    try {
      setIsLoading(true);
      const res = await fetch(apiUrl(`/api/scan/${scanId}`));
      if (res.ok) {
        const data = await res.json();
        setScanResult(data);
        setActiveSampleId(null);
      }
    } catch (err) {
      console.error("Error loading past scan:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadPdf = () => {
    if (!scanResult) return;
    window.open(apiUrl(`/api/report/pdf/${scanResult.id}`), '_blank');
  };

  const handleDownloadJson = () => {
    if (!scanResult) return;
    const blob = new Blob([JSON.stringify(scanResult, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Forensic_Audit_${scanResult.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen light-cyber-bg text-slate-900 flex flex-col">
      <Header
        stats={stats}
        onReset={() => samples.length > 0 && runSample(samples[0].id, policy)}
        policy={policy}
        onPolicyChange={handlePolicyChange}
        onOpenBatch={() => setIsBatchOpen(true)}
      />

      <BatchProcessingModal
        isOpen={isBatchOpen}
        onClose={() => setIsBatchOpen(false)}
        onRefreshStats={refreshStatsAndHistory}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-7">
        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span><b>Error:</b> {error}</span>
            </div>
            <button onClick={() => setError(null)} className="text-rose-500 hover:text-rose-800 font-black text-sm">&times;</button>
          </div>
        )}

        <section className="glass-panel-light rounded-3xl p-5 sm:p-6 overflow-hidden relative">
          <div className="absolute right-0 top-0 h-full w-1/3 bg-gradient-to-l from-indigo-100/60 to-transparent" />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
            <div className="max-w-2xl">
              <p className="text-[11px] uppercase tracking-[0.2em] text-indigo-700 font-bold mb-2">Secure identity review</p>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                Check identity documents in a few simple steps.
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-6">
                Upload a document, compare it with a face image if needed, and get a clear verdict with an audit trail designed for human review.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 min-w-0 lg:w-[430px]">
              {[
                { label: '1. Upload', text: 'Add a passport, ID card, or driver license' },
                { label: '2. Review', text: 'Check OCR, metadata, and forgery signals' },
                { label: '3. Decide', text: 'Use the verdict and evidence report with confidence' },
              ].map((step) => (
                <div key={step.label} className="bg-white/80 border border-[#eadfd3] rounded-2xl p-3 shadow-sm">
                  <div className="text-[10px] font-black uppercase tracking-[0.16em] text-indigo-700 mb-2">{step.label}</div>
                  <p className="text-xs leading-5 text-slate-600">{step.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Input & Scenario Selector Zone */}
        <UploadZone
          samples={samples}
          onRunSample={(id) => runSample(id, policy)}
          onRunCustom={runCustomUpload}
          isLoading={isLoading}
          activeSampleId={activeSampleId}
        />

        {/* Loading Overlay */}
        {isLoading && !scanResult && (
          <div className="glass-panel-light rounded-3xl p-14 text-center flex flex-col items-center justify-center space-y-3.5 shadow-md">
            <RefreshCw className="w-9 h-9 text-indigo-600 animate-spin" />
            <h3 className="text-base font-extrabold text-slate-900">Executing AI Multi-Spectral Forensic Screening Pipeline</h3>
            <p className="text-xs text-slate-500 max-w-md font-medium">
              Evaluating Error Level Analysis (ELA), Laplacian noise variance, ORB copy-move keypoint matching, ICAO 9303 MRZ modulo-10 parity, and biometric face matching.
            </p>
          </div>
        )}

        {/* Analysis Results View */}
        {scanResult && (
          <div className="space-y-7">
            <VerdictBadge
              scanResult={scanResult}
              onDownloadPdf={handleDownloadPdf}
              onDownloadJson={handleDownloadJson}
            />

            <ForensicsVisualizer scanResult={scanResult} />

            <OCRDataView scanResult={scanResult} />

            <BiometricsMatchView scanResult={scanResult} />

            <ChecklistDrawer checklist={scanResult.risk?.checklist} />

            <HistoryDashboard
              history={history}
              onSelectScan={handleSelectHistoryScan}
              currentScanId={scanResult?.id}
            />
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500 font-medium">
        <p>AI-Based Fake Identity and Document Screening System v2.1 &bull; Computer Vision, OCR Forensics & Biometric Verification</p>
      </footer>
    </div>
  );
}
