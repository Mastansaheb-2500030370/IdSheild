import React, { useState, useRef, useCallback } from 'react';
import { Columns, SplitSquareVertical } from 'lucide-react';

export default function SplitComparisonSlider({ originalImage, overlayImage, overlayLabel = 'ELA Heatmap' }) {
  const [sliderPos, setSliderPos] = useState(50);
  const containerRef = useRef(null);
  const isDragging = useRef(false);

  const handleMove = useCallback((clientX) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
    const percent = Math.max(5, Math.min(95, (x / rect.width) * 100));
    setSliderPos(percent);
  }, []);

  const handleMouseDown = () => {
    isDragging.current = true;
  };

  const handleMouseUp = () => {
    isDragging.current = false;
  };

  const handleMouseMove = (e) => {
    if (isDragging.current) {
      handleMove(e.clientX);
    }
  };

  const handleTouchMove = (e) => {
    if (e.touches.length > 0) {
      handleMove(e.touches[0].clientX);
    }
  };

  if (!originalImage || !overlayImage) return null;

  return (
    <div className="relative w-full flex flex-col items-center select-none">
      <div className="flex items-center justify-between w-full text-xs text-slate-500 mb-2 px-1 font-bold">
        <span className="text-slate-800">Original Document</span>
        <span className="text-[11px] text-indigo-600 flex items-center gap-1">
          <SplitSquareVertical className="w-3.5 h-3.5" /> Drag divider to compare
        </span>
        <span className="text-indigo-600">{overlayLabel}</span>
      </div>

      <div
        ref={containerRef}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onTouchMove={handleTouchMove}
        className="relative w-full max-h-[380px] aspect-[16/10] bg-slate-100 rounded-2xl overflow-hidden border-2 border-slate-200 cursor-ew-resize shadow-md flex items-center justify-center"
      >
        {/* Background Image (Forensic Overlay) */}
        <img
          src={overlayImage}
          alt="Forensic overlay"
          className="absolute inset-0 w-full h-full object-contain pointer-events-none"
        />

        {/* Foreground Image (Original) clipped by sliderPos */}
        <div
          className="absolute inset-0 overflow-hidden pointer-events-none"
          style={{ width: `${sliderPos}%` }}
        >
          <img
            src={originalImage}
            alt="Original Document"
            className="absolute inset-0 w-full h-full object-contain max-w-none"
            style={{ width: containerRef.current?.clientWidth || '100%', height: '100%' }}
          />
        </div>

        {/* Draggable Divider Line */}
        <div
          onMouseDown={handleMouseDown}
          onTouchStart={handleMouseDown}
          className="absolute top-0 bottom-0 w-1 bg-indigo-600 shadow-[0_0_12px_rgba(79,70,229,0.8)] cursor-ew-resize flex items-center justify-center z-20"
          style={{ left: `${sliderPos}%` }}
        >
          <div className="w-8 h-8 rounded-full bg-white border-2 border-indigo-600 text-indigo-600 flex items-center justify-center shadow-lg transform -translate-x-1/2">
            <Columns className="w-4 h-4" />
          </div>
        </div>
      </div>
    </div>
  );
}
