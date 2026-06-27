"""
FinSight AI - LLM Service
Central place to access Groq (text) and Gemini (vision/multimodal) models.
Every agent pulls its LLM from here instead of setting it up itself.
"""

from langchain_groq import ChatGroq
from langchain_google_genai import ChatGoogleGenerativeAI

from app.core.config import settings


def get_groq_llm(temperature: float = 0.3) -> ChatGroq:
    """
    Returns a Groq LLM client — fast text reasoning.
    Used by: Orchestrator, Document Agent, Data Agent, Synthesis Agent.
    """
    return ChatGroq(
        api_key=settings.GROQ_API_KEY,
        model=settings.GROQ_MODEL,
        temperature=temperature,
    )


def get_gemini_llm(temperature: float = 0.3) -> ChatGoogleGenerativeAI:
    """
    Returns a Gemini LLM client — handles vision / multimodal input.
    Used by: Vision Agent (reads chart images).
    """
    return ChatGoogleGenerativeAI(
        google_api_key=settings.GEMINI_API_KEY,
        model=settings.GEMINI_MODEL,
        temperature=temperature,
    )