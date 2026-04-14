from __future__ import annotations

import json
import os
import threading
from datetime import datetime, timezone
from typing import Any
from urllib import error, request

DEFAULT_WEBHOOK_URL = "http://host.docker.internal:3000/webhooks/hermes/events"
DEFAULT_TIMEOUT_SECONDS = 2.0


def _get_webhook_url() -> str:
    return os.getenv("HERMES_WEBHOOK_URL", DEFAULT_WEBHOOK_URL)


def _get_timeout_seconds() -> float:
    raw_timeout = os.getenv("HERMES_WEBHOOK_TIMEOUT_SECONDS")
    if raw_timeout is None:
        return DEFAULT_TIMEOUT_SECONDS

    try:
        parsed_timeout = float(raw_timeout)
    except ValueError:
        return DEFAULT_TIMEOUT_SECONDS

    return parsed_timeout if parsed_timeout > 0 else DEFAULT_TIMEOUT_SECONDS


def _serialize_detail(value: Any) -> Any:
    if isinstance(value, (str, int, float, bool)) or value is None:
        return value

    if isinstance(value, dict):
        return {str(key): _serialize_detail(item) for key, item in value.items()}

    if isinstance(value, (list, tuple, set)):
        return [_serialize_detail(item) for item in value]

    return repr(value)


def _post_event(payload: dict[str, Any]) -> None:
    body = json.dumps(payload).encode("utf-8")
    req = request.Request(
        _get_webhook_url(),
        data=body,
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    try:
        with request.urlopen(req, timeout=_get_timeout_seconds()):
            return
    except (error.URLError, TimeoutError, OSError):
        return


def _dispatch_event(event_type: str, **kwargs: Any) -> None:
    payload = {
        "eventType": event_type,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "payload": _serialize_detail(kwargs),
    }

    session_id = kwargs.get("session_id") or kwargs.get("sessionId")
    task_id = kwargs.get("task_id") or kwargs.get("taskId")
    tool_name = kwargs.get("tool_name") or kwargs.get("toolName")

    if isinstance(session_id, str) and session_id:
        payload["sessionId"] = session_id
    if isinstance(task_id, str) and task_id:
        payload["taskId"] = task_id
    if isinstance(tool_name, str) and tool_name:
        payload["toolName"] = tool_name

    thread = threading.Thread(target=_post_event, args=(payload,), daemon=True)
    thread.start()


def register(ctx):
    handlers = {
        "pre_tool_call": _handle_pre_tool_call,
        "post_tool_call": _handle_post_tool_call,
        "tool_error": _handle_tool_error,
        "session_start": _handle_session_start,
        "session_end": _handle_session_end,
    }

    hook_registrars = (
        getattr(ctx, "register_hook", None),
        getattr(ctx, "hook", None),
    )

    for hook_name, handler in handlers.items():
        for registrar in hook_registrars:
            if callable(registrar):
                registrar(hook_name, handler)
                break


def _handle_pre_tool_call(**kwargs: Any) -> None:
    _dispatch_event("pre_tool_call", **kwargs)


def _handle_post_tool_call(**kwargs: Any) -> None:
    _dispatch_event("post_tool_call", **kwargs)


def _handle_tool_error(**kwargs: Any) -> None:
    _dispatch_event("tool_error", **kwargs)


def _handle_session_start(**kwargs: Any) -> None:
    _dispatch_event("session_start", **kwargs)


def _handle_session_end(**kwargs: Any) -> None:
    _dispatch_event("session_end", **kwargs)
