"""Quick helper to generate a sample financial CSV for testing the parser."""

import pandas as pd

data = {
    "Quarter": ["Q1 2025", "Q2 2025", "Q3 2025", "Q4 2025"],
    "Revenue": [4200, 4600, 5200, 5800],
    "Net_Profit": [820, 910, 1100, 1250],
    "Operating_Expenses": [2800, 3000, 3300, 3600],
    "Employees": [12000, 12500, 13200, 14000],
}

df = pd.DataFrame(data)
df.to_csv("test_financials.csv", index=False)
print("✅ Saved test_financials.csv in the backend folder")