from PIL import Image, ExifTags
import io
import re

SUSPICIOUS_SOFTWARE_KEYWORDS = [
    "photoshop", "adobe", "gimp", "canva", "figma", "pixelmator",
    "paint.net", "pixlr", "sejda", "coreldraw", "illustrator",
    "snapseed", "lightroom", "affinity", "facetune", "picsart",
    "kแก้ไข", "photoscape"
]

def analyze_metadata(image_bytes: bytes) -> dict:
    """
    Inspects image metadata and EXIF headers for traces of digital manipulation,
    editing software signatures, and timestamp discrepancies.
    """
    findings = []
    metadata = {}
    software_found = []
    score = 0
    
    try:
        pil_img = Image.open(io.BytesIO(image_bytes))
        raw_info = pil_img.info or {}
        
        # Check raw text chunks / PNG text or JPEG app segments
        for key, val in raw_info.items():
            if isinstance(val, (str, bytes)):
                val_str = str(val).lower()
                metadata[str(key)] = str(val)[:120]
                for sw in SUSPICIOUS_SOFTWARE_KEYWORDS:
                    if sw in val_str and sw not in software_found:
                        software_found.append(sw)
                        findings.append(f"Detected photo-editing software signature in '{key}': {sw.title()}")
                        score += 35
                        
        # Extract EXIF tags
        exif_data = pil_img._getexif() if hasattr(pil_img, '_getexif') and callable(pil_img._getexif) else None
        if exif_data:
            for tag_id, value in exif_data.items():
                tag_name = ExifTags.TAGS.get(tag_id, str(tag_id))
                metadata[tag_name] = str(value)[:120]
                
                # Check Software tag
                if tag_name.lower() in ["software", "processingsoftware", "imageuniqueid"]:
                    val_lower = str(value).lower()
                    for sw in SUSPICIOUS_SOFTWARE_KEYWORDS:
                        if sw in val_lower and sw not in software_found:
                            software_found.append(sw)
                            findings.append(f"EXIF Software tag contains: {sw.title()}")
                            score += 40
                            
                # Check Maker / Camera Model
                if tag_name.lower() in ["make", "model", "artist", "usercomment"]:
                    val_lower = str(value).lower()
                    for sw in SUSPICIOUS_SOFTWARE_KEYWORDS:
                        if sw in val_lower and sw not in software_found:
                            software_found.append(sw)
                            findings.append(f"Suspicious signature in EXIF {tag_name}: {sw.title()}")
                            score += 30

        # Check for presence of Camera Hardware tags
        has_camera_tags = any(k.lower() in ["focallength", "exposuretime", "fnumber", "isospeedratings"] for k in metadata.keys())
        has_camera_make = any(k.lower() in ["make", "model"] for k in metadata.keys())
        
        if not exif_data:
            findings.append("Image has stripped or absent EXIF metadata (typical of web downloads or export tools).")
            score += 10
        elif not has_camera_tags and not has_camera_make:
            findings.append("Missing camera hardware exposure parameters in EXIF.")
            score += 5

    except Exception as e:
        findings.append(f"Metadata parsing error: {str(e)}")

    risk_score = min(100, score)
    
    return {
        "score": risk_score,
        "editing_software_detected": len(software_found) > 0,
        "software_list": software_found,
        "findings": findings,
        "raw_metadata": metadata,
        "verdict": "FLAGGED" if risk_score > 30 else ("SUSPICIOUS" if risk_score > 15 else "PASSED")
    }
