from Backend.services.prediction_service import predict_study_plan

result = predict_study_plan([5, 2, 7, 1])

print("PREDICTION RESULT:", result)