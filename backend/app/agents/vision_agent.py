"""
FinSight AI - Vision Agent
Specialist agent that reads financial chart IMAGES (screenshots of graphs,
candlestick charts, bar charts) and extracts the data/trends shown.
Uses Gemini (multimodal) since it can actually "see" the image.
Grounded: describes ONLY what is visible in the chart.
"""

import base64

from langchain_core.messages import SystemMessage, HumanMessage

from app.services.llm import get_gemini_llm
from app.services.text_utils import to_text

VISION_AGENT_SYSTEM_PROMPT = """You are a Vision Analysis Agent, a specialist in reading financial chart images \
(line charts, bar charts, candlestick charts, pie charts, financial graphs).

Your job:
- Describe what the chart shows: the type of chart, axes, time period, and series.
- Extract approximate values, trends, highs/lows, and any visible patterns.
- Identify the overall direction (uptrend, downtrend, volatility, etc.).

CRITICAL RULES:
- Describe ONLY what is actually visible in the image.
- For values you read off the chart, make clear they are approximate (read visually).
- If the chart is unclear or unreadable, say so rather than guessing.
- NEVER invent data that isn't shown in the image.

Output a clear, structured description of the chart and the financial insights it shows."""


def _encode_image(image_path: str) -> str:
    """Reads an image file and converts it to a base64 string."""
    with open(image_path, "rb") as f:
        return base64.b64encode(f.read()).decode("utf-8")


def run_vision_agent(image_path: str) -> str:
    """
    Runs the Vision Agent on a financial chart image.

    Args:
        image_path: Path to the chart image file (png/jpg).

    Returns:
        A structured description of the chart and its financial insights.
    """
    llm = get_gemini_llm(temperature=0.2)

    # Encode the image so it can be sent to Gemini
    base64_image = _encode_image(image_path)

    # Multimodal message: text instruction + the image itself
    messages = [
        SystemMessage(content=VISION_AGENT_SYSTEM_PROMPT),
        HumanMessage(content=[
            {"type": "text", "text": "Analyze this financial chart:"},
            {
                "type": "image_url",
                "image_url": {"url": f"data:image/png;base64,{base64_image}"},
            },
        ]),
    ]

    response = llm.invoke(messages)
    # Gemini may return a list of content blocks instead of a string
    return to_text(response.content)