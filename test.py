from vertexai.generative_models import GenerativeModel
import vertexai

vertexai.init(project="careful-century-453110-s8", location="us-central1")
try:
    model = GenerativeModel("gemini-1.5-flash")
    print("Model loaded successfully.")
except Exception as e:
    print(f"Failed to load model: {e}")
    exit(1)