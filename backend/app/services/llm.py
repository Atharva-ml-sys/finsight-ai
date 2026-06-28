"""
FinSight AI - LLM Service
Central place to access Groq (text) and Gemini (vision/multimodal) models.
Every agent pulls its LLM from here instead of setting it up itself.

Includes automatic retry-with-wait on rate-limit (429) errors, so large
documents that span many calls don't crash when the per-minute token
budget is briefly exceeded.
"""

import time

from langchain_groq import ChatGroq
from langchain_google_genai import ChatGoogleGenerativeAI

from app.core.config import settings


def get_groq_llm(temperature: float = 0.3) -> ChatGroq:
    """
    Returns a Groq LLM client — fast text reasoning.
    Used by: Orchestrator, Document Agent, Data Agent, Synthesis Agent.

    max_retries lets LangChain automatically wait and retry on transient
    rate-limit errors instead of crashing.
    """
    return ChatGroq(
        api_key=settings.GROQ_API_KEY,
        model=settings.GROQ_MODEL,
        temperature=temperature,
        max_retries=5,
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
        max_retries=5,
    )


def invoke_with_retry(llm, messages, max_attempts: int = 6, base_wait: float = 2.0):
    """
    Invoke an LLM, retrying on rate-limit errors with a short backoff.

    Groq's free tier enforces a tokens-per-minute (TPM) limit. When many
    calls happen quickly (e.g. processing a large document in chunks), we
    can briefly exceed it. This catches that case, waits, and retries.

    Args:
        llm: a LangChain chat model (from get_groq_llm / get_gemini_llm).
        messages: the list of messages to send.
        max_attempts: how many times to try before giving up.
        base_wait: base seconds to wait between retries (grows each attempt).

    Returns:
        The model's response content (string).
    """
    for attempt in range(1, max_attempts + 1):
        try:
            return llm.invoke(messages).content
        except Exception as e:
            msg = str(e).lower()
            is_rate_limit = "rate_limit" in msg or "429" in msg or "too large" in msg
            if is_rate_limit and attempt < max_attempts:
                wait = base_wait * attempt  # simple linear backoff
                print(f"  [rate limit hit — waiting {wait:.0f}s, attempt {attempt}/{max_attempts}]")
                time.sleep(wait)
                continue
            raise  # not a rate-limit error, or out of attempts → re-raise