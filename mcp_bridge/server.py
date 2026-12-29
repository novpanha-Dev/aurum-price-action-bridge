"""MCP tools for reading the local MT5 feed and controlling the Aurum chart."""

from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from mcp.server.fastmcp import FastMCP
from mcp.types import ToolAnnotations

ROOT = Path(__file__).resolve().parent.parent


def local_settings() -> dict[str, str]:
    settings = dict(os.environ)
    env_file = ROOT / ".env"
    if env_file.exists():
        for raw_line in env_file.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if line and not line.startswith("#") and "=" in line:
                key, value = line.split("=", 1)
                settings.setdefault(key.strip(), value.strip().strip('"').strip("'"))
    return settings


SETTINGS = local_settings()
PORT = int(SETTINGS.get("MT5_BRIDGE_PORT", "8765"))
BASE_URL = f"http://127.0.0.1:{PORT}"
TIMEFRAMES = ("5m", "15m", "1h", "4h", "1d")

mcp = FastMCP(
    "Aurum Price Action Bridge",
    instructions=(
        "Read live bid/ask and OHLC bars from the authenticated local Exness MT5 terminal. "
        "Data is only live when status is live or limited_history and tickAgeSeconds is small. "
        "Use set_chart_view only to change the open Aurum TradingView Lightweight Charts view. "
        "This bridge cannot place, modify, or close trades."
    ),
    host="127.0.0.1",
    port=int(SETTINGS.get("MCP_BRIDGE_PORT", "8766")),
)


def request_json(path: str, payload: dict[str, Any] | None = None) -> dict[str, Any]:
    data = None if payload is None else json.dumps(payload).encode("utf-8")
    headers = {"Content-Type": "application/json"} if data is not None else {}
    request = Request(f"{BASE_URL}{path}", data=data, headers=headers, method="POST" if data is not None else "GET")
    try:
        with urlopen(request, timeout=5) as response:
            result = json.loads(response.read().decode("utf-8"))
            return result if isinstance(result, dict) else {"result": result}
    except HTTPError as exc:
        try:
            detail = json.loads(exc.read().decode("utf-8"))
        except Exception:
            detail = {"message": str(exc)}
        return {"error": detail.get("message", str(exc))}
    except (URLError, TimeoutError, json.JSONDecodeError) as exc:
        return {
            "error": f"Local Aurum bridge is unavailable at {BASE_URL}. Start the app with npm run dev. ({exc.__class__.__name__})"
        }


@mcp.tool(annotations=ToolAnnotations(readOnlyHint=True, destructiveHint=False, idempotentHint=True, openWorldHint=False))
def get_market_data(timeframe: str = "15m", bars: int = 120) -> dict[str, Any]:
    """Read the latest broker quote and OHLC bars for price action analysis.

    Use this when current Exness MT5 XAUUSDm price and candle data are needed.
    Connect MT5 in the Aurum app first. This returns actual broker data when connected,
    and an explicit disconnected or stale status otherwise; it never labels sample bars as live.
    timeframe must be 5m, 15m, 1h, 4h, or 1d. bars is capped at 240.
    """
    if timeframe not in TIMEFRAMES:
        return {"error": f"Unsupported timeframe. Choose one of: {', '.join(TIMEFRAMES)}."}
    if not isinstance(bars, int) or isinstance(bars, bool) or bars < 1:
        return {"error": "bars must be a positive integer."}
    snapshot = request_json(f"/api/market?{urlencode({'timeframe': timeframe})}")
    if "candles" in snapshot:
        snapshot["candles"] = snapshot["candles"][-min(bars, 240):]
    return snapshot


@mcp.tool(annotations=ToolAnnotations(readOnlyHint=True, destructiveHint=False, idempotentHint=True, openWorldHint=False))
def get_chart_state() -> dict[str, Any]:
    """Read the current timeframe and overlay settings from the open chart.

    Use this before changing the chart if the current view matters. The chart must be
    open in an Aurum browser tab for controls to be visible there.
    """
    return request_json("/api/chart/state")


@mcp.tool(annotations=ToolAnnotations(readOnlyHint=False, destructiveHint=False, idempotentHint=True, openWorldHint=False))
def set_chart_view(
    timeframe: str | None = None,
    show_ema: bool | None = None,
    show_levels: bool | None = None,
    fit_content: bool = False,
    open_chart: bool = True,
) -> dict[str, Any]:
    """Change the visible chart timeframe, overlays, or zoom.

    Use this when asked to navigate the open Aurum chart. Set timeframe to 5m, 15m,
    1h, 4h, or 1d; show_ema toggles EMA 20/50 lines; show_levels toggles heuristic
    support/resistance lines; fit_content fits loaded candles; open_chart selects the
    chart page. This only changes the chart display and never sends broker orders.
    """
    payload: dict[str, Any] = {
        "showEma": show_ema,
        "showLevels": show_levels,
        "fitContent": fit_content,
        "openChart": open_chart,
    }
    if timeframe is not None:
        if timeframe not in TIMEFRAMES:
            return {"error": f"Unsupported timeframe. Choose one of: {', '.join(TIMEFRAMES)}."}
        payload["timeframe"] = timeframe
    return request_json("/api/chart/command", {key: value for key, value in payload.items() if value is not None})


if __name__ == "__main__":
    print(f"Aurum MCP bridge listening on http://127.0.0.1:{mcp.settings.port}/mcp", flush=True)
    mcp.run(transport="streamable-http")
