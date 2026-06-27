"""
Quick helper to generate a sample financial chart for testing the Vision Agent.
Creates a revenue bar chart + profit line as a PNG.
"""

import matplotlib.pyplot as plt

quarters = ["Q1 2025", "Q2 2025", "Q3 2025", "Q4 2025"]
revenue = [4200, 4600, 5200, 5800]      # USD millions
profit = [820, 910, 1100, 1250]         # USD millions

fig, ax1 = plt.subplots(figsize=(9, 5))

# Revenue as bars
ax1.bar(quarters, revenue, color="#1499c4", alpha=0.8, label="Revenue")
ax1.set_xlabel("Quarter")
ax1.set_ylabel("Revenue (USD millions)", color="#1499c4")
ax1.tick_params(axis="y", labelcolor="#1499c4")

# Profit as a line on a second axis
ax2 = ax1.twinx()
ax2.plot(quarters, profit, color="#e8590c", marker="o", linewidth=2.5, label="Net Profit")
ax2.set_ylabel("Net Profit (USD millions)", color="#e8590c")
ax2.tick_params(axis="y", labelcolor="#e8590c")

plt.title("Acme Corp - 2025 Quarterly Revenue & Net Profit")
fig.tight_layout()
plt.savefig("test_chart.png", dpi=120)
print("✅ Saved test_chart.png in the backend folder")