import json
import math
from pathlib import Path
import cv2
from flask import Flask, jsonify, request
import numpy as np

try:
    from deepface import DeepFace

    DEEPFACE_AVAILABLE = True
except ImportError:
    DEEPFACE_AVAILABLE = False


app = Flask(__name__)

BASE_DIR = Path(__file__).resolve().parent
PROTOTXT_PATH = BASE_DIR / "models" / "deploy.prototxt"
MODEL_PATH = BASE_DIR / "models" / "res10_300x300_ssd_iter_140000.caffemodel"

FACE_MATCH_THRESHOLD = 0.65
EMBEDDING_MODEL = "Facenet512"
ANTI_SPOOFING_ENABLED = True

face_net = None
if PROTOTXT_PATH.exists() and MODEL_PATH.exists():
    face_net = cv2.dnn.readNetFromCaffe(str(PROTOTXT_PATH), str(MODEL_PATH))


def detect_faces_dnn(image: np.ndarray, min_confidence: float = 0.5):
    assert face_net is not None
    h, w = image.shape[:2]
    blob = cv2.dnn.blobFromImage(
        cv2.resize(image, (300, 300)),
        1.0,
        (300, 300),
        (104.0, 177.0, 123.0),
    )
    face_net.setInput(blob)
    detections = face_net.forward()

    faces = []
    for i in range(detections.shape[2]):
        conf = float(detections[0, 0, i, 2])
        if conf >= min_confidence:
            box = detections[0, 0, i, 3:7] * np.array([w, h, w, h])
            x1, y1, x2, y2 = box.astype(int)
            x1 = max(0, int(x1))
            y1 = max(0, int(y1))
            x2 = min(w, int(x2))
            y2 = min(h, int(y2))
            if x2 > x1 and y2 > y1:
                faces.append(
                    {
                        "confidence": round(conf, 4),
                        "box": {"x1": x1, "y1": y1, "x2": x2, "y2": y2},
                    }
                )
    return faces


def check_face_liveness(face_crop: np.ndarray):
    """Returns (is_live: bool, error_message: str | None)."""
    if not ANTI_SPOOFING_ENABLED:
        return True, None

    try:
        extracted = DeepFace.extract_faces(
            img_path=face_crop,
            detector_backend="skip",
            enforce_detection=False,
            anti_spoofing=True,
        )
    except ValueError as exc:
        msg = str(exc)
        if "spoof" in msg.lower():
            return False, "Spoof detected: please use a live face rather than a screen or photo"
        return False, f"Liveness check failed: {msg}"
    except Exception as exc:
        return False, f"Liveness check error: {exc}"

    if not extracted:
        return False, "Liveness check returned no face region"

    first_face = extracted[0]
    if first_face.get("is_real") is not True:
        return False, "Spoof detected: please use a live face rather than a screen or photo"

    return True, None


def extract_face_embedding(img_bgr: np.ndarray):
    if face_net is None:
        return None, "Face detection DNN model is not loaded on AI service", False

    if not DEEPFACE_AVAILABLE:
        return None, "DeepFace is not installed. Run: pip install deepface tf-keras", False

    faces = detect_faces_dnn(img_bgr, min_confidence=0.5)
    if not faces:
        return None, "No face detected in image", False

    best_face = max(faces, key=lambda f: f["confidence"])
    box = best_face["box"]
    face_crop = img_bgr[box["y1"] : box["y2"], box["x1"] : box["x2"]]
    if face_crop.size == 0:
        return None, "Invalid face crop dimensions", False

    is_live, spoof_err = check_face_liveness(face_crop)
    if not is_live:
        return None, spoof_err or "Spoof detected", True

    try:
        reps = DeepFace.represent(
            img_path=face_crop,
            model_name=EMBEDDING_MODEL,
            detector_backend="skip",
            enforce_detection=False,
        )
    except Exception as exc:
        return None, f"Failed to extract face embedding: {exc}", False

    if not reps or "embedding" not in reps[0]:
        return None, "Empty embedding returned by model", False

    raw_vec = [float(v) for v in reps[0]["embedding"]]
    norm = math.sqrt(sum(v * v for v in raw_vec))
    if norm == 0.0:
        return None, "Zero-norm embedding vector", False

    normalized = [round(v / norm, 6) for v in raw_vec]
    return {
        "embedding": normalized,
        "detectionConfidence": best_face["confidence"],
        "isReal": True,
    }, None, False


def cosine_similarity(vec_a, vec_b):
    if not vec_a or not vec_b or len(vec_a) != len(vec_b):
        return 0.0
    dot = sum(float(a) * float(b) for a, b in zip(vec_a, vec_b))
    norm_a = math.sqrt(sum(float(a) * float(a) for a in vec_a))
    norm_b = math.sqrt(sum(float(b) * float(b) for b in vec_b))
    if norm_a == 0.0 or norm_b == 0.0:
        return 0.0
    return max(0.0, min(1.0, dot / (norm_a * norm_b)))


