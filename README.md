# RAKSHA-X

**Detect. Defend. Dominate.**

RAKSHA-X is an AI-powered autonomous cyber defense platform that detects suspicious activity, investigates threats, visualizes attack propagation, estimates real-time blast radius, and coordinates intelligent containment and recovery operations.

A local, single-operator cybersecurity simulation set in 2099. All events, IPs and controls refer to synthetic data. No external network is scanned or modified.

## Quick start on Windows

Use Node.js 22.20 or newer. Open Launch.cmd in the extracted project directory. The launcher installs dependencies when missing, builds if needed and serves the UI and API together. If the browser loads before the server is ready, refresh it. Keep the console open. Close the server with Ctrl+C. If the optional virtual environment exists, the launcher also opens the detector in a minimized console. Close that console seperately.

## Manual setup

From the project directory in PowerShell, run

```powershell
npm ci
npm run build
npm start
```

For development, run `npm run dev`. It starts the API and Vite together; keep the terminal open while using the app.

Open http://127.0.0.1:5173 for Vite with hot reload. Its proxy forwards REST and Socket.IO traffic to port 4080. Run npm run build after source edits before using npm start again.

## Optional Python detector

Use Python 3.13. In a third terminal run

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn engine:app --host 127.0.0.1 --port 8070
```

Launch a new wave and inspect its latest incident to see the detector used. A local model combines an Isolation Forest with standardized deviations across eight synthetic features. It saves the reference samples in baseline.json and deterministically refits at startup. Archived records and requests that exceed 900 ms use the TypeScript Z-score detector. Scores, confidence and spread estimates are teaching heuristics with no real-world calibration.

## Configuration

No credentials are required. Set optional PowerShell environment variables before starting the API. The server reads process environment directly.

- `$env:MONGO_URI="mongodb://127.0.0.1:27017/raksha-x"` enables Mongoose snapshot persistence. The default is state.json in this directory. Startup connection failure falls back to that file.
- `$env:STATE_FILE="other-session.json"` selects another local snapshot.
- `$env:GEMINI_API_KEY="your-key"` enables optional server-side summarization of synthetic facts. This sends generated summaries to Google and may incur charges. Leave unset for the offline rule engine. GEMINI_MODEL defaults to gemini-2.5-flash. Commands and confirmations stay local.
- PORT sets the combined server port. Use 4080 with the supplied Vite proxy.

## Startup and interface

A Three.js voxel character walks along the progress bar, with a small pixel sprite fallback for browsers without WebGL. The character and progress fill share one position, and wait at each startup milestone until the app is ready. Select Skip animation once the app is ready or use Reload interface in System Settings to see it again. The loader appears at page load while the app connects, maps the session and prepares the interface. If the connection stalls for seven seconds, use Retry connection. The cinematic intro plays once per tab. Use System Settings to replay it or reload the interface. Reloading clears the temporary chat but keeps saved mission progress. The startup animation respects reduced motion. The loading soundtrack uses one shared audio player across the loading animation and cinematic introduction. Automatic playback is attempted, but browsers may require the visitor to choose Enable Sound. Notification sound effects are controlled separately.

Supply the original or properly licensed soundtrack at `public/audio/raksha-x-loading-theme.mp3`. No soundtrack or media file is currently included in the project; until one is supplied, the loading experience continues normally and the audio controls report that the soundtrack is unavailable. The player uses Vite's base URL so the same asset path works in development and on GitHub Pages under the repository's deployment path.

## Multiverse Map

Select a planet to see its nine systems. Each planet represents one universe. A blue arc groups operational links between two universes. A pink arc means at least one of those links starts at an at-risk node. A disconnected route appears dashed. The integrity dial measures the share of nodes without an active compromise. The stability percentage also accounts for anomaly severity.

Search by node ID, universe name, system type or incident category. Filters highlight matching nodes and narrow the directory. Select a result to inspect it or use its route icon to trace its four direct neighbors across universes. Double-clicking a node on desktop also opens its route. Zoom in and drag the map to pan. The center control restores the view. Reset clears filters and returns to all universes.

## Mission Control

Open Mission Control to resume the next unfinished objective, review completed missions and track XP. The campaign banner and rank display use local vector art. Motion follows your system preference for reduced motion on interface transitions.

## Judge walkthrough

1. Enter the command center. Select Guided demo and confirm the reset. It replaces the shared simulated session. Export first to keep prior activity.
2. The sequence plays the opening, shows the crisis and opens the map. Pause, continue, advance manually or exit with the bottom controls. Allow roughly three minutes for autoplay.
3. The Architect Breach targets Rogue Timeline. Watch the first wave for a few seconds before advancing manually. The investigation shows the observed values alongside normal levels.
4. RAKSHA-X AI explains the breach. The walkthrough isolates a node, contains the rest, shows integrity and downloads a JSON report. Allow the browser download if prompted.
5. For a manual demo, start Zero Hour in Attack Simulator. Open a new record in Incident Response, move it to Investigating, add a note and isolate the node. In Defense Protocols, select the incident again and restore it. Emergency containment stops propagation and leaves contained incidents open for recovery.
6. Ask RAKSHA-X AI to scan all universes or analyze Universe-07. Use the current node ID for isolation commands. Reports offers PDF and JSON snapshots. System Settings resets demo data and replays the intro.

## Project map

| Path | Responsibility |
| --- | --- |
| main.tsx, Mission.tsx, style.css, glass.css, neo.css | React views, routing, guided demo, reports and responsive interface |
| Atlas.tsx, World.tsx, atlas.css | Interactive network, procedural planets, node directory and connection tracing |
| Select.tsx, controls.css | Dropdown menus, navigation, incident list, focus and hover states |
| runner.ts, public/raksha-x.css | Voxel character, progress and loader layout |
| backgroundAudio.ts, public/audio/README.md | Shared loading soundtrack player and required audio asset location |
| public/favicon.svg | RAKSHA-X shield-and-X favicon |
| Globe.tsx | Three.js globe with locally bundled world-atlas geography |
| model.ts | Shared types, topology, scenario definitions and risk calculations |
| server.ts | Express, Socket.IO, telemetry, defense rules, persistence and RAKSHA-X AI |
| engine.py, requirements.txt | FastAPI scoring and Python dependencies |
| index.html, vite.config.ts, tsconfig.json | Browser entry point and build configuration |
| test.mjs | Chrome walkthrough with isolated test state |
| Launch.cmd | Windows launcher |

## Verification and limits

Run `npm run build` and `npm test` with Google Chrome installed and port 4689 available. The test starts an isolated Express instance, relays Chrome HTTP requests through Playwright and exercises Socket.IO polling. It resets only test-results/teststate.json. Screenshots go in test-results. Use WebGL2 for the rotating globe. With WebGL unavailable the app shows a flat map.

The prototype uses one shared session with no login or tenant isolation. Keep it on loopback. MongoDB stores a single snapshot instead of separate domain collections. The rolling log retains 500 entries and charts retain 60 samples. Chat history lasts until reload. Several defenses share containment or recovery transitions. Scenario paths and mission criteria are scripted. The seven markers represent fictional universes and carry no geographic attribution. The four characters use original vector insignia portraits. Report variants share the same underlying evidence, with different titles and PDF section ordering. The initial JS bundle is large because it includes the 3D, graph and chart libraries.
Run `node --import tsx scenarios.mjs` to test all six scenarios and direct Socket.IO WebSocket delivery on port 4690. This creates a separate snapshot in test-results.





