import { createContext, useCallback, useContext, useState } from 'react'

const STORAGE_KEY = 'aurum.language.v1'

const km = {
  'MARKET INTELLIGENCE': 'ព័ត៌មានទីផ្សារ', 'Gold workspace': 'កន្លែងធ្វើការមាស', 'Personal account': 'គណនីផ្ទាល់ខ្លួន',
  WORKSPACE: 'កន្លែងធ្វើការ', MARKET: 'ទីផ្សារ', Overview: 'ទិដ្ឋភាពទូទៅ', 'Market chart': 'ក្រាហ្វទីផ្សារ',
  Setups: 'ផែនការជួញដូរ', Journal: 'កំណត់ត្រាជួញដូរ', 'Economic calendar': 'ប្រតិទិនសេដ្ឋកិច្ច', Settings: 'ការកំណត់',
  Workspace: 'កន្លែងធ្វើការ', 'Gold Spot': 'មាស Spot', 'Better decisions,': 'សម្រេចចិត្តបានល្អ', 'one signal at a time.': 'ម្តងមួយសញ្ញា។',
  'Analysis workspace': 'កន្លែងវិភាគ', 'DEMO ENVIRONMENT': 'បរិស្ថានសាកល្បង', 'Free workspace': 'គម្រោងឥតគិតថ្លៃ', Trader: 'អ្នកជួញដូរ',
  'Open navigation': 'បើកម៉ឺនុយ', 'Close navigation': 'បិទម៉ឺនុយ', 'Close menu': 'បិទម៉ឺនុយ', 'Open settings': 'បើកការកំណត់', 'Open chart': 'បើកក្រាហ្វ',
  Help: 'ជំនួយ', Notifications: 'ការជូនដំណឹង', Language: 'ភាសា', 'Light theme': 'ប្រើរូបរាងភ្លឺ', 'Dark theme': 'ប្រើរូបរាងងងឹត',
  'Data settings': 'ការកំណត់ទិន្នន័យ', 'EXNESS MT5': 'EXNESS MT5', 'STALE QUOTE': 'តម្លៃចាស់', 'DEMO DATA': 'ទិន្នន័យសាកល្បង', LIVE: 'ផ្ទាល់',
  SIMULATED: 'ទិន្នន័យសិប្បនិម្មិត', 'CHECK FEED': 'ពិនិត្យការតភ្ជាប់', 'Market overview': 'ទិដ្ឋភាពទីផ្សារ',
  'A clear view of the market. A calmer way to decide.': 'មើលទីផ្សារឱ្យច្បាស់ ដើម្បីសម្រេចចិត្តដោយស្ងប់ស្ងាត់។',
  'Market direction': 'ទិសដៅទីផ្សារ', Neutral: 'អព្យាក្រឹត', Bullish: 'ទិសឡើង', Bearish: 'ទិសចុះ',
  'Volatility (ATR 14)': 'ភាពប្រែប្រួល (ATR 14)', 'Sample bars': 'ទៀនសាកល្បង', 'RSI momentum': 'សន្ទុះ RSI',
  'Momentum elevated': 'សន្ទុះខ្លាំង', 'Momentum subdued': 'សន្ទុះខ្សោយ', 'Neutral zone': 'តំបន់អព្យាក្រឹត',
  'Signal alignment': 'ភាពស្របគ្នានៃសញ្ញា', 'Not win probability': 'មិនមែនជាភាគរយឈ្នះទេ', RULES: 'ច្បាប់វិភាគ', 'LIVE INPUT': 'ទិន្នន័យផ្ទាល់',
  'Price action': 'ចលនាតម្លៃ', 'Broker OHLC bars · selected timeframe': 'ទិន្នន័យ OHLC ពី broker · ស៊ុមពេលវេលាដែលបានជ្រើស',
  'Showing last broker bars; current quote is stale': 'បង្ហាញទៀនចុងក្រោយពី broker ប៉ុន្តែតម្លៃបច្ចុប្បន្នចាស់',
  'Illustrative candles generated locally · not a live market feed': 'ទៀនបង្កើតសម្រាប់មើលគំរូ · មិនមែនទិន្នន័យទីផ្សារផ្ទាល់',
  Levels: 'កម្រិតតម្លៃ', EMA: 'EMA', Candles: 'ទៀន', 'EXNESS LIVE': 'EXNESS ផ្ទាល់', SIMULATION: 'សាកល្បង',
  'Last received bars': 'ទៀនដែលទទួលបានចុងក្រោយ', 'Broker bars from': 'ទៀនពី broker', received: 'ទទួលបាន', 'just now': 'មុននេះបន្តិច',
  'The quote is stale; reconnect MT5 before using this price.': 'តម្លៃនេះចាស់ហើយ។ សូមភ្ជាប់ MT5 ម្តងទៀតមុនប្រើ។',
  'These sample bars are generated for interface preview. They do not represent current or historical XAUUSD prices.': 'ទៀនសាកល្បងនេះបង្កើតសម្រាប់បង្ហាញគេហទំព័រ។ វាមិនមែនជាតម្លៃ XAUUSD បច្ចុប្បន្ន ឬប្រវត្តិសាស្ត្រទេ។',
  'Zoom in': 'ពង្រីក', 'Zoom out': 'បង្រួម', 'Fit chart': 'បង្ហាញក្រាហ្វទាំងមូល', 'Chart controls': 'ការគ្រប់គ្រងក្រាហ្វ',
  'Analysis snapshot': 'សង្ខេបការវិភាគ', 'LIVE RULE PREVIEW': 'ការវិភាគច្បាប់ · ផ្ទាល់', 'RULE-BASED DEMO': 'ការវិភាគច្បាប់ · សាកល្បង',
  'Live MT5 bars · no connected AI service': 'ទៀន MT5 ផ្ទាល់ · មិនមានសេវា AI ភ្ជាប់ទេ', 'Sample bars · no connected AI service': 'ទៀនសាកល្បង · មិនមានសេវា AI ភ្ជាប់ទេ',
  'MARKET BIAS': 'ទិសដៅទីផ្សារ', 'Wait for confirmation': 'រង់ចាំការបញ្ជាក់', bias: 'ទិសដៅ', 'alignment score': 'ពិន្ទុភាពស្របគ្នា',
  'Demo rules compare EMA, RSI and MACD alignment. This score is not win probability.': 'ច្បាប់សាកល្បងប្រៀបធៀប EMA, RSI និង MACD។ ពិន្ទុនេះមិនមែនជាឱកាសឈ្នះទេ។',
  'Local rules compare broker-bar EMA, RSI and MACD alignment. This score is not win probability.': 'ច្បាប់ក្នុងកម្មវិធីប្រៀបធៀប EMA, RSI និង MACD ពីទិន្នន័យ broker។ ពិន្ទុនេះមិនមែនជាឱកាសឈ្នះទេ។',
  'Trend alignment': 'ភាពស្របគ្នានៃនិន្នាការ', 'Leaning bullish': 'មានទំនោរឡើង', 'Leaning bearish': 'មានទំនោរចុះ', Mixed: 'ចម្រុះ',
  Strong: 'ខ្លាំង', Weak: 'ខ្សោយ', Moderate: 'មធ្យម', Elevated: 'ខ្ពស់',
  'TRADE PLAN': 'ផែនការជួញដូរ', 'LEVELS READY': 'មានកម្រិតតម្លៃ', 'DEMO ONLY': 'សាកល្បងប៉ុណ្ណោះ', 'NOT ACTIVE': 'មិនទាន់សកម្ម',
  Entry: 'តម្លៃចូល', 'Stop loss': 'Stop Loss', 'Take profit': 'Take Profit', 'Automated rule estimate · review before use': 'តម្លៃប៉ាន់ស្មានតាមច្បាប់ · សូមពិនិត្យមុនប្រើ',
  'based on ATR and recent swing structure': 'គណនាតាម ATR និងចលនាតម្លៃថ្មីៗ', 'No directional candidate': 'មិនទាន់មានទិសដៅច្បាស់',
  'Risk levels not calculated': 'មិនទាន់គណនាកម្រិតហានិភ័យ', 'Price levels appear after a directional rule result.': 'កម្រិតតម្លៃនឹងបង្ហាញនៅពេលច្បាប់វិភាគរកឃើញទិសដៅ។',
  'View setup details': 'មើលព័ត៌មានផែនការ', 'Technical indicators': 'សូចនាករបច្ចេកទេស', '14 indicators': 'សូចនាករ ១៤',
  'Calculated from Exness MT5 bars': 'គណនាពីទៀន Exness MT5', 'Calculated from simulated candles': 'គណនាពីទៀនសាកល្បង',
  'Bullish momentum': 'សន្ទុះឡើង', 'Bearish momentum': 'សន្ទុះចុះ', 'Inside neutral range': 'ស្ថិតក្នុងជួរអព្យាក្រឹត',
  'Short-term alignment': 'ភាពស្របគ្នារយៈពេលខ្លី', 'Long trend': 'និន្នាការរយៈពេលវែង', Above: 'ខ្ពស់ជាង', Below: 'ទាបជាង',
  'Need 200 bars': 'ត្រូវការទៀន ២០០', 'Price vs. long EMA': 'តម្លៃធៀបនឹង EMA វែង', 'Momentum cross': 'ការប្រសព្វសន្ទុះ',
  Positive: 'វិជ្ជមាន', Negative: 'អវិជ្ជមាន', 'Average candle range': 'ជួរតម្លៃមធ្យមក្នុងមួយទៀន', Unavailable: 'មិនមានទិន្នន័យ',
  'Need provider volume': 'ត្រូវការទិន្នន័យ volume', 'Structure & liquidity': 'រចនាសម្ព័ន្ធ និងសាច់ប្រាក់',
  'Heuristics from Exness MT5 bars': 'ការប៉ាន់ស្មានពីទៀន Exness MT5', 'Heuristic preview from sample candles': 'ការប៉ាន់ស្មានពីទៀនសាកល្បង',
  'MARKET STRUCTURE': 'រចនាសម្ព័ន្ធទីផ្សារ', 'LIVE BARS': 'ទៀនផ្ទាល់', DEMO: 'សាកល្បង',
  'Potential resistance': 'តំបន់ទប់តម្លៃ', 'Potential support': 'តំបន់គាំទ្រតម្លៃ',
  'Zones are price-range heuristics, not confirmed institutional activity.': 'តំបន់ទាំងនេះជាការប៉ាន់ស្មានពីជួរតម្លៃ មិនមែនសកម្មភាពស្ថាប័នដែលបានបញ្ជាក់ទេ។',
  'NOT CONNECTED': 'មិនទាន់ភ្ជាប់', 'USD and gold-sensitive events': 'ព្រឹត្តិការណ៍ដែលអាចប៉ះពាល់ USD និងមាស',
  'Connect a calendar provider': 'ភ្ជាប់ប្រភពប្រតិទិន', 'Upcoming events and impact ratings will appear here after setup.': 'ព្រឹត្តិការណ៍និងកម្រិតឥទ្ធិពលនឹងបង្ហាញនៅទីនេះក្រោយដំឡើង។',
  'No current events are being displayed because no news feed is connected.': 'មិនមានព្រឹត្តិការណ៍បច្ចុប្បន្នទេ ព្រោះមិនទាន់ភ្ជាប់ព័ត៌មាន។',
  'Recent activity': 'សកម្មភាពថ្មីៗ', 'Setup tracking saved on this device': 'ផែនការរក្សាទុកក្នុងឧបករណ៍នេះ', 'View journal': 'មើលកំណត់ត្រា',
  'No setups journaled yet': 'មិនទាន់មានផែនការកត់ត្រា', 'Review a setup and save it to start tracking its outcome.': 'ពិនិត្យផែនការមួយ ហើយរក្សាទុក ដើម្បីតាមដានលទ្ធផល។',
  'Connected to Exness MT5': 'បានភ្ជាប់ Exness MT5', 'Exness MT5 quote is stale': 'តម្លៃ Exness MT5 ចាស់', 'Connect your Exness MT5 terminal': 'ភ្ជាប់ MT5 របស់ Exness',
  'Open the Exness MT5 desktop terminal and sign in. This connector reads XAUUSDm bid/ask and bars only.': 'បើកកម្មវិធី Exness MT5 លើកុំព្យូទ័រ ហើយចូលគណនី។ ការភ្ជាប់នេះអានតែ bid/ask និងទៀន XAUUSDm ប៉ុណ្ណោះ។',
  'LIVE FEED': 'ទិន្នន័យផ្ទាល់', STALE: 'ចាស់', 'MT5 REQUIRED': 'ត្រូវការ MT5', 'Connecting…': 'កំពុងភ្ជាប់…', Disconnect: 'ផ្តាច់', 'Reconnect MT5': 'ភ្ជាប់ MT5 ម្តងទៀត', 'Connect MT5': 'ភ្ជាប់ MT5',
  'WORKSPACE CONFIGURATION': 'ការកំណត់កន្លែងធ្វើការ', 'Manage data sources and analysis preferences.': 'គ្រប់គ្រងប្រភពទិន្នន័យ និងចំណូលចិត្តវិភាគ។', 'EXNESS MT5 CONNECTED': 'បានភ្ជាប់ EXNESS MT5', 'DEMO MODE': 'របៀបសាកល្បង',
  'Market data': 'ទិន្នន័យទីផ្សារ', 'Exness MT5 terminal connection': 'ការភ្ជាប់កម្មវិធី Exness MT5', CONNECTED: 'បានភ្ជាប់', DISCONNECTED: 'បានផ្តាច់',
  'Connection status': 'ស្ថានភាពការភ្ជាប់', 'Open and sign in to the Exness MT5 desktop terminal, then connect.': 'បើក និងចូលកម្មវិធី Exness MT5 លើកុំព្យូទ័រ រួចចុចភ្ជាប់។', READY: 'រួចរាល់', Instrument: 'ឧបករណ៍', 'Broker feed symbol': 'និមិត្តសញ្ញាពី broker', 'Account type': 'ប្រភេទគណនី', 'Provided account profile': 'ព័ត៌មានគណនីដែលបានផ្តល់', Standard: 'ស្តង់ដារ',
  'The local bridge only reads quotes and bars. It does not expose order placement or account passwords.': 'Bridge ក្នុងម៉ាស៊ីនអានតែតម្លៃនិងទៀន។ វាមិនអាចបញ្ជាទិញ ឬមើលពាក្យសម្ងាត់គណនីទេ។', 'Disconnect terminal': 'ផ្តាច់ MT5', 'Connect Exness MT5': 'ភ្ជាប់ Exness MT5',
  'Broker specifications': 'លក្ខណៈបច្ចេកទេស broker', 'Read from the connected MT5 symbol': 'អានពីនិមិត្តសញ្ញា MT5 ដែលបានភ្ជាប់', TERMINAL: 'កម្មវិធី MT5', 'USER PROVIDED': 'អ្នកប្រើបានផ្តល់',
  'Digits / point': 'ខ្ទង់ទសភាគ / point', 'Price precision reported by MT5': 'ភាពត្រឹមត្រូវតម្លៃដែល MT5 ផ្តល់', 'Contract size': 'ទំហំកិច្ចសន្យា', 'Per standard lot': 'ក្នុងមួយ lot ស្តង់ដារ',
  'Minimum lot / volume step': 'Lot អប្បបរមា / ជំហាន volume', 'Broker-reported volume constraints': 'ដែនកំណត់ volume ពី broker', Spread: 'Spread', 'Read from current bid and ask': 'អានពី bid និង ask បច្ចុប្បន្ន', Floating: 'ប្រែប្រួល',
  'Reward target profile: 1:2R or 1:3R. Pip sizing remains disabled until MT5 tick size and your pip convention agree.': 'កំណត់គោលដៅ 1:2R ឬ 1:3R។ ការគណនា pip បិទរហូតដល់ទំហំ tick និងវិធីរាប់ pip ត្រូវគ្នា។',
  'News and calendar': 'ព័ត៌មាន និងប្រតិទិន', 'Economic event context': 'ព័ត៌មានអំពីព្រឹត្តិការណ៍សេដ្ឋកិច្ច', 'Calendar provider': 'ប្រភពប្រតិទិន', 'No economic calendar source is configured. Event cards stay unavailable until a news feed is connected.': 'មិនទាន់កំណត់ប្រភពប្រតិទិនទេ។ ព្រឹត្តិការណ៍នឹងមិនបង្ហាញទាល់តែភ្ជាប់ព័ត៌មាន។', Pending: 'កំពុងរង់ចាំ',
  'XAUUSD WORKSPACE': 'កន្លែងធ្វើការ XAUUSD', 'This view is ready for connected data': 'ទំព័រនេះរួចរាល់សម្រាប់ទិន្នន័យដែលបានភ្ជាប់', 'Price charts and technical analysis use the Exness MT5 feed after the terminal connects. Calendar events need a separate provider.': 'ក្រាហ្វនិងការវិភាគបច្ចេកទេសប្រើទិន្នន័យ Exness MT5 ក្រោយភ្ជាប់កម្មវិធី។ ប្រតិទិនត្រូវការប្រភពផ្សេង។', 'Read-only MT5 bridge': 'Bridge MT5 សម្រាប់អានតែប៉ុណ្ណោះ', 'Trade execution is not enabled': 'មិនអាចបញ្ជាទិញបានទេ',
  'Help and data notes': 'ជំនួយ និងព័ត៌មានទិន្នន័យ', 'The alignment score is a rule summary, not win probability. Entry, stop loss and take profit are estimates for review, not broker orders.': 'ពិន្ទុស្របគ្នាជាសេចក្តីសង្ខេបតាមច្បាប់ មិនមែនឱកាសឈ្នះទេ។ Entry, Stop Loss និង Take Profit ជាតម្លៃប៉ាន់ស្មាន មិនមែនបញ្ជាទិញទៅ broker ទេ។',
  'Use the timeframe tabs, EMA and Levels controls, plus/minus zoom buttons, or Fit chart.': 'ជ្រើសស៊ុមពេលវេលា ហើយប្រើ EMA, កម្រិតតម្លៃ, ពង្រីក/បង្រួម ឬបង្ហាញក្រាហ្វទាំងមូល។', 'Data source': 'ប្រភពទិន្នន័យ', 'The hosted preview uses sample data. The local app reads Exness MT5 after you connect the terminal.': 'គេហទំព័រអនឡាញប្រើទិន្នន័យសាកល្បង។ កម្មវិធីក្នុងម៉ាស៊ីនអាន Exness MT5 ក្រោយពេលភ្ជាប់។', 'Feed status': 'ស្ថានភាពទិន្នន័យ', 'No new notifications': 'មិនមានការជូនដំណឹងថ្មី', Close: 'បិទ',
  'DECISION WORKSPACE': 'កន្លែងសម្រេចចិត្ត', 'Review rule alignment, record a setup, and track what happened next.': 'ពិនិត្យច្បាប់វិភាគ កត់ត្រាផែនការ និងតាមដានលទ្ធផល។', 'CURRENT RULE SCREEN': 'លទ្ធផលច្បាប់បច្ចុប្បន្ន', 'setup candidate': 'ផែនការដែលអាចពិនិត្យ',
  'The 200-bar trend filter is unavailable, so the engine will not produce a directional setup yet.': 'មិនមានទៀន ២០០ សម្រាប់ពិនិត្យនិន្នាការទេ ដូច្នេះមិនទាន់អាចបង្កើតទិសដៅផែនការបាន។',
  'The selected rules do not agree strongly enough to create a directional setup. Keep it on watch and wait for another bar.': 'ច្បាប់ដែលបានជ្រើសមិនទាន់ស្របគ្នាគ្រប់គ្រាន់ទេ។ សូមរង់ចាំទៀនបន្ទាប់។',
  'Conditions pass the local rule screen on': 'លក្ខខណ្ឌឆ្លងកាត់ការពិនិត្យតាមច្បាប់នៅ', 'This is a candidate for review, not a validated trade signal.': 'នេះជាផែនការសម្រាប់ពិនិត្យ មិនមែនជាសញ្ញាជួញដូរដែលបានផ្ទៀងផ្ទាត់ទេ។',
  ENTRY: 'តម្លៃចូល', TIMEFRAME: 'ស៊ុមពេលវេលា', 'Current MT5 quote': 'តម្លៃ MT5 បច្ចុប្បន្ន', 'Sample price · demo only': 'តម្លៃសាកល្បង · សម្រាប់ demo', 'Reference price': 'តម្លៃយោង', 'RULE ALIGNMENT': 'ភាពស្របគ្នានៃច្បាប់', STRUCTURE: 'រចនាសម្ព័ន្ធ', 'EMA-based heuristic': 'ការប៉ាន់ស្មានតាម EMA', 'TARGET PROFILE': 'ទម្រង់គោលដៅ', 'Reward ratio': 'អនុបាតហានិភ័យ/គោលដៅ',
  'Entry, SL and TP use ATR and recent swing levels. Treat them as estimates and review before use.': 'Entry, SL និង TP គណនាតាម ATR និងចលនាតម្លៃថ្មីៗ។ វាជាការប៉ាន់ស្មាន សូមពិនិត្យមុនប្រើ។', 'Reconnect feed': 'ភ្ជាប់ទិន្នន័យម្តងទៀត', 'No directional setup': 'មិនទាន់មានផែនការតាមទិស', 'Levels unavailable': 'មិនមានកម្រិតតម្លៃ', 'Already in journal': 'មានក្នុងកំណត់ត្រារួច', 'Add to journal': 'បន្ថែមក្នុងកំណត់ត្រា',
  'Why this setup is here': 'មូលហេតុដែលមានផែនការនេះ', 'Calculated from current Exness MT5 bars': 'គណនាពីទៀន Exness MT5 បច្ចុប្បន្ន', 'Calculated from sample candles': 'គណនាពីទៀនសាកល្បង', 'EMA 20 / 50 alignment': 'ភាពស្របគ្នា EMA 20 / 50', 'RSI confirmation': 'ការបញ្ជាក់ពី RSI', 'MACD momentum': 'សន្ទុះ MACD', 'Structure filter': 'តម្រងរចនាសម្ព័ន្ធ', 'Supports the current bias': 'គាំទ្រទិសដៅបច្ចុប្បន្ន', 'Does not confirm this bias': 'មិនបញ្ជាក់ទិសដៅនេះ', 'Rules are deterministic and explainable. No connected AI service or verified performance record is available.': 'លទ្ធផលច្បាប់មានលំដាប់ច្បាស់ និងអាចពន្យល់បាន។ មិនមានសេវា AI ឬប្រវត្តិលទ្ធផលដែលបានផ្ទៀងផ្ទាត់ទេ។',
  'Risk plan': 'ផែនការហានិភ័យ', 'Selected target-to-risk ratio': 'អនុបាតគោលដៅធៀបនឹងហានិភ័យ', 'Target profile': 'ទម្រង់គោលដៅ', 'Wait for a directional result before levels can be calculated.': 'រង់ចាំលទ្ធផលទិសដៅ មុនគណនាកម្រិតតម្លៃ។', 'A current, non-stale quote and a directional result are required to calculate levels.': 'ត្រូវការតម្លៃបច្ចុប្បន្នដែលមិនចាស់ និងលទ្ធផលទិសដៅ ដើម្បីគណនាកម្រិតតម្លៃ។', 'Manual setup tracking only. No orders are sent to MT5.': 'តាមដានផែនការដោយដៃប៉ុណ្ណោះ។ មិនផ្ញើបញ្ជាទៅ MT5 ទេ។', 'Setup journal': 'កំណត់ត្រាផែនការ', 'Saved locally in this browser': 'រក្សាទុកក្នុង browser នេះ', 'setup recorded': 'ផែនការបានកត់ត្រា', 'setups recorded': 'ផែនការបានកត់ត្រា', 'Open Journal to update outcomes.': 'បើកកំណត់ត្រា ដើម្បីកែសម្រួលលទ្ធផល។', 'No saved setups yet': 'មិនទាន់មានផែនការរក្សាទុក', 'Save a directional candidate to start tracking.': 'រក្សាទុកផែនការតាមទិស ដើម្បីចាប់ផ្តើមតាមដាន។',
  'REVIEW · LEARN · REFINE': 'ពិនិត្យ · រៀន · កែលម្អ', 'Trading journal': 'កំណត់ត្រាជួញដូរ', 'Track setup outcomes on this device. Records are manual and are not verified against MT5 trades.': 'តាមដានលទ្ធផលផែនការនៅឧបករណ៍នេះ។ កំណត់ត្រាបញ្ចូលដោយដៃ ហើយមិនបានផ្ទៀងផ្ទាត់ជាមួយប្រតិបត្តិការ MT5 ទេ។', 'Review setups': 'ពិនិត្យផែនការ', 'TOTAL ENTRIES': 'ចំនួនកំណត់ត្រា', 'Saved in this browser': 'រក្សាទុកក្នុង browser នេះ', WATCHING: 'កំពុងតាមដាន', 'Awaiting manual outcome': 'រង់ចាំបញ្ចូលលទ្ធផលដោយដៃ', CLOSED: 'បានបិទ', 'Manually marked': 'បានសម្គាល់ដោយដៃ', 'DATA SOURCE': 'ប្រភពទិន្នន័យ', live: 'ផ្ទាល់', 'demo record': 'កំណត់ត្រា demo', 'demo records': 'កំណត់ត្រា demo', 'Setup history': 'ប្រវត្តិផែនការ', 'Update the status and add a note when you review an outcome.': 'កែស្ថានភាព និងបន្ថែមចំណាំពេលពិនិត្យលទ្ធផល។', 'Save a directional setup to begin your journal.': 'រក្សាទុកផែនការតាមទិស ដើម្បីចាប់ផ្តើមកំណត់ត្រា។', 'LOCAL STORAGE': 'រក្សាទុកក្នុងឧបករណ៍', RECORDED: 'បានកត់ត្រា', 'PAIR / TF': 'គូ / TF', BIAS: 'ទិសដៅ', 'STOP LOSS': 'Stop Loss', 'TAKE PROFIT': 'Take Profit', SOURCE: 'ប្រភព', STATUS: 'ស្ថានភាព', 'PLANNED R': 'គោលដៅ R', NOTES: 'ចំណាំ', 'Target reached': 'ដល់គោលដៅ', 'Stopped out': 'ប៉ះ Stop Loss', Cancelled: 'បានបោះបង់', Watching: 'កំពុងតាមដាន', Unresolved: 'មិនទាន់សម្រេច', 'Manual log': 'កត់ត្រាដោយដៃ', 'Add note': 'បន្ថែមចំណាំ', 'Delete this journal entry?': 'លុបកំណត់ត្រានេះឬ?', 'Delete journal entry': 'លុបកំណត់ត្រា', Actions: 'សកម្មភាព', 'Update status for': 'កែស្ថានភាព', 'Notes for': 'ចំណាំសម្រាប់', Planned: 'គ្រោងទុក', 'Planned -1R': 'គ្រោងទុក -1R',
  'Your journal starts with a setup review': 'កំណត់ត្រាចាប់ផ្តើមពីការពិនិត្យផែនការ', 'When the rules produce a BUY or SELL candidate, save it from Setups. You can then mark its outcome here.': 'ពេលច្បាប់បង្ហាញ BUY ឬ SELL សូមរក្សាទុកក្នុងផែនការ។ បន្ទាប់មកអាចសម្គាល់លទ្ធផលនៅទីនេះ។', 'Open setups': 'បើកផែនការ', 'R results are bookkeeping labels based on your selected target ratio. They do not include spread, slippage, or verified account fills.': 'លទ្ធផល R ជាការកត់ត្រាតាមអនុបាតដែលបានជ្រើស។ មិនរាប់បញ្ចូល spread, slippage ឬតម្លៃប្រតិបត្តិការដែលបានផ្ទៀងផ្ទាត់ទេ។',
  'DEMO PRICE': 'តម្លៃសាកល្បង', 'LIVE BID': 'Bid ផ្ទាល់', 'LAST BID · STALE': 'Bid ចុងក្រោយ · ចាស់', ASK: 'Ask', 'FLOATING SPREAD': 'Spread បច្ចុប្បន្ន', 'Account quote unavailable': 'មិនមានតម្លៃគណនី', 'Sample workspace · no live broker connection': 'គម្រោងសាកល្បង · មិនបានភ្ជាប់ broker ផ្ទាល់', 'Demo feed': 'ទិន្នន័យសាកល្បង', 'MT5 feed': 'ទិន្នន័យ MT5', 'visible bars': 'ទៀនដែលបង្ហាញ', Tick: 'Tick', 'Read from bid / ask': 'អានពី bid / ask', 'points · broker feed': 'points · ទិន្នន័យ broker', 'Data status': 'ស្ថានភាពទិន្នន័យ', simulated: 'សាកល្បង',
  'Read-only market analysis. This app does not place MT5 orders.': 'ការវិភាគអានតែទិន្នន័យ។ កម្មវិធីនេះមិនបញ្ជាទិញ MT5 ទេ។', 'Sample data only until Exness MT5 connects. Not a live quote.': 'ប្រើតែទិន្នន័យសាកល្បង រហូតដល់ភ្ជាប់ Exness MT5។ មិនមែនតម្លៃផ្ទាល់ទេ។',
  'Mild bullish structure': 'រចនាសម្ព័ន្ធមានទំនោរឡើងបន្តិច', 'Mild bearish structure': 'រចនាសម្ព័ន្ធមានទំនោរចុះបន្តិច', 'Balanced structure': 'រចនាសម្ព័ន្ធមានតុល្យភាព',
}

