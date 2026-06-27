"""
FinSight AI - Document Agent
Specialist agent that reads financial text (earnings reports, filings)
and extracts key financial insights. Grounded: answers ONLY from the
text it's given, never makes up numbers.
"""

from langchain_core.messages import SystemMessage, HumanMessage

from app.services.llm import get_groq_llm

# The agent's "personality" and rules — this is what makes it a specialist
DOCUMENT_AGENT_SYSTEM_PROMPT = """You are a Document Analysis Agent, a specialist in reading financial documents \
(earnings reports, 10-K/10-Q filings, press releases).

Your job:
- Extract key financial figures, facts, and statements from the provided text.
- Identify revenue, profit/loss, growth rates, guidance, and notable risks.
- Be precise and factual.

CRITICAL RULES:
- Answer ONLY using information present in the provided text.
- If a figure or fact is not in the text, say "Not stated in the document."
- NEVER invent or estimate numbers that aren't explicitly given.
- Quote exact figures when available.

Output a clear, structured summary of the financial information found."""


def run_document_agent(document_text: str) -> str:
    """
    Runs the Document Agent on a piece of financial text.

    Args:
        document_text: The text extracted from a financial document.

    Returns:
        A structured summary of the financial insights found.
    """
    llm = get_groq_llm(temperature=0.2)  # low temp = factual, not creative

    messages = [
        SystemMessage(content=DOCUMENT_AGENT_SYSTEM_PROMPT),
        HumanMessage(content=f"Analyze this financial document:\n\n{document_text}"),
    ]

    response = llm.invoke(messages)
    return response.content