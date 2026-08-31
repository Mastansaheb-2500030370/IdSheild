import base64
import numpy as np
import cv2

def detect_moire_pattern(image_np: np.ndarray) -> dict:
    """
    Detects screen recapture / digital replay attacks (photos taken of LCD/OLED screens)
    by analyzing 2D FFT frequency spectrum peaks and high-frequency pixel grid periodicity.
    """
    if len(image_np.shape) == 3:
        gray = cv2.cvtColor(image_np, cv2.COLOR_BGR2GRAY)
    else:
        gray = image_np.copy()
        
    resized = cv2.resize(gray, (512, 512))
    
    # 2D Fast Fourier Transform
    dft = np.fft.fft2(resized.astype(np.float32))
    dft_shift = np.fft.fftshift(dft)
    magnitude_spectrum = 20 * np.log(np.abs(dft_shift) + 1.0)
    
    rows, cols = resized.shape
    crow, ccol = rows // 2, cols // 2
    
    y, x = np.ogrid[:rows, :cols]
    dist_from_center = np.sqrt((x - ccol)**2 + (y - crow)**2)
    
    high_freq_mask = (dist_from_center > 45) & (dist_from_center < 210)
    high_freq_vals = magnitude_spectrum[high_freq_mask]
    
    hf_mean = float(np.mean(high_freq_vals))
    hf_std = float(np.std(high_freq_vals))
    hf_max = float(np.max(high_freq_vals))
    
    peak_ratio = (hf_max - hf_mean) / max(1.0, hf_std)
    
    # Check for specular screen glare reflection spots
    _, thresh_glare = cv2.threshold(gray, 252, 255, cv2.THRESH_BINARY)
    glare_pixels = int(np.sum(thresh_glare > 0))
    glare_ratio = glare_pixels / (rows * cols)
    
    # Screen recapture causes sharp spike in high frequencies (peak_ratio > 4.8) and specular glare
    if peak_ratio > 4.5 and glare_ratio > 0.005:
        moire_score = min(100.0, 50.0 + (peak_ratio - 4.5) * 15.0 + glare_ratio * 500.0)
    elif peak_ratio > 5.5:
        moire_score = min(100.0, (peak_ratio - 5.0) * 20.0)
    else:
        moire_score = max(0.0, (peak_ratio - 4.0) * 5.0)
        
    is_screen_capture = moire_score > 35.0
    
    norm_spectrum = cv2.normalize(magnitude_spectrum, None, 0, 255, cv2.NORM_MINMAX, dtype=cv2.CV_8U)
    spectrum_colored = cv2.applyColorMap(norm_spectrum, cv2.COLORMAP_VIRIDIS)
    
    _, buf_spec = cv2.imencode('.jpg', spectrum_colored)
    spectrum_b64 = "data:image/jpeg;base64," + base64.b64encode(buf_spec).decode('utf-8')
    
    return {
        "score": round(moire_score, 1),
        "peak_frequency_ratio": round(peak_ratio, 2),
        "screen_glare_detected": glare_ratio > 0.01,
        "spectrum_image": spectrum_b64,
        "is_screen_capture": is_screen_capture,
        "verdict": "FLAGGED" if moire_score > 35 else ("SUSPICIOUS" if moire_score > 20 else "PASSED")
    }
