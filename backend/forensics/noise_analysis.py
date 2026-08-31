import base64
import numpy as np
import cv2

def analyze_noise_consistency(image_np: np.ndarray) -> dict:
    """
    Analyzes high-frequency noise variance across image patches.
    Spliced elements often exhibit noise patterns inconsistent with the background.
    """
    if len(image_np.shape) == 3:
        gray = cv2.cvtColor(image_np, cv2.COLOR_BGR2GRAY)
    else:
        gray = image_np.copy()
        
    h, w = gray.shape
    
    # Noise residual
    denoised = cv2.medianBlur(gray, 3)
    noise_residual = cv2.absdiff(gray, denoised)
    
    # Laplacian for texture & edge energy
    laplacian = cv2.Laplacian(gray, cv2.CV_64F)
    lap_var_map = cv2.convertScaleAbs(np.abs(laplacian))
    
    patch_size = max(24, min(h, w) // 16)
    patch_variances = []
    
    for y in range(0, h - patch_size, patch_size):
        for x in range(0, w - patch_size, patch_size):
            patch = noise_residual[y:y+patch_size, x:x+patch_size]
            v = float(np.var(patch))
            patch_variances.append(v)
            
    if not patch_variances:
        patch_variances = [1.0]
        
    global_noise_mean = float(np.mean(patch_variances))
    global_noise_std = float(np.std(patch_variances))
    
    # Require a minimum noise floor so clean digital vectors aren't penalized
    anomaly_boxes = []
    if global_noise_mean > 5.0 and global_noise_std > 3.0:
        discrepancy_threshold = global_noise_mean + (3.0 * global_noise_std)
        for y in range(0, h - patch_size, patch_size):
            for x in range(0, w - patch_size, patch_size):
                patch = noise_residual[y:y+patch_size, x:x+patch_size]
                v = float(np.var(patch))
                if v > discrepancy_threshold and v > 25.0:
                    anomaly_boxes.append({
                        "x": int(x),
                        "y": int(y),
                        "w": int(patch_size),
                        "h": int(patch_size),
                        "noise_variance": round(v, 2)
                    })
                    
    inconsistent_ratio = len(anomaly_boxes) / max(1, len(patch_variances))
    noise_score = min(100.0, inconsistent_ratio * 250.0) if len(anomaly_boxes) > 1 else 0.0
    
    norm_noise = cv2.normalize(lap_var_map, None, 0, 255, cv2.NORM_MINMAX, dtype=cv2.CV_8U)
    noise_colored = cv2.applyColorMap(norm_noise, cv2.COLORMAP_MAGMA)
    blend = cv2.addWeighted(image_np, 0.5, noise_colored, 0.5, 0)
    
    _, buf_noise = cv2.imencode('.jpg', noise_colored)
    _, buf_blend = cv2.imencode('.jpg', blend)
    
    noise_b64 = "data:image/jpeg;base64," + base64.b64encode(buf_noise).decode('utf-8')
    blend_b64 = "data:image/jpeg;base64," + base64.b64encode(buf_blend).decode('utf-8')
    
    return {
        "score": round(noise_score, 1),
        "global_noise_mean": round(global_noise_mean, 2),
        "noise_std_dev": round(global_noise_std, 2),
        "inconsistent_regions_count": len(anomaly_boxes),
        "noise_map_image": noise_b64,
        "overlay_image": blend_b64,
        "verdict": "FLAGGED" if noise_score > 35 else ("SUSPICIOUS" if noise_score > 20 else "PASSED")
    }
