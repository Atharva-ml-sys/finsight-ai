"""
FinSight AI - File Parser Service
Extracts clean text/data from uploaded files so the agents receive
ready-to-analyze input.
  - PDF   -> text + tables (pdfplumber)
  - CSV   -> structured table text (pandas)
  - Excel -> structured table text (pandas + openpyxl)
"""

import pandas as pd
import pdfplumber


# ---------------- PDF ----------------
def parse_pdf(file_path: str) -> str:
    """Extracts text and tables from a PDF file."""
    extracted_parts = []

    with pdfplumber.open(file_path) as pdf:
        for page_num, page in enumerate(pdf.pages, start=1):
            text = page.extract_text()
            if text:
                extracted_parts.append(f"--- Page {page_num} ---\n{text}")

            tables = page.extract_tables()
            for t_index, table in enumerate(tables, start=1):
                table_str = _format_table(table)
                if table_str:
                    extracted_parts.append(
                        f"--- Page {page_num}, Table {t_index} ---\n{table_str}"
                    )

    if not extracted_parts:
        return "No extractable text or tables found in the PDF."

    return "\n\n".join(extracted_parts)


def _format_table(table: list) -> str:
    """Turns a raw extracted PDF table (list of rows) into pipe-separated text."""
    rows = []
    for row in table:
        cleaned = [(cell if cell is not None else "").strip() for cell in row]
        rows.append(" | ".join(cleaned))
    return "\n".join(rows)


# ---------------- CSV ----------------
def parse_csv(file_path: str) -> str:
    """
    Reads a CSV file into a clean text table for the Data Agent.

    Returns a readable representation: column names, the data rows, and a
    short summary of basic stats so the agent has helpful context.
    """
    df = pd.read_csv(file_path)
    return _dataframe_to_text(df)


# ---------------- Excel ----------------
def parse_excel(file_path: str) -> str:
    """
    Reads an Excel file (.xlsx). If it has multiple sheets, all sheets are
    included, each labeled with its sheet name.
    """
    # sheet_name=None reads ALL sheets into a dict {name: dataframe}
    sheets = pd.read_excel(file_path, sheet_name=None)

    parts = []
    for sheet_name, df in sheets.items():
        parts.append(f"--- Sheet: {sheet_name} ---\n{_dataframe_to_text(df)}")
    return "\n\n".join(parts)


# ---------------- Shared helper ----------------
def _dataframe_to_text(df: pd.DataFrame) -> str:
    """
    Converts a pandas DataFrame into clean, agent-friendly text:
    the full table (pipe-separated) plus basic numeric stats.
    """
    if df.empty:
        return "The file contains no data rows."

    # 1. The table itself, as readable text
    table_text = df.to_string(index=False)

    # 2. Basic numeric summary (helps the agent without it doing the math wrong)
    numeric_cols = df.select_dtypes(include="number")
    summary_text = ""
    if not numeric_cols.empty:
        stats = numeric_cols.describe().to_string()
        summary_text = f"\n\nNumeric column summary:\n{stats}"

    rows, cols = df.shape
    header = f"Table with {rows} rows and {cols} columns. Columns: {', '.join(df.columns.astype(str))}"

    return f"{header}\n\n{table_text}{summary_text}"