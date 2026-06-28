"""
FinSight AI - Document Agent
Specialist agent that reads financial text (earnings reports, filings)
and extracts key financial insights. Grounded: answers ONLY from the
text it's given, never makes up numbers.

Handles documents of ANY size via map-reduce chunking that respects the
token-per-minute (TPM) limit at BOTH the map and reduce stages:
  - MAP:    split large text into chunks, analyze each chunk
  - REDUCE: merge findings; if the merged input is itself too big,
            merge in smaller batches, repeatedly, until it fits.
"""

from langchain_core.messages import SystemMessage, HumanMessage
from langchain_text_splitters import RecursiveCharacterTextSplitter

from app.services.llm import get_groq_llm, invoke_with_retry

# Groq free tier TPM is 8000 tokens. ~1 token ≈ 4 chars. We budget for
# the chunk text + system prompt + the model's response all fitting under
# that, so we keep chunks small with comfortable headroom.
CHUNK_SIZE = 8000       # characters (~2000 tokens) per chunk
CHUNK_OVERLAP = 400     # characters of overlap so facts aren't cut in half
REDUCE_BATCH = 3        # how many partial analyses to merge at once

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

Keep your summary concise but complete — capture every distinct figure without padding."""

REDUCE_SYSTEM_PROMPT = """You are a Document Analysis Agent combining several partial analyses of the SAME \
financial document (each was extracted from a different section).

Your job:
- Merge the partial findings into ONE clean, non-repetitive summary.
- Keep all distinct financial figures, facts, growth rates, guidance, and risks.
- Remove duplicates; if two sections state the same fact, keep it once.

CRITICAL RULES:
- Use ONLY what the partial analyses contain. Do not add new figures.
- Preserve exact numbers as given.
- Be concise — no filler.

Output a single, structured financial summary."""


def _analyze_chunk(chunk: str) -> str:
    """MAP step: run the agent on a single chunk of text."""
    llm = get_groq_llm(temperature=0.2)
    messages = [
        SystemMessage(content=DOCUMENT_AGENT_SYSTEM_PROMPT),
        HumanMessage(content=f"Analyze this section of a financial document:\n\n{chunk}"),
    ]
    return invoke_with_retry(llm, messages)


def _merge_batch(findings: list[str]) -> str:
    """Merge a small batch of partial analyses into one (single LLM call)."""
    llm = get_groq_llm(temperature=0.2)
    combined = "\n\n".join(
        f"--- Partial Analysis {i + 1} ---\n{f}" for i, f in enumerate(findings)
    )
    messages = [
        SystemMessage(content=REDUCE_SYSTEM_PROMPT),
        HumanMessage(content=f"Combine these partial analyses into one summary:\n\n{combined}"),
    ]
    return invoke_with_retry(llm, messages)


def _reduce_findings(findings: list[str]) -> str:
    """
    REDUCE step: merge many findings into one, in small batches so no single
    merge call exceeds the TPM limit. Repeats until only one summary remains.
    """
    current = findings
    while len(current) > 1:
        next_round = []
        # Merge in batches of REDUCE_BATCH
        for i in range(0, len(current), REDUCE_BATCH):
            batch = current[i:i + REDUCE_BATCH]
            if len(batch) == 1:
                next_round.append(batch[0])
            else:
                next_round.append(_merge_batch(batch))
        current = next_round
    return current[0]


def run_document_agent(document_text: str) -> str:
    """
    Runs the Document Agent on financial text of any size.

    Small documents are analyzed in one pass. Large documents are split
    into chunks (map), analyzed individually, then merged in batches (reduce).

    Args:
        document_text: The text extracted from a financial document.

    Returns:
        A structured summary of the financial insights found.
    """
    # Small enough to handle in a single call — no chunking needed
    if len(document_text) <= CHUNK_SIZE:
        return _analyze_chunk(document_text)

    # Large document: split into chunks
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=CHUNK_SIZE,
        chunk_overlap=CHUNK_OVERLAP,
    )
    chunks = splitter.split_text(document_text)

    # MAP: analyze each chunk
    findings = [_analyze_chunk(chunk) for chunk in chunks]

    if len(findings) == 1:
        return findings[0]

    # REDUCE: merge findings in safe batches
    return _reduce_findings(findings)