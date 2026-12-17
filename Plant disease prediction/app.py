from flask import Flask, render_template, request, jsonify
from PIL import Image, UnidentifiedImageError
from transformers import pipeline
import io

app = Flask(__name__)

# Load the pretrained plant disease model.
# The first run downloads the model and may take some time.
print("Loading PlantCare AI model...")

import torch
from transformers import AutoModelForImageClassification
from torchvision import transforms

model = AutoModelForImageClassification.from_pretrained(
    "yanami3/agri-plant-disease-resnet50"
)
model.eval()

preprocess = transforms.Compose([
    transforms.Resize(256),
    transforms.CenterCrop(224),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406],
                         std=[0.229, 0.224, 0.225]),
])

def classifier(image, top_k=5):
    x = preprocess(image.convert("RGB")).unsqueeze(0)
    with torch.no_grad():
        probs = torch.softmax(model(x).logits, dim=-1)[0]
    scores, idxs = probs.topk(min(top_k, len(probs)))
    return [
        {"label": model.config.id2label[i.item()], "score": s.item()}
        for s, i in zip(scores, idxs)
    ]

print("PlantCare AI model loaded successfully!")


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/predict", methods=["POST"])
def predict():
    if "image" not in request.files:
        return jsonify({"error": "Please upload a leaf image."}), 400

    uploaded_file = request.files["image"]

    if not uploaded_file.filename:
        return jsonify({"error": "No image selected."}), 400

    try:
        image = Image.open(
            io.BytesIO(uploaded_file.read())
        ).convert("RGB")

        predictions = classifier(image, top_k=3)

        best = predictions[0]

        return jsonify({
            "success": True,
            "disease": best["label"].replace("_", " "),
            "confidence": round(best["score"] * 100, 2),
            "alternatives": [
                {
                    "disease": item["label"].replace("_", " "),
                    "confidence": round(item["score"] * 100, 2)
                }
                for item in predictions[1:]
            ]
        })

    except (UnidentifiedImageError, OSError):
        return jsonify({"error": "Please upload a valid image."}), 400

    except Exception as error:
        app.logger.exception("Prediction failed")
        return jsonify({
            "error": "Prediction failed. Check the VS Code terminal."
        }), 500


if __name__ == "__main__":
    app.run(debug=True)