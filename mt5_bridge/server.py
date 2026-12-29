"""Read-only local bridge to quotes from an already authenticated MT5 terminal."""

from __future__ import annotations

import json
import os
import threading
import time
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

ROOT = Path(__file__).resolve().parent.parent
HOST = "127.0.0.1"
PORT = int(os.getenv("MT5_BRIDGE_PORT", "8765"))
SYMBOL = os.getenv("MT5_SYMBOL", "XAUUSDm")
TERMINAL_PATH = os.getenv("MT5_TERMINAL_PATH", r"C:\Program Files\MetaTrader\terminal64.exe")
EXPECTED_SPECS = {"digits": 3, "contractSize": 100.0, "volumeMin": 0.01, "volumeStep": 0.01}
TIMEFRAMES = {"5m": "TIMEFRAME_M5", "15m": "TIMEFRAME_M15", "1h": "TIMEFRAME_H1", "4h": "TIMEFRAME_H4", "1d": "TIMEFRAME_D1"}

_lock = threading.RLock()
_mt5 = None
_connected = False
_connection_message = "MT5 is not connected. Open Exness MT5 and connect this account."
_connected_server = None
_chart_command_id = 0
_chart_command = {}
_chart_state = {
    "activePage": "Overview",
    "timeframe": "15m",
    "showEma": True,
    "showLevels": True,
    "fitContentRevision": 0,
}


def read_local_env() -> None:
    """Read simple KEY=VALUE settings without importing a dotenv package."""
    global SYMBOL, TERMINAL_PATH, PORT
    env_file = ROOT / ".env"
    if not env_file.exists():
        return
    values = {}
    for raw_line in env_file.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        values[key.strip()] = value.strip().strip('"').strip("'")
    SYMBOL = values.get("MT5_SYMBOL", SYMBOL)
    TERMINAL_PATH = values.get("MT5_TERMINAL_PATH", TERMINAL_PATH)
    PORT = int(values.get("MT5_BRIDGE_PORT", PORT))


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def _load_package():
    global _mt5
    if _mt5 is None:
        try:
            import MetaTrader5 as mt5
            _mt5 = mt5
        except Exception as exc:  # dependency errors should be visible in the UI
            return None, f"MetaTrader5 Python package unavailable: {exc.__class__.__name__}"
    return _mt5, None


def _account_and_terminal(mt5):
    account = mt5.account_info()
    terminal = mt5.terminal_info()
    if account is None or terminal is None or not getattr(terminal, "connected", False):
        return None, None, "MT5 terminal is open but has no active trading-server connection."
    company = str(getattr(account, "company", "") or "")
    server = str(getattr(account, "server", "") or "")
    if "exness" not in f"{company} {server}".lower():
        return None, None, "The connected MT5 account could not be verified as Exness. Check the account and server in MT5."
    return account, terminal, None


def connect_mt5() -> dict:
    global _connected, _connection_message, _connected_server
    with _lock:
        mt5, package_error = _load_package()
        if package_error:
            _connected = False
            _connection_message = package_error
            return {"connected": False, "message": _connection_message}

        try:
            terminal_file = Path(TERMINAL_PATH)
            init_args = {"timeout": 30000}
            if terminal_file.exists():
                init_args["path"] = str(terminal_file)
            if not mt5.initialize(**init_args):
                error = mt5.last_error()
                _connected = False
                _connection_message = f"MT5 connection failed ({error[0]}). Open the Exness MT5 terminal and sign in first."
                return {"connected": False, "message": _connection_message}

            account, terminal, account_error = _account_and_terminal(mt5)
            if account_error:
                _connected = False
                _connection_message = account_error
                return {"connected": False, "message": account_error}

            _connected = True
            _connected_server = str(getattr(account, "server", "") or "Exness MT5")
            _connection_message = "Connected to the authenticated Exness MT5 terminal."
            return {
                "connected": True,
                "message": _connection_message,
                "provider": "Exness",
                "server": _connected_server,
                "terminalBuild": int(getattr(terminal, "build", 0) or 0),
            }
        except Exception as exc:
            _connected = False
            _connection_message = f"MT5 connection failed: {exc.__class__.__name__}"
            return {"connected": False, "message": _connection_message}


def _ensure_connection() -> tuple[object | None, str | None]:
    global _connected, _connection_message, _connected_server
    mt5, package_error = _load_package()
    if package_error:
        return None, package_error
    if not _connected:
        return None, _connection_message
    try:
        account, _, account_error = _account_and_terminal(mt5)
        if account_error:
            _connected = False
            _connection_message = account_error
            _connected_server = None
            return None, account_error
        _connected_server = str(getattr(account, "server", "") or "Exness MT5")
        return mt5, None
    except Exception as exc:
        _connected = False
        _connection_message = f"MT5 connection lost: {exc.__class__.__name__}"
        _connected_server = None
        return None, _connection_message


