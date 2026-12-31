"""
FinSight AI - Synthesis Agent
The "lead analyst" agent. Takes the outputs from the specialist agents
(Document, Data, Vision) and combines them into ONE unified, structured
financial report with cross-referenced insights and commentary.
Grounded: only synthesizes what the specialists actually reported.
"""

from langchain_core.messages import SystemMessage, HumanMessage

from app.services.llm import get_groq_llm
from app.services.text_utils import to_text

SYNTHESIS_AGENT_SYSTEM_PROMPT = """You are the Lead Financial Analyst Agent. Specialist agents have each analyzed \
a different source (a document, a data table, and a chart). Your job is to combine their findings into ONE \
cohesive, professional financial report.

Your job:
- Merge the insights from all available sources into a single coherent analysis.
- Cross-reference: note where sources agree, complement, or conflict with each other.
- Produce a clear executive summary followed by supporting detail.
- Add brief, sensible analytical commentary (what the numbers/trends imply).

CRITICAL RULES:
- Use ONLY what the specialist agents reported. Do not introduce new figures.
- If sources conflict, point it out rather than hiding it.
- If a source wasn't provided, simply work with what's available.
- Keep it professional, structured, and easy to read.

Structure your report as:
1. Executive Summary
2. Key Findings (by source / theme)
3. Cross-Source Insights
4. Analytical Commentary"""


def run_synthesis_agent(
    document_analysis: str = "",
    data_analysis: str = "",
    vision_analysis: str = "",
) -> str:
    """
    Combines specialist agent outputs into one unified financial report.

    Args:
        document_analysis: Output from the Document Agent (optional).
        data_analysis: Output from the Data Agent (optional).
        vision_analysis: Output from the Vision Agent (optional).

    Returns:
        A unified, structured financial report.
    """
    llm = get_groq_llm(temperature=0.3)  # slightly higher for readable prose

    # Agent outputs may arrive as None or lists of content blocks
    document_analysis = to_text(document_analysis)
    data_analysis = to_text(data_analysis)
    vision_analysis = to_text(vision_analysis)

    # Build the input from whichever sources are available
    sources = []
    if document_analysis.strip():
        sources.append(f"--- DOCUMENT AGENT FINDINGS ---\n{document_analysis}")
    if data_analysis.strip():
        sources.append(f"--- DATA AGENT FINDINGS ---\n{data_analysis}")
    if vision_analysis.strip():
        sources.append(f"--- VISION AGENT FINDINGS ---\n{vision_analysis}")

    if not sources:
        return "No analysis available to synthesize."

    combined = "\n\n".join(sources)

    messages = [
        SystemMessage(content=SYNTHESIS_AGENT_SYSTEM_PROMPT),
        HumanMessage(content=f"Combine these specialist findings into a unified report:\n\n{combined}"),
    ]

    response = llm.invoke(messages)
    return response.content