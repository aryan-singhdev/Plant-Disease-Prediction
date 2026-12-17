const imageInput = document.getElementById("leaf-image");
const previewContainer = document.getElementById("preview-container");
const imagePreview = document.getElementById("image-preview");
const fileName = document.getElementById("file-name");
const analyzeButton = document.getElementById("analyze-button");
const message = document.getElementById("message");

const predictionResult = document.getElementById("prediction-result");
const predictedDisease = document.getElementById("predicted-disease");
const predictionConfidence = document.getElementById("prediction-confidence");
const alternativePredictions = document.getElementById("alternative-predictions");

imageInput.addEventListener("change", () => {
    const file = imageInput.files[0];

    predictionResult.hidden = true;
    alternativePredictions.replaceChildren();

    if (!file) {
        previewContainer.hidden = true;
        analyzeButton.disabled = true;
        message.textContent = "Please select a plant leaf image.";
        return;
    }

    if (!file.type.startsWith("image/")) {
        imageInput.value = "";
        previewContainer.hidden = true;
        analyzeButton.disabled = true;
        message.textContent = "Please choose a valid image file.";
        return;
    }

    if (file.size > 5 * 1024 * 1024) {
        imageInput.value = "";
        previewContainer.hidden = true;
        analyzeButton.disabled = true;
        message.textContent = "Please select an image smaller than 5 MB.";
        return;
    }

    imagePreview.src = URL.createObjectURL(file);
    fileName.textContent = file.name;
    previewContainer.hidden = false;
    analyzeButton.disabled = false;
    message.textContent = "Image ready. Click Analyze Plant.";
});

analyzeButton.addEventListener("click", async () => {
    const file = imageInput.files[0];

    if (!file) {
        message.textContent = "Please select a plant leaf image first.";
        return;
    }

    const formData = new FormData();
    formData.append("image", file);

    analyzeButton.disabled = true;
    predictionResult.hidden = true;
  if (message) {  
    message.textContent = "Analyzing your image. Please wait...";
   }
    try {
        const response = await fetch("/predict", {
            method: "POST",
            body: formData
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.error || "Prediction failed.");
        }

        predictedDisease.textContent =
            "Predicted condition: " + data.disease;

        predictionConfidence.textContent =
            "Model confidence: " + data.confidence + "%";

        alternativePredictions.replaceChildren();

        if (data.alternatives && data.alternatives.length > 0) {
            const heading = document.createElement("h4");
            heading.textContent = "Other possible classifications";
            alternativePredictions.appendChild(heading);

            data.alternatives.forEach(item => {
                const line = document.createElement("p");
                line.textContent =
                    item.disease + " — " + item.confidence + "%";
                alternativePredictions.appendChild(line);
            });
        }

        predictionResult.hidden = false;
        message.textContent = "Analysis complete.";

    } catch (error) {
        message.textContent = error.message;
    } finally {
        analyzeButton.disabled = false;
    }
});