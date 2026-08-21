"""Detects which LLM provider a pasted API key belongs to, and validates it
with a real (cheap) call to that provider's own model-listing endpoint - no
guessing, no fabricated quota numbers. Keys are never logged or persisted.

Each provider is one small fetch function behind a common dispatch table -
adding a 5th provider means adding one function and one _PATTERNS row, not
touching validate_key() or anything upstream of it."""

import re

import httpx

# Model ids that exist in a provider's listing but aren't text-chat models
# (image/audio/embedding/moderation endpoints) - excluded so "pick a model"
# never hands an agent something it can't actually call for a text task.
_NON_CHAT = re.compile(r"(embed|tts|transcri|whisper|image|dall-e|moderation|realtime|imagine|voice|audio|veo)", re.I)

# Real, documented key-format conventions for each provider. Prefer each
# provider's own rolling "-latest" alias over a dated/pinned version - both
# Google and xAI retire pinned model IDs on a schedule (this bit us once
# already with a hardcoded "gemini-2.5-flash"), while "-latest" gets
# repointed by the provider itself and never goes stale. Anthropic's post-4.6
# model ids are dateless but pinned (no evergreen alias), so its hint is just
# a best guess - _pick_default() already falls back gracefully if it's wrong.
_PATTERNS: list[tuple[str, re.Pattern, str]] = [
    # Anthropic keys ("sk-ant-...") also match a bare "^sk-" prefix, so the
    # more specific pattern must be checked first.
    ("anthropic", re.compile(r"^sk-ant-"), "anthropic/claude-sonnet-5"),
    ("openai", re.compile(r"^sk-"), "gpt-4o-mini"),
    ("gemini", re.compile(r"^(AIza|AQ\.)"), "gemini/gemini-flash-latest"),
    ("xai", re.compile(r"^xai-"), "xai/grok-latest"),
]


def detect_provider(api_key: str) -> str | None:
    for name, pattern, _ in _PATTERNS:
        if pattern.match(api_key):
            return name
    return None


def _fetch_openai(api_key: str) -> list[str]:
    resp = httpx.get(
        "https://api.openai.com/v1/models",
        headers={"Authorization": f"Bearer {api_key}"},
        timeout=10,
    )
    resp.raise_for_status()
    return sorted(
        m["id"] for m in resp.json()["data"]
        if "gpt" in m["id"] and not _NON_CHAT.search(m["id"])
    )


def _fetch_gemini(api_key: str) -> list[str]:
    resp = httpx.get(
        "https://generativelanguage.googleapis.com/v1beta/models",
        params={"key": api_key},
        timeout=10,
    )
    resp.raise_for_status()
    return sorted(
        m["name"].removeprefix("models/")
        for m in resp.json().get("models", [])
        if "generateContent" in m.get("supportedGenerationMethods", [])
        and not _NON_CHAT.search(m["name"])
    )


def _fetch_xai(api_key: str) -> list[str]:
    resp = httpx.get(
        "https://api.x.ai/v1/models",
        headers={"Authorization": f"Bearer {api_key}"},
        timeout=10,
    )
    resp.raise_for_status()
    return sorted(m["id"] for m in resp.json()["data"] if not _NON_CHAT.search(m["id"]))


def _fetch_anthropic(api_key: str) -> list[str]:
    resp = httpx.get(
        "https://api.anthropic.com/v1/models",
        headers={"x-api-key": api_key, "anthropic-version": "2023-06-01"},
        timeout=10,
    )
    resp.raise_for_status()
    return sorted(m["id"] for m in resp.json().get("data", []))


_FETCHERS = {
    "openai": _fetch_openai,
    "gemini": _fetch_gemini,
    "xai": _fetch_xai,
    "anthropic": _fetch_anthropic,
}


def _model_prefix(provider: str, model_id: str) -> str:
    return f"{provider}/{model_id}" if provider != "openai" else model_id


_PREFERRED_MODEL = {name: default.split("/", 1)[-1] for name, _, default in _PATTERNS}


def _pick_default(provider: str, models: list[str]) -> str:
    """Alphabetical sort surfaces preview/experimental builds first (e.g.
    "antigravity-preview..."), so prefer a known-stable flagship model when
    the provider's own listing includes one."""
    preferred = _PREFERRED_MODEL.get(provider)
    if preferred in models:
        return preferred
    return models[0]


def _error_code(status: int) -> str:
    """A small, honest classification - just what the status code itself
    means, not a guess at *why* (e.g. 403 can mean billing on xAI or a
    disabled API on Gemini; the provider's own message, appended by the
    caller, carries that detail)."""
    if status in (401, 403):
        return "AUTH_FAILED"
    if status == 404:
        return "NOT_FOUND"
    if status == 429:
        return "RATE_LIMITED"
    if status >= 500:
        return "PROVIDER_UNAVAILABLE"
    return "UNKNOWN_PROVIDER_ERROR"


def _provider_message(resp: httpx.Response) -> str | None:
    try:
        body = resp.json()
    except ValueError:
        return None
    error = body.get("error")
    if isinstance(error, dict):
        return error.get("message")
    if isinstance(error, str):
        return error
    return None


def validate_key(api_key: str, provider: str | None = None) -> dict:
    """Returns {provider, valid, models, default_model, error, error_code}.
    `models` is only ever what the provider's own API actually reports - we
    deliberately don't show credit/quota, since none of these providers
    expose that via a plain API-key call and faking a number would be worse
    than omitting it.

    Key formats aren't a fixed spec every provider promises to keep, so
    `provider` lets the caller override auto-detection (the frontend falls
    back to a manual picker) instead of hard-failing on an unrecognized
    prefix."""
    if provider is None:
        provider = detect_provider(api_key)
    if not provider or provider not in _FETCHERS:
        return {"provider": None, "valid": False, "models": [], "default_model": None,
                "error": "Unrecognized key format - pick the provider manually below.",
                "error_code": "UNRECOGNIZED_FORMAT"}

    try:
        models = _FETCHERS[provider](api_key)
    except httpx.HTTPStatusError as e:
        detail = _provider_message(e.response)
        message = f"{provider} rejected this key (HTTP {e.response.status_code})"
        message += f": {detail}" if detail else "."
        return {"provider": provider, "valid": False, "models": [], "default_model": None,
                "error": message, "error_code": _error_code(e.response.status_code)}
    except httpx.RequestError as e:
        return {"provider": provider, "valid": False, "models": [], "default_model": None,
                "error": f"Could not reach {provider}: {e}", "error_code": "NETWORK_ERROR"}

    if not models:
        return {"provider": provider, "valid": False, "models": [], "default_model": None,
                "error": f"Key accepted but {provider} reported no usable text models.",
                "error_code": "NO_COMPATIBLE_MODEL"}

    return {
        "provider": provider,
        "valid": True,
        "models": [_model_prefix(provider, m) for m in models],
        "default_model": _model_prefix(provider, _pick_default(provider, models)),
        "error": None,
        "error_code": None,
    }
