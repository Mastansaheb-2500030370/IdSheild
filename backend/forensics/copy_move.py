import base64
import numpy as np
import cv2

def detect_copy_move(image_np: np.ndarray, min_spatial_dist: float = 60.0) -> dict:
    """
    Detects copy-move forgery where a 2D graphic patch (seal, photo element, watermark)
    is duplicated elsewhere in the document. Excludes repetitive 1D text rows.
    """
    if len(image_np.shape) == 3:
        gray = cv2.cvtColor(image_np, cv2.COLOR_BGR2GRAY)
    else:
        gray = image_np.copy()
        
    h, w = gray.shape
    
    # Exclude the bottom MRZ text band from copy-move matching to prevent '<' glyph matches
    mask = np.ones((h, w), dtype=np.uint8) * 255
    mask[int(h * 0.75):, :] = 0
    
    orb = cv2.ORB_create(nfeatures=1000, scaleFactor=1.2, nlevels=4, edgeThreshold=30)
    keypoints, descriptors = orb.detectAndCompute(gray, mask)
    
    cloned_pairs = []
    annotated = image_np.copy()
    
    if descriptors is not None and len(descriptors) > 25:
        bf = cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=False)
        matches = bf.knnMatch(descriptors, descriptors, k=3)
        
        for m_list in matches:
            if len(m_list) >= 2:
                for match in m_list[1:]:
                    if match.distance < 14:  # High descriptor match
                        pt1 = keypoints[match.queryIdx].pt
                        pt2 = keypoints[match.trainIdx].pt
                        
                        dist = np.sqrt((pt1[0] - pt2[0])**2 + (pt1[1] - pt2[1])**2)
                        if dist > min_spatial_dist:
                            dx = pt2[0] - pt1[0]
                            dy = pt2[1] - pt1[1]
                            # Only consider matches with non-trivial vertical/diagonal shifts (not just 1 line of text)
                            if abs(dy) > 20:
                                cloned_pairs.append({
                                    "pt1": (int(pt1[0]), int(pt1[1])),
                                    "pt2": (int(pt2[0]), int(pt2[1])),
                                    "dx": dx,
                                    "dy": dy,
                                    "distance": round(float(dist), 1)
                                })
                            
    # Cluster displacement vectors
    vector_clusters = {}
    bin_size = 20.0
    
    for p in cloned_pairs:
        vx, vy = p["dx"], p["dy"]
        if vx < 0 or (vx == 0 and vy < 0):
            vx, vy = -vx, -vy
        bin_key = (round(vx / bin_size) * bin_size, round(vy / bin_size) * bin_size)
        if bin_key not in vector_clusters:
            vector_clusters[bin_key] = []
        vector_clusters[bin_key].append(p)
        
    # Check spatial 2D dispersion of each cluster
    valid_clusters = []
    for pairs in vector_clusters.values():
        if len(pairs) >= 6:
            # Measure bounding box of points in cluster to ensure it's a 2D patch
            xs = [p["pt1"][0] for p in pairs] + [p["pt2"][0] for p in pairs]
            ys = [p["pt1"][1] for p in pairs] + [p["pt2"][1] for p in pairs]
            span_x = max(xs) - min(xs)
            span_y = max(ys) - min(ys)
            if span_x > 25 and span_y > 25:
                valid_clusters.append(pairs)
                
    highlighted_pairs = []
    for cluster in valid_clusters:
        for p in cluster:
            highlighted_pairs.append(p)
            cv2.circle(annotated, p["pt1"], 4, (0, 0, 255), -1)
            cv2.circle(annotated, p["pt2"], 4, (255, 0, 0), -1)
            cv2.line(annotated, p["pt1"], p["pt2"], (0, 255, 255), 1, cv2.LINE_AA)
            
    cluster_count = len(valid_clusters)
    score = min(100.0, cluster_count * 45.0 + len(highlighted_pairs) * 2.0) if cluster_count > 0 else 0.0
    
    _, buf_ann = cv2.imencode('.jpg', annotated)
    annotated_b64 = "data:image/jpeg;base64," + base64.b64encode(buf_ann).decode('utf-8')
    
    return {
        "score": round(score, 1),
        "cloned_clusters_count": cluster_count,
        "matched_keypoints_count": len(highlighted_pairs),
        "visualization_image": annotated_b64,
        "verdict": "FLAGGED" if score > 35 else ("SUSPICIOUS" if score > 15 else "PASSED")
    }
