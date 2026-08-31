import io
import base64
import numpy as np
import cv2
from PIL import Image, ImageEnhance

def compute_ela(image_np: np.ndarray, quality: int = 90, multiplier: float = 12.0) -> dict:
    """
    Computes Error Level Analysis (ELA) on an input image.
    ELA highlights differences in compression levels across different parts of an image.
    Digitally spliced or modified areas typically show distinct error rates.
    """
    # Convert BGR OpenCV image to PIL Image (RGB)
    if len(image_np.shape) == 2:
        image_rgb = cv2.cvtColor(image_np, cv2.COLOR_GRAY2RGB)
    else:
        image_rgb = cv2.cvtColor(image_np, cv2.COLOR_BGR2RGB)
    
    pil_img = Image.fromarray(image_rgb)
    
    # Save to memory as JPEG at specified quality
    buffer = io.BytesIO()
    pil_img.save(buffer, 'JPEG', quality=quality)
    buffer.seek(0)
    
    # Reopen resaved image
    resaved_pil = Image.open(buffer)
    resaved_np = np.array(resaved_pil)
    
    # Compute absolute difference
    diff = np.abs(image_rgb.astype(np.float32) - resaved_np.astype(np.float32))
    
    # Scale difference
    diff_scaled = np.clip(diff * multiplier, 0, 255).astype(np.uint8)
    
    # Convert to grayscale difference for analysis
    diff_gray = cv2.cvtColor(diff_scaled, cv2.COLOR_RGB2GRAY)
    
    # Compute regional statistics using block grid (e.g., 16x16 or 32x32 tiles)
    h, w = diff_gray.shape
    tile_size = max(16, min(h, w) // 20)
    
    block_means = []
    suspicious_boxes = []
    
    for y in range(0, h - tile_size, tile_size):
        for x in range(0, w - tile_size, tile_size):
            tile = diff_gray[y:y+tile_size, x:x+tile_size]
            mean_val = float(np.mean(tile))
            std_val = float(np.std(tile))
            block_means.append(mean_val)
    
    overall_mean = float(np.mean(diff_gray))
    overall_std = float(np.std(diff_gray))
    max_error = float(np.max(diff_gray))
    
    # Threshold for suspicious blocks (patches with error significantly higher than image baseline)
    threshold = overall_mean + (2.2 * overall_std) if overall_std > 2 else overall_mean + 15
    
    for y in range(0, h - tile_size, tile_size):
        for x in range(0, w - tile_size, tile_size):
            tile = diff_gray[y:y+tile_size, x:x+tile_size]
            mean_val = float(np.mean(tile))
            if mean_val > threshold and mean_val > 25:
                suspicious_boxes.append({
                    "x": int(x),
                    "y": int(y),
                    "w": int(tile_size),
                    "h": int(tile_size),
                    "error_level": round(mean_val, 2)
                })
    
    # Merge overlapping / adjacent boxes
    merged_boxes = []
    if suspicious_boxes:
        # Group nearby tiles
        mask = np.zeros((h, w), dtype=np.uint8)
        for b in suspicious_boxes:
            mask[b["y"]:b["y"]+b["h"], b["x"]:b["x"]+b["w"]] = 255
        
        # Dilate to connect contiguous regions
        kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (tile_size, tile_size))
        dilated = cv2.dilate(mask, kernel)
        contours, _ = cv2.findContours(dilated, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        
        for cnt in contours:
            x, y, bw, bh = cv2.boundingRect(cnt)
            if bw * bh > (tile_size * tile_size * 1.2):
                merged_boxes.append({
                    "x": int(x),
                    "y": int(y),
                    "width": int(bw),
                    "height": int(bh),
                    "confidence": round(min(100.0, float(np.mean(diff_gray[y:y+bh, x:x+bw])) * 2.5), 1)
                })

    # Colorize heatmap for display
    heatmap_colored = cv2.applyColorMap(diff_gray, cv2.COLORMAP_JET)
    
    # Overlay heatmap with semi-transparent blend onto original
    blend = cv2.addWeighted(image_np, 0.45, heatmap_colored, 0.55, 0)
    
    # Draw bounding boxes on blend
    for b in merged_boxes:
        cv2.rectangle(blend, (b["x"], b["y"]), (b["x"] + b["width"], b["y"] + b["height"]), (0, 0, 255), 2)
        cv2.putText(blend, f"Tamper Risk {b['confidence']}%", (b["x"], max(15, b["y"] - 6)),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.45, (0, 0, 255), 1, cv2.LINE_AA)

    # Calculate overall ELA score (0 - 100)
    # Higher anomaly ratio + higher std deviation indicates uneven compression tampering
    anomaly_ratio = len(suspicious_boxes) / max(1, len(block_means))
    ela_score = min(100.0, (anomaly_ratio * 140.0) + (overall_std * 1.8))
    
    # Encode images to base64
    _, buf_heatmap = cv2.imencode('.jpg', heatmap_colored)
    _, buf_blend = cv2.imencode('.jpg', blend)
    
    heatmap_b64 = "data:image/jpeg;base64," + base64.b64encode(buf_heatmap).decode('utf-8')
    blend_b64 = "data:image/jpeg;base64," + base64.b64encode(buf_blend).decode('utf-8')
    
    return {
        "score": round(ela_score, 1),
        "mean_error": round(overall_mean, 2),
        "std_error": round(overall_std, 2),
        "max_error": round(max_error, 2),
        "suspicious_regions_count": len(merged_boxes),
        "suspicious_boxes": merged_boxes,
        "heatmap_image": heatmap_b64,
        "overlay_image": blend_b64,
        "verdict": "FLAGGED" if ela_score > 40 else ("SUSPICIOUS" if ela_score > 25 else "PASSED")
    }
