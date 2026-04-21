from Backend.ml.model_loader import load_model

model = load_model()

print("MODEL LOADED:", model is not None)
print("MODEL TYPE:", type(model))