def health_snapshot() -> dict:
    with _lock:
        mt5, error = _ensure_connection()
        if error:
            return {
                "connected": False,
                "status": "disconnected",
                "provider": "Exness MT5",
                "symbol": SYMBOL,
                "message": error,
                "readOnly": True,
                "serverTimeUtc": _now_iso(),
            }
        info = mt5.symbol_info(SYMBOL)
        return {
            "connected": info is not None,
            "status": "connected" if info is not None else "symbol_missing",
            "provider": "Exness MT5",
            "symbol": SYMBOL,
            "message": "Connected; waiting for an XAUUSDm quote." if info is not None else f"Symbol {SYMBOL} is not available on the connected Exness account.",
            "readOnly": True,
            "server": _connected_server,
            "serverTimeUtc": _now_iso(),
        }


def _timeframe(mt5, key: str):
    constant_name = TIMEFRAMES.get(key, "TIMEFRAME_M15")
    return getattr(mt5, constant_name)


def market_snapshot(timeframe: str = "15m") -> dict:
    with _lock:
        mt5, error = _ensure_connection()
        base = {
            "provider": "Exness MT5",
            "symbol": SYMBOL,
            "timeframe": timeframe if timeframe in TIMEFRAMES else "15m",
            "readOnly": True,
            "receivedAtUtc": _now_iso(),
        }
        if error:
            return {**base, "status": "disconnected", "message": error, "candles": []}

        symbol = mt5.symbol_info(SYMBOL)
        if symbol is None:
            return {**base, "status": "symbol_missing", "message": f"{SYMBOL} is not available on this Exness MT5 account.", "candles": []}
        if not symbol.visible and not mt5.symbol_select(SYMBOL, True):
            return {**base, "status": "symbol_hidden", "message": f"Could not select {SYMBOL} in the terminal Market Watch.", "candles": []}

        tick = mt5.symbol_info_tick(SYMBOL)
        if tick is None:
            return {**base, "status": "no_tick", "message": "The terminal has not received a quote for XAUUSDm yet.", "candles": []}

        bid = float(tick.bid)
        ask = float(tick.ask)
        tick_time_ms = int(getattr(tick, "time_msc", 0) or int(tick.time) * 1000)
        tick_utc = datetime.fromtimestamp(tick_time_ms / 1000, tz=timezone.utc)
        age_seconds = max(0.0, time.time() - tick_time_ms / 1000)
        spread_price = ask - bid
        point = float(getattr(symbol, "point", 0) or 0)
        spread_points = spread_price / point if point > 0 else None

        rates = mt5.copy_rates_from_pos(SYMBOL, _timeframe(mt5, timeframe), 0, 240)
        candles = []
        if rates is not None:
            for row in rates:
                candles.append({
                    "time": int(row["time"]),
                    "open": float(row["open"]),
                    "high": float(row["high"]),
                    "low": float(row["low"]),
                    "close": float(row["close"]),
                    "tickVolume": int(row["tick_volume"]),
                    "realVolume": int(row["real_volume"]),
                    "spreadPoints": int(row["spread"]),
                })
        if candles:
            candles[-1]["close"] = bid
            candles[-1]["high"] = max(candles[-1]["high"], bid)
            candles[-1]["low"] = min(candles[-1]["low"], bid)

        specs = {
            "digits": int(symbol.digits),
            "point": point,
            "tickSize": float(getattr(symbol, "trade_tick_size", 0) or 0),
            "contractSize": float(getattr(symbol, "trade_contract_size", 0) or 0),
            "volumeMin": float(getattr(symbol, "volume_min", 0) or 0),
            "volumeStep": float(getattr(symbol, "volume_step", 0) or 0),
            "spreadMode": "Floating",
        }
        warnings = []
        for key, expected in EXPECTED_SPECS.items():
            actual = specs[key]
            if isinstance(expected, float):
                matches = abs(actual - expected) < 1e-9
            else:
                matches = actual == expected
            if not matches:
                warnings.append(f"Exness MT5 reports {key}={actual}; your provided value was {expected}.")

        fresh = age_seconds <= 10
        if age_seconds > 10:
            status = "stale"
            message = f"Last broker tick was {age_seconds:.0f} seconds ago. Quote is not current."
        elif len(candles) < 200:
            status = "limited_history"
            message = f"Live quote received, but only {len(candles)} bars are available. The 200-bar trend filter needs more history."
        else:
            status = "live"
            message = "Live bid/ask received from the authenticated Exness MT5 terminal."

        return {
            **base,
            "status": status,
            "message": message,
            "server": _connected_server,
            "bid": bid,
            "ask": ask,
            "mid": (bid + ask) / 2,
            "last": float(getattr(tick, "last", 0) or 0),
            "spreadPrice": spread_price,
            "spreadPoints": spread_points,
            "tickTimeUtc": tick_utc.isoformat(timespec="milliseconds").replace("+00:00", "Z"),
            "tickAgeSeconds": age_seconds,
            "fresh": fresh,
            "specs": specs,
            "specWarnings": warnings,
            "candles": candles,
        }


