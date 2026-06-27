"""
FinSight AI - Orchestrator
The "brain" of the system. Uses LangGraph to coordinate the specialist
agents based on which inputs are available, then routes everything to
the Synthesis Agent for the final report.

Flow:
  inputs -> [document_agent?] -> [data_agent?] -> [vision_agent?] -> synthesis -> END
Each specialist node runs only if its input was provided.
"""

from typing import TypedDict, Optional

from langgraph.graph import StateGraph, END

from app.agents.document_agent import run_document_agent
from app.agents.data_agent import run_data_agent
from app.agents.vision_agent import run_vision_agent
from app.agents.synthesis_agent import run_synthesis_agent


# ---- The shared State: the "box" that flows through the graph ----
class AnalysisState(TypedDict):
    # Inputs (any can be empty/None)
    document_text: Optional[str]
    data_text: Optional[str]
    image_path: Optional[str]

    # Outputs filled in by each agent
    document_analysis: str
    data_analysis: str
    vision_analysis: str
    final_report: str


# ---- Node functions: each one runs an agent and updates the state ----
def document_node(state: AnalysisState) -> dict:
    text = state.get("document_text")
    if text and text.strip():
        result = run_document_agent(text)
        return {"document_analysis": result}
    return {"document_analysis": ""}


def data_node(state: AnalysisState) -> dict:
    text = state.get("data_text")
    if text and text.strip():
        result = run_data_agent(text)
        return {"data_analysis": result}
    return {"data_analysis": ""}


def vision_node(state: AnalysisState) -> dict:
    path = state.get("image_path")
    if path and path.strip():
        result = run_vision_agent(path)
        return {"vision_analysis": result}
    return {"vision_analysis": ""}


def synthesis_node(state: AnalysisState) -> dict:
    result = run_synthesis_agent(
        document_analysis=state.get("document_analysis", ""),
        data_analysis=state.get("data_analysis", ""),
        vision_analysis=state.get("vision_analysis", ""),
    )
    return {"final_report": result}


# ---- Build the graph: wire the nodes together ----
def build_orchestrator():
    graph = StateGraph(AnalysisState)

    # Add each agent as a node
    graph.add_node("document", document_node)
    graph.add_node("data", data_node)
    graph.add_node("vision", vision_node)
    graph.add_node("synthesis", synthesis_node)

    # Define the flow (run specialists in sequence, then synthesize)
    graph.set_entry_point("document")
    graph.add_edge("document", "data")
    graph.add_edge("data", "vision")
    graph.add_edge("vision", "synthesis")
    graph.add_edge("synthesis", END)

    return graph.compile()


# Compile once, reuse everywhere
orchestrator = build_orchestrator()


def analyze(
    document_text: str = "",
    data_text: str = "",
    image_path: str = "",
) -> dict:
    """
    Main entry point. Runs the full multi-agent analysis pipeline.

    Args:
        document_text: Financial document text (optional).
        data_text: Structured financial data (optional).
        image_path: Path to a chart image (optional).

    Returns:
        The full state, including the final_report.
    """
    # ---- Guardrail: at least one input must be provided ----
    if not any([document_text.strip(), data_text.strip(), image_path.strip()]):
        return {"final_report": "Error: No input provided. Please supply at least one source."}

    initial_state: AnalysisState = {
        "document_text": document_text,
        "data_text": data_text,
        "image_path": image_path,
        "document_analysis": "",
        "data_analysis": "",
        "vision_analysis": "",
        "final_report": "",
    }

    final_state = orchestrator.invoke(initial_state)
    return final_state