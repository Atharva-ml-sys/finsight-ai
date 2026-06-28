"""
Quick helper to generate a sample earnings-report PDF for testing the parser.
Creates a realistic financial document with text + a data table.
"""

from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet

doc = SimpleDocTemplate("test_earnings.pdf", pagesize=letter)
styles = getSampleStyleSheet()
elements = []

# Title
elements.append(Paragraph("Acme Corp - Q4 2025 Earnings Report", styles["Title"]))
elements.append(Spacer(1, 0.3 * inch))

# Narrative paragraphs
narrative = [
    "Acme Corporation today announced financial results for the fourth quarter "
    "of fiscal year 2025. Revenue for Q4 2025 reached $5.8 billion, representing "
    "an increase of 11.5% compared to the prior quarter.",

    "Net income for the quarter was $1.25 billion, up from $1.10 billion in Q3 2025. "
    "Full-year 2025 revenue totaled $19.8 billion, with full-year net income of "
    "$4.08 billion.",

    "Management raised full-year 2026 revenue guidance to $24 billion. The company "
    "noted ongoing supply chain risks in the Asia-Pacific region as a key concern "
    "for the coming year.",
]
for para in narrative:
    elements.append(Paragraph(para, styles["Normal"]))
    elements.append(Spacer(1, 0.15 * inch))

elements.append(Spacer(1, 0.2 * inch))
elements.append(Paragraph("Quarterly Breakdown (USD millions)", styles["Heading2"]))
elements.append(Spacer(1, 0.1 * inch))

# Data table
table_data = [
    ["Quarter", "Revenue", "Net Profit"],
    ["Q1 2025", "4200", "820"],
    ["Q2 2025", "4600", "910"],
    ["Q3 2025", "5200", "1100"],
    ["Q4 2025", "5800", "1250"],
]
table = Table(table_data, colWidths=[1.5 * inch, 1.5 * inch, 1.5 * inch])
table.setStyle(TableStyle([
    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#11324f")),
    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
    ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
    ("ALIGN", (1, 0), (-1, -1), "CENTER"),
    ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f0f4f8")]),
]))
elements.append(table)

doc.build(elements)
print("✅ Saved test_earnings.pdf in the backend folder")