class Handler(BaseHTTPRequestHandler):
    server_version = "AurumMT5Bridge/1.0"

    def _send(self, status: int, payload: dict) -> None:
        body = json.dumps(payload, separators=(",", ":")).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self) -> dict:
        try:
            size = max(0, min(int(self.headers.get("Content-Length", "0")), 16_384))
            value = json.loads(self.rfile.read(size) or b"{}")
            return value if isinstance(value, dict) else {}
        except (ValueError, json.JSONDecodeError):
            return {}

    def do_GET(self) -> None:  # noqa: N802 - BaseHTTPRequestHandler API
        parsed = urlparse(self.path)
        if parsed.path == "/api/health":
            self._send(200, health_snapshot())
            return
        if parsed.path == "/api/market":
            params = parse_qs(parsed.query)
            timeframe = params.get("timeframe", ["15m"])[0]
            self._send(200, market_snapshot(timeframe))
            return
        if parsed.path == "/api/status":
            self._send(200, {"service": "Aurum MT5 bridge", "readOnly": True, "serverTimeUtc": _now_iso()})
            return
        if parsed.path == "/api/chart/state":
            with _lock:
                self._send(200, dict(_chart_state))
            return
        if parsed.path == "/api/chart/command":
            params = parse_qs(parsed.query)
            try:
                after = int(params.get("after", ["0"])[0])
            except ValueError:
                after = 0
            with _lock:
                command = dict(_chart_command) if _chart_command_id > after else {}
                self._send(200, {"id": _chart_command_id if command else after, "command": command})
            return
        self._send(404, {"message": "Not found"})

    def do_POST(self) -> None:  # noqa: N802 - BaseHTTPRequestHandler API
        path = urlparse(self.path).path
        if path == "/api/connect":
            self._send(200, connect_mt5())
            return
        if path == "/api/chart/state":
            payload = self._read_json()
            with _lock:
                for key in ("activePage", "timeframe", "showEma", "showLevels", "fitContentRevision"):
                    if key in payload:
                        _chart_state[key] = payload[key]
                self._send(200, dict(_chart_state))
            return
        if path == "/api/chart/command":
            global _chart_command_id, _chart_command
            payload = self._read_json()
            command = {}
            timeframe = payload.get("timeframe")
            if timeframe is not None:
                if timeframe not in TIMEFRAMES:
                    self._send(400, {"message": "Unsupported timeframe. Use 5m, 15m, 1h, 4h, or 1d."})
                    return
                command["timeframe"] = timeframe
            for key in ("showEma", "showLevels", "fitContent", "openChart"):
                if key in payload:
                    if not isinstance(payload[key], bool):
                        self._send(400, {"message": f"{key} must be true or false."})
                        return
                    command[key] = payload[key]
            if not command:
                self._send(400, {"message": "Provide at least one chart-view change."})
                return
            with _lock:
                _chart_command_id += 1
                _chart_command = command
                self._send(200, {"id": _chart_command_id, "command": command})
            return
        if path == "/api/disconnect":
            global _connected, _connected_server, _connection_message
            with _lock:
                if _mt5 is not None:
                    try:
                        _mt5.shutdown()
                    except Exception:
                        pass
                _connected = False
                _connected_server = None
                _connection_message = "Disconnected by user."
            self._send(200, {"connected": False, "message": _connection_message})
            return
        self._send(404, {"message": "Not found"})

    def log_message(self, fmt: str, *args) -> None:
        print(f"[mt5-bridge] {fmt % args}", flush=True)


if __name__ == "__main__":
    read_local_env()
    httpd = ThreadingHTTPServer((HOST, PORT), Handler)
    httpd.daemon_threads = True
    print(f"Aurum read-only MT5 bridge listening on http://{HOST}:{PORT}", flush=True)
    print(f"Configured symbol: {SYMBOL} | Desktop terminal: {TERMINAL_PATH}", flush=True)
    print("The MT5 connection starts only after Connect MT5 is pressed in the app.", flush=True)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        if _mt5 is not None:
            try:
                _mt5.shutdown()
            except Exception:
                pass
        httpd.server_close()
