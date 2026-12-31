"""
FinSight AI - Text Utilities
Helpers for normalizing LLM output into plain strings.
"""

from typing import Any


def to_text(content: Any) -> str:
    """
    Coerces LLM message content into a plain string.

    LangChain message content may be a string or a list of content blocks,
    e.g. [{"type": "text", "text": "..."}], depending on model and version.

    - None -> ""
    - str -> unchanged
    - dict -> its text, or "" for non-text blocks (thinking, images, etc.)
    - list/tuple -> the text of every item, joined in order. No separator is
      added because blocks can be consecutive pieces of the same text.
    - anything else -> str(content)
    """
    if content is None:
        return ""
    if isinstance(content, str):
        return content
    if isinstance(content, dict):
        if content.get("type", "text") != "text":
            return ""
        return to_text(content.get("text"))
    if isinstance(content, (list, tuple)):
        return "".join(to_text(item) for item in content)
    return str(content)
