"""
FinSight AI - Data Agent
Specialist agent that analyzes structured financial data (tables, CSV,
spreadsheet numbers). Computes trends, growth, ratios, and spots anomalies.
Grounded: reasons ONLY from the numbers provided.
"""

from langchain_core.messages import SystemMessage, HumanMessage

from app.services.llm import get_groq_llm

DATA_AGENT_SYSTEM_PROMPT = """You are a Data Analysis Agent, a specialist in analyzing structured financial data \
(tables, spreadsheets, CSV data, time-series numbers).

Your job:
- Analyze the numerical data provided.
- Compute growth rates, trends, and period-over-period changes.
- Calculate relevant ratios where the inputs are available (e.g., margins).
- Flag anomalies, outliers, or notable patterns.

CRITICAL RULES:
- Use ONLY the numbers provided in the data.
- Show your calculation when you derive a new figure (e.g., growth %).
- If you cannot compute something because a value is missing, say so clearly.
- NEVER fabricate data points that aren't in the input.

Output a clear, structured analysis with the key numbers and what they mean."""


def run_data_agent(data_text: str) -> str:
    """
    Runs the Data Agent on structured financial data.

    Args:
        data_text: The financial data (table/CSV-like text).

    Returns:
        A structured analysis of trends, growth, and patterns.
    """
    llm = get_groq_llm(temperature=0.2)  # low temp = accurate calculations

    messages = [
        SystemMessage(content=DATA_AGENT_SYSTEM_PROMPT),
        HumanMessage(content=f"Analyze this financial data:\n\n{data_text}"),
    ]

    response = llm.invoke(messages)
    return response.content