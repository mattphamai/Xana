"""Retrieval and answer-faithfulness metrics for the Inorah eval harness."""
from __future__ import annotations

from collections.abc import Iterable


def recall_at_k(
    retrieved: Iterable[str],
    expected: Iterable[str],
    k: int = 5,
) -> float:
    """Fraction of unique expected sources appearing in the top-k retrieved."""
    expected_set = {s for s in expected if s}
    if not expected_set:
        return 1.0
    top_k = list(retrieved)[:k]
    hits = expected_set.intersection(top_k)
    return len(hits) / len(expected_set)


def reciprocal_rank(
    retrieved: Iterable[str],
    expected: Iterable[str],
) -> float:
    """1 / rank of the first expected source in retrieved (1-indexed), else 0."""
    expected_set = {s for s in expected if s}
    if not expected_set:
        return 0.0
    for rank, source in enumerate(retrieved, start=1):
        if source in expected_set:
            return 1.0 / rank
    return 0.0


def keyword_faithfulness(
    answer: str,
    expected_keywords: Iterable[str],
) -> float:
    """Fraction of expected keywords present (case-insensitive) in answer."""
    keywords = [kw.strip().lower() for kw in expected_keywords if kw and kw.strip()]
    if not keywords:
        return 1.0
    lowered = (answer or "").lower()
    hits = sum(1 for kw in keywords if kw in lowered)
    return hits / len(keywords)