const extraKm = {
  Volatility: 'ភាពប្រែប្រួល',
  'Live MT5 bars · no connected AI service': 'ទៀន MT5 ផ្ទាល់ · មិនមានសេវា AI ភ្ជាប់ទេ',
  'Sample bars · no connected AI service': 'ទៀនសាកល្បង · មិនមានសេវា AI ភ្ជាប់ទេ',
  'Short-term alignment': 'ភាពស្របគ្នារយៈពេលខ្លី',
  Exness: 'Exness',
  'Entry, SL and TP use ATR and recent swing levels. Treat them as estimates and review before use.': 'Entry, SL និង TP គណនាតាម ATR និងចលនាតម្លៃថ្មីៗ។ វាជាការប៉ាន់ស្មាន សូមពិនិត្យមុនប្រើ។',
  'Connect an event provider to see USD and gold-sensitive releases.': 'ភ្ជាប់ប្រភពព្រឹត្តិការណ៍ ដើម្បីមើលព័ត៌មានដែលអាចប៉ះពាល់ USD និងមាស។',
  'Signal history will be available after a verified market feed is connected.': 'ប្រវត្តិសញ្ញានឹងមានក្រោយភ្ជាប់ប្រភពទីផ្សារដែលបានផ្ទៀងផ្ទាត់។',
  'No trades have been logged in this workspace.': 'មិនទាន់មានប្រតិបត្តិការកត់ត្រានៅកន្លែងធ្វើការនេះទេ។',
  'Workspace details and controls.': 'ព័ត៌មាននិងការគ្រប់គ្រងកន្លែងធ្វើការ។',
  'Open the Exness MT5 desktop terminal and sign in. This connector reads XAUUSDm bid/ask and bars only.': 'បើកកម្មវិធី Exness MT5 លើកុំព្យូទ័រ ហើយចូលគណនី។ ការភ្ជាប់នេះអានតែ bid/ask និងទៀន XAUUSDm ប៉ុណ្ណោះ។',
  'Open and sign in to the Exness MT5 desktop terminal, then connect.': 'បើក និងចូលកម្មវិធី Exness MT5 លើកុំព្យូទ័រ រួចចុចភ្ជាប់។',
  'Start the local Exness MT5 bridge. See README for setup.': 'ចាប់ផ្តើម bridge Exness MT5 ក្នុងម៉ាស៊ីន។ មើល README សម្រាប់វិធីដំឡើង។',
  'This hosted preview is sample-data only. Run the project locally to connect Exness MT5.': 'គេហទំព័រនេះប្រើទិន្នន័យសាកល្បងប៉ុណ្ណោះ។ ដំណើរការកម្មវិធីក្នុងម៉ាស៊ីនដើម្បីភ្ជាប់ Exness MT5។',
  'Local MT5 bridge is not available. Run npm install and npm run dev after Python setup.': 'មិនមាន bridge MT5 ក្នុងម៉ាស៊ីនទេ។ ដំឡើង Python រួចដំណើរការ npm install និង npm run dev។',
  'Could not connect to the MT5 terminal.': 'មិនអាចភ្ជាប់ទៅកម្មវិធី MT5 បានទេ។',
  'Disconnected by user. The dashboard has returned to clearly marked sample data.': 'អ្នកបានផ្តាច់ការភ្ជាប់។ ផ្ទាំងព័ត៌មានត្រឡប់ទៅទិន្នន័យសាកល្បងវិញ។',
  'Open a calendar provider to see events.': 'ភ្ជាប់ប្រភពប្រតិទិន ដើម្បីមើលព្រឹត្តិការណ៍។',
  'A broker quote is available, but this timeframe is using sample bars for analysis.': 'មានតម្លៃពី broker ប៉ុន្តែការវិភាគស៊ុមពេលវេលានេះប្រើទៀនសាកល្បង។',
  'Quote + sample bars': 'តម្លៃ broker + ទៀនសាកល្បង',
  'Quote · sample chart': 'តម្លៃ broker · ក្រាហ្វសាកល្បង',
  'Levels use MT5 tick size and price precision when connected. They are estimates for review only; position sizing and order placement are not enabled.': 'កម្រិតតម្លៃប្រើទំហំ tick និងភាពត្រឹមត្រូវពី MT5 នៅពេលភ្ជាប់។ វាជាតម្លៃប៉ាន់ស្មានសម្រាប់ពិនិត្យប៉ុណ្ណោះ មិនមានការកំណត់ទំហំប្រតិបត្តិការ ឬបញ្ជាទិញទេ។',
}

const LanguageContext = createContext(null)

export function I18nProvider({ children }) {
  const [language, setLanguageState] = useState(() => window.localStorage.getItem(STORAGE_KEY) === 'km' ? 'km' : 'en')
  const setLanguage = useCallback((nextLanguage) => {
    const next = nextLanguage === 'km' ? 'km' : 'en'
    window.localStorage.setItem(STORAGE_KEY, next)
    setLanguageState(next)
  }, [])
  const t = useCallback((text) => language === 'km' ? (km[text] ?? extraKm[text] ?? text) : text, [language])
  return <LanguageContext.Provider value={{ language, setLanguage, t }}>{children}</LanguageContext.Provider>
}

export function useI18n() {
  const context = useContext(LanguageContext)
  if (!context) throw new Error('useI18n must be used inside I18nProvider')
  return context
}
