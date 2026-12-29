# Aurum XAUUSD Analyst

A responsive XAUUSD analysis workspace with an interactive TradingView Lightweight Chart, setup screening, and a local setup journal. It can read live bid/ask quotes and OHLC bars from an authenticated **Exness MT5 desktop terminal** through a read-only local bridge. The live feed is only shown as live when the connected terminal reports Exness and a recent broker tick.

If the bridge is unavailable or no fresh quote has arrived, the interface clearly returns to labeled sample data or marks the last broker quote stale. Never use sample or stale prices to trade.

## Run in VS Code on Windows

1. Install/open MetaTrader 5 desktop and sign in to your Exness Standard MT5 account. Keep the account login and password inside MT5; do not put them in this project or send them in chat. The account must expose `XAUUSDm` in Market Watch.
2. In the project folder, create the Python 3.12 environment and install the MetaQuotes connector:

   ```powershell
   py -3.12 -m venv .venv
   .\.venv\Scripts\python.exe -m pip install -r requirements.txt
   ```

3. Install the frontend and bridge dependencies, then start the chart, MT5 feed, and MCP bridge:

   ```powershell
   npm install
   npm run dev
   ```

4. Open the Vite URL in your browser, then click **Connect MT5**. The bridge attaches to the configured desktop terminal and verifies the connected broker is Exness before returning a quote.

## Public website

The public sample preview is deployed at [https://novpanha-dev.github.io/aurum-price-action-bridge/](https://novpanha-dev.github.io/aurum-price-action-bridge/). GitHub Pages builds and publishes it from `main`. The hosted preview uses sample data because MT5 and MCP run locally on your computer; use the local setup above for broker quotes and ChatGPT chart control.

The dashboard supports English and Khmer, a light/dark theme switch, chart zoom controls, and a fit-to-chart control. Entry, stop loss, and take profit appear after the local rules produce a directional BUY or SELL candidate. The levels are drawn on the chart and saved with a journal entry.

## Connect ChatGPT

This project includes a local MCP server at `http://127.0.0.1:8766/mcp`. It exposes:

- `get_market_data`: current broker bid/ask and up to 240 OHLC bars, with quote age and an explicit live/stale/disconnected status.
- `get_chart_state`: current chart timeframe and overlays.
- `set_chart_view`: change timeframe, show/hide EMA and support/resistance levels, fit loaded bars, and open the chart page.

The MCP server controls the TradingView Lightweight Charts view in the Aurum browser app. Keep `npm run dev` running and leave the app open. Connect MT5 in the app before asking ChatGPT for current broker data. ChatGPT can request a timeframe change; the app then loads bars for that timeframe from the same authenticated MT5 terminal.

To use it from ChatGPT web, connect the local MCP endpoint with OpenAI's Secure MCP Tunnel. Create or select a tunnel in Platform tunnel settings, run the current `tunnel-client` pointed at `http://127.0.0.1:8766/mcp`, then add a custom MCP server in ChatGPT with **Connection: Tunnel**. OpenAI's tunnel client requires a tunnel ID and runtime API key; enter those in its local setup and keep the client running while using the connector. The server itself stays bound to loopback and has no authentication because it is not exposed directly. Use only a tunnel you control.

Example prompts:

- “Use Aurum Price Action Bridge to get the latest 15m bars and summarize the swing structure. Tell me whether the quote is live or stale.”
- “Use Aurum Price Action Bridge to switch the chart to 1h, hide EMA, and fit all loaded candles.”

This MCP connection has no trade execution tool. The data source is the user's Exness broker feed; the bridge does not provide free market data on its own. TradingView Lightweight Charts is the open-source charting library embedded in this app, not an automation connection to the TradingView website.

The default terminal path is `C:\Program Files\MetaTrader\terminal64.exe`. If your Exness MT5 desktop is installed elsewhere, copy `.env.example` to `.env` and update `MT5_TERMINAL_PATH`. `.env` is ignored by Git. `npm run dev:ui` starts only the frontend, which remains in sample-data mode.

## Live feed details

- Symbol: `XAUUSDm` only; there is no silent fallback to another gold symbol.
- Quote: broker bid and ask, current floating spread, tick timestamp, and tick age.
- Chart: MT5 bars for 5m, 15m, 1h, 4h, or 1d.
- Interactive candlesticks, chart navigation, EMA overlays, support/resistance levels, and rule markers use TradingView Lightweight Charts. Required TradingView attribution is visible on the chart; license and notice copies are in `third-party/`.
- Broker specifications: digits, point, tick size, contract size, minimum lot, and volume step are read from MT5. Your provided values are shown as expected values and differences are called out.
- The MT5 bridge binds to `127.0.0.1`, exposes only quote/status endpoints, and contains no order placement function.
- Account number and password are not requested by this app and are not sent to the browser.

The MT5 Python package communicates with the installed desktop terminal. Android MT5 alone cannot host this local Python bridge. For an always-on hosted website later, the bridge would need to run on a secured Windows VPS with the Exness MT5 desktop logged in.

## Analysis and risk rules

The current analysis is a transparent deterministic rule preview based on EMA, RSI, MACD, ATR, and recent structure. It is not an LLM or a validated profitable strategy. The alignment score is not a probability of winning.

Each distinct BUY or SELL rule result is recorded automatically once per symbol, timeframe, direction, and signal bar in this browser's local journal. A later broker OHLC bar can resolve the plan as TP or SL. If the same bar's high and low cross both levels, the result is marked ambiguous because OHLC bars do not reveal which level was reached first. Outcomes can be corrected manually in the journal.

Live and demo win rates are calculated separately as `TP / (TP + SL)`. Pending, cancelled, and ambiguous results are excluded. The signal count is not an executed-trade count, and the journal is not synced between devices.

The 1:2R and 1:3R target profiles set the estimated take-profit distance. Stop loss uses the farther of 1.5 × ATR(14) or the recent 12-bar swing plus one tick; take profit uses the selected R ratio. Live plans use the connected symbol's tick size and price precision. Demo plans use the displayed precision as a sample only. These are reference levels for review and do not place orders or size a position.

A win rate is not evidence of a reliable strategy on its own. Selecting parameters against the same historical sample can overfit, and published FX studies report that apparent rule performance may weaken after transaction costs and out-of-sample checks. See [Backtest overfitting in financial markets](https://escholarship.org/uc/item/4hn4t174) and [FX technical trading rules can be profitable sometimes!](https://www.sciencedirect.com/science/article/pii/S1057521916301958).

News, economic-calendar events, order execution, and live account-fill verification are not connected.