def decode_uploaded_image(field_name: str = "image"):
    if field_name not in request.files:
        return None, (
            jsonify({"status": "error", "message": "No image file provided"}),
            400,
        )

    file_bytes = np.frombuffer(request.files[field_name].read(), np.uint8)
    image = cv2.imdecode(file_bytes, cv2.IMREAD_COLOR)
    if image is None:
        return None, (
            jsonify({"status": "error", "message": "Invalid image file"}),
            400,
        )

    return image, None


@app.get("/health")
def health():
    return jsonify(
        {
            "status": "ok",
            "service": "biologix-ai-service",
            "dnnModelLoaded": face_net is not None,
            "deepfaceAvailable": DEEPFACE_AVAILABLE,
            "embeddingModel": EMBEDDING_MODEL,
            "antiSpoofingEnabled": ANTI_SPOOFING_ENABLED,
        }
    )


@app.post("/verify-face")
def verify_face():
    image, err = decode_uploaded_image("image")
    if err is not None:
        return err

    if face_net is None:
        return (
            jsonify(
                {
                    "status": "error",
                    "message": "Face detection DNN model is not loaded on AI service",
                }
            ),
            503,
        )

    height, width, _ = image.shape
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    brightness = float(np.mean(gray))
    sharpness = float(cv2.Laplacian(gray, cv2.CV_64F).var())

    faces = detect_faces_dnn(image, min_confidence=0.5)
    if not faces:
        return (
            jsonify(
                {
                    "status": "error",
                    "faceDetected": False,
                    "facesCount": 0,
                    "confidenceScore": 0.0,
                    "suggestedStatus": "REJECTED",
                    "message": "No face detected in image",
                }
            ),
            422,
        )

    best_face = max(faces, key=lambda f: f["confidence"])
    box = best_face["box"]
    face_crop = image[box["y1"] : box["y2"], box["x1"] : box["x2"]]
    is_live, spoof_err = check_face_liveness(face_crop)
    if not is_live:
        return (
            jsonify(
                {
                    "status": "error",
                    "faceDetected": True,
                    "isReal": False,
                    "confidenceScore": 0.0,
                    "suggestedStatus": "REJECTED",
                    "message": spoof_err or "Spoof detected",
                }
            ),
            422,
        )

    best_conf = best_face["confidence"]
    confidence_score = round(best_conf, 2)
    suggested_status = "VERIFIED" if confidence_score >= 0.75 else "REVIEW"

    return jsonify(
        {
            "status": "ok",
            "detector": "opencv-dnn-ssd",
            "faceDetected": True,
            "isReal": True,
            "facesCount": len(faces),
            "faces": faces,
            "dimensions": {"width": int(width), "height": int(height)},
            "brightness": round(brightness, 1),
            "sharpness": round(sharpness, 1),
            "confidenceScore": confidence_score,
            "suggestedStatus": suggested_status,
        }
    )


@app.post("/extract-embedding")
def extract_embedding_route():
    img_bgr, err = decode_uploaded_image("image")
    if err is not None:
        return err

    if face_net is None:
        return (
            jsonify(
                {
                    "status": "error",
                    "message": "Face detection DNN model is not loaded on AI service",
                }
            ),
            503,
        )

    result, extract_err, is_spoof = extract_face_embedding(img_bgr)
    if extract_err is not None:
        status_code = 422 if ("No face detected" in extract_err or is_spoof) else 500
        return (
            jsonify(
                {
                    "status": "error",
                    "isReal": False if is_spoof else None,
                    "message": extract_err,
                }
            ),
            status_code,
        )

    return jsonify(
        {
            "status": "ok",
            "isReal": True,
            "embedding": result["embedding"],
            "detectionConfidence": result["detectionConfidence"],
        }
    )


@app.post("/match-face")
def match_face_route():
    img_bgr, err = decode_uploaded_image("image")
    if err is not None:
        return err

    if face_net is None:
        return (
            jsonify(
                {
                    "status": "error",
                    "message": "Face detection DNN model is not loaded on AI service",
                }
            ),
            503,
        )

    ref_raw = request.form.get("referenceEmbedding")
    if not ref_raw:
        return (
            jsonify({"status": "error", "message": "referenceEmbedding is required"}),
            400,
        )

    try:
        ref_embedding = json.loads(ref_raw)
    except Exception:
        return (
            jsonify(
                {"status": "error", "message": "invalid referenceEmbedding JSON"}
            ),
            400,
        )

    current, extract_err, is_spoof = extract_face_embedding(img_bgr)
    if extract_err is not None:
        is_no_face = "No face detected" in extract_err
        return (
            jsonify(
                {
                    "status": "error",
                    "faceDetected": not is_no_face,
                    "isReal": False if is_spoof else None,
                    "matched": False,
                    "similarityScore": 0.0,
                    "suggestedStatus": "REJECTED",
                    "message": extract_err,
                }
            ),
            422 if (is_no_face or is_spoof) else 500,
        )

    similarity = cosine_similarity(current["embedding"], ref_embedding)
    matched = similarity >= FACE_MATCH_THRESHOLD

    return jsonify(
        {
            "status": "ok",
            "faceDetected": True,
            "isReal": True,
            "matched": matched,
            "similarityScore": round(similarity, 4),
            "detectionConfidence": current["detectionConfidence"],
            "suggestedStatus": "VERIFIED" if matched else "FLAGGED",
        }
    )


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5001, debug=True)