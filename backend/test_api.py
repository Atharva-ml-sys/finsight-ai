"""
Test the /analyze upload endpoint exactly like a real frontend would.
Sends files via HTTP POST and prints the report that comes back.
Make sure the server is running (uvicorn app.main:app --reload) first.
"""

import requests

API_URL = "http://127.0.0.1:8000/analyze"

# Change this list to test different files (must exist in the backend folder)
FILES_TO_SEND = [
    "test_financials.csv",   # CSV  -> Data Agent
    "alphabet_q4.pdf",       # PDF  -> Document Agent
    "test_chart.png",        # image -> Vision Agent
]

# Build the multipart upload payload
files_payload = [
    ("files", (name, open(name, "rb")))
    for name in FILES_TO_SEND
]

print(f"Uploading {len(FILES_TO_SEND)} file(s) to {API_URL} ...")
print("(this runs the full multi-agent pipeline — may take a bit)\n")

response = requests.post(API_URL, files=files_payload)

print("Status code:", response.status_code)
print("=" * 60)

if response.status_code == 200:
    data = response.json()
    print("Processed files:")
    for f in data.get("processed_files", []):
        print("  -", f)
    print("=" * 60)
    print("REPORT:\n")
    print(data.get("report", "(no report)"))
else:
    print("Error response:")
    print(response.text)

print("=" * 60)
print("✅ Done")