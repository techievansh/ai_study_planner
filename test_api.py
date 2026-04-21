import requests

url = "http://127.0.0.1:5000/predict"
data = {"features": [5, 2, 7, 1]}

try:
	response = requests.post(url, json=data)
	print("STATUS:", response.status_code)
	print("RESPONSE:", response.json())
except requests.exceptions.ConnectionError:
	print("ERROR: Could not connect to the server")
except requests.exceptions.RequestException as e:
	print(f"ERROR: {e}")