"""Focused tests for GeminiProvider timeout enforcement and resilience.

These tests verify that:
1. decide() passes bounded request_options with timeout=35.0.
2. autopsy() passes bounded request_options with timeout=45.0.
3. Timeout/DeadlineExceeded in decide() triggers the existing safe fallback.
4. Timeout/DeadlineExceeded in autopsy() triggers MockProvider fallback with provenance intact.
5. Automated tests never call the live Gemini API (enforced by conftest.py + mock models).
"""
import json
from unittest.mock import MagicMock
from google.api_core.exceptions import DeadlineExceeded, ResourceExhausted

from backend.app.providers.gemini import GeminiProvider


def _make_gemini_provider():
    provider = GeminiProvider.__new__(GeminiProvider)
    mock_model = MagicMock()
    provider.model = mock_model  # type: ignore[assignment]
    return provider, mock_model


def _sample_summary():
    return {
        "completed": True,
        "actions_count": 2,
        "pages_visited": 2,
        "duration_ms": 25000,
        "persona_id": "beginner",
        "persona_display": "Confused Beginner",
        "task": "Find a laptop",
    }


def test_decide_passes_bounded_request_timeout():
    provider, mock_model = _make_gemini_provider()
    mock_model.generate_content.return_value = MagicMock(
        text='{"action":"click","target":"link_01","reason":"test","confidence":0.9}'
    )

    action = provider.decide(
        obs={"elements": [{"id": "link_01", "kind": "link", "text": "Test"}]},
        task="Find a laptop",
        persona="Confused Beginner",
        history=[],
        element_map={"link_01": MagicMock()},
    )

    assert action["action"] == "click"
    assert action["target"] == "link_01"
    assert mock_model.generate_content.call_count == 1

    _, kwargs = mock_model.generate_content.call_args
    assert "request_options" in kwargs
    assert kwargs["request_options"] == {"timeout": 35.0}


def test_decide_resource_exhausted_fails_fast_with_quota_provenance():
    provider, mock_model = _make_gemini_provider()
    mock_model.generate_content.side_effect = ResourceExhausted(
        "429 Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests"
    )

    action = provider.decide(
        obs={"elements": [{"id": "link_01", "kind": "link", "text": "Test"}]},
        task="Find a laptop",
        persona="Confused Beginner",
        history=[],
        element_map={"link_01": MagicMock()},
    )

    assert action == {
        "action": "fail",
        "reason": "Gemini API quota exhausted.",
        "confidence": 0.1,
    }
    # Fails fast on terminal quota exhaustion: exactly ONE API attempt, no retry
    assert mock_model.generate_content.call_count == 1
    _, kwargs = mock_model.generate_content.call_args
    assert kwargs["request_options"] == {"timeout": 35.0}


def test_decide_timeout_deadline_exceeded_returns_timeout_provenance():
    provider, mock_model = _make_gemini_provider()
    mock_model.generate_content.side_effect = DeadlineExceeded("504 Deadline Exceeded: request timed out")

    action = provider.decide(
        obs={"elements": [{"id": "link_01", "kind": "link", "text": "Test"}]},
        task="Find a laptop",
        persona="Confused Beginner",
        history=[],
        element_map={"link_01": MagicMock()},
    )

    assert action == {
        "action": "wait",
        "reason": "Gemini API request timed out.",
        "confidence": 0.1,
    }
    # It attempts up to 2 times before falling back
    assert mock_model.generate_content.call_count == 2
    for call in mock_model.generate_content.call_args_list:
        assert call.kwargs.get("request_options") == {"timeout": 35.0}


def test_decide_generic_api_exception_returns_api_failed_provenance():
    provider, mock_model = _make_gemini_provider()
    mock_model.generate_content.side_effect = RuntimeError("500 Internal Server Error")

    action = provider.decide(
        obs={"elements": [{"id": "link_01", "kind": "link", "text": "Test"}]},
        task="Find a laptop",
        persona="Confused Beginner",
        history=[],
        element_map={"link_01": MagicMock()},
    )

    assert action == {
        "action": "wait",
        "reason": "Gemini API request failed.",
        "confidence": 0.1,
    }
    assert mock_model.generate_content.call_count == 2
    for call in mock_model.generate_content.call_args_list:
        assert call.kwargs.get("request_options") == {"timeout": 35.0}


def test_decide_malformed_response_returns_llm_invalid_fallback():
    provider, mock_model = _make_gemini_provider()
    mock_model.generate_content.return_value = MagicMock(text="not json at all")

    action = provider.decide(
        obs={"elements": [{"id": "link_01", "kind": "link", "text": "Test"}]},
        task="Find a laptop",
        persona="Confused Beginner",
        history=[],
        element_map={"link_01": MagicMock()},
    )

    assert action == {
        "action": "wait",
        "reason": "LLM output invalid; safe fallback.",
        "confidence": 0.1,
    }
    assert mock_model.generate_content.call_count == 2


def test_autopsy_passes_bounded_request_timeout():
    provider, mock_model = _make_gemini_provider()
    mock_model.generate_content.return_value = MagicMock(
        text=json.dumps({"executive_summary": "All good.", "root_causes": []})
    )

    result = provider.autopsy(_sample_summary(), [], {"ux_score": 90.0})

    assert result["provider_used"] == "gemini"
    assert result["fallback"] is False
    assert mock_model.generate_content.call_count == 1

    _, kwargs = mock_model.generate_content.call_args
    assert "request_options" in kwargs
    assert kwargs["request_options"] == {"timeout": 45.0}


def test_autopsy_timeout_deadline_exceeded_falls_back_to_mock_with_provenance():
    provider, mock_model = _make_gemini_provider()
    mock_model.generate_content.side_effect = DeadlineExceeded("504 Deadline Exceeded: request timed out")

    result = provider.autopsy(_sample_summary(), [], {"ux_score": 50.0})

    assert result["provider_used"] == "mock"
    assert result["fallback"] is True
    assert "DeadlineExceeded" in (result.get("fallback_reason") or "")
    assert "executive_summary" in result
    assert result["executive_summary"]
    assert mock_model.generate_content.call_count == 1
    _, kwargs = mock_model.generate_content.call_args
    assert kwargs["request_options"] == {"timeout": 45.0}

