<h1 align="center">
  <a href="https://raksha-x.vercel.app/"><img src="docs/images/raksha-x.png" alt="RAKSHA-X · The Multiverse Protocol" width="100%"></a>
</h1>

<p align="center">
  <strong>A cyber defense simulator where you decide which connections to cut.</strong>
</p>

<p align="center">
  <a href="https://raksha-x.vercel.app/"><strong>Launch RAKSHA-X ↗</strong></a>
  &nbsp; · &nbsp; <a href="#your-first-incident">Try a breach</a>
  &nbsp; · &nbsp; <a href="#run-locally">Run locally</a>
  &nbsp; · &nbsp; <a href="docs/local-setup.md">Developer guide</a>
</p>

<!-- <p align="center">
  <img src="https://img.shields.io/badge/7_timelines-54216F?style=flat-square" alt="7 timelines">
  <img src="https://img.shields.io/badge/63_systems-732696?style=flat-square" alt="63 systems">
  <img src="https://img.shields.io/badge/126_links-8542AB?style=flat-square" alt="126 directed links">
  <img src="https://img.shields.io/badge/6_scenarios-64309A?style=flat-square" alt="6 scenarios">
</p> -->

[![RAKSHA-X Command Center with the network globe, active incidents and system health](docs/images/dashboard.png)](https://raksha-x.vercel.app/)

## Your first incident

**NODE-55 is acting strangely. Would you cut one link or isolate the whole server?**

We built RAKSHA-X so you can try both. Everything happens on a simulated network, so you can take a server offline, see which routes disappear and start over without touching a real device.

| Step | What to try |
| :--- | :--- |
| **01 · Detect** | Open **Attack Simulator** and launch *The Architect Breach* in the Rogue Timeline. Compare the unusual reading with its baseline. |
| **02 · Trace** | Find **NODE-55** on the Multiverse Map. Three of its four neighbors belong to other timelines. Can you spot them? |
| **03 · Respond** | Ask RAKSHA-X AI to analyze Universe-07. Quarantine a link, export the report, then reset and try isolating the server instead. |

> [!TIP]
> Short on time? Choose **Guided demo** in Command Center for a three-minute walkthrough. Export any progress you want to keep before resetting.

## Behind the alert

The simulator generates eight signals per system. A Z-score tells us how far a reading moved from its baseline. On Vercel, a 64-tree Isolation Forest also checks how unusual the eight readings look together. Open an incident to see which detector scored it.

**The scenario supplies the threat label.** The score measures unusual behavior. It isn't a probability that a real attack occurred.

<details>
<summary><strong>Why can a case stay open at 100% integrity?</strong></summary>

Integrity counts systems without an active compromise. Isolating a server can stop the spread while leaving that server unavailable. You still need to restore it, reconnect it and close the incident.

</details>

<details>
<summary><strong>Explore the stack and deployment options</strong></summary>

| Component | What it does |
| --- | --- |
| **React · TypeScript · Vite** | Runs the console, mission progress and incident reports. |
| **Three.js** | Renders the globe. The [map](Atlas.tsx) and [network model](model.ts) handle connections and exposure estimates. |
| **Python · scikit-learn** | [Trains the forest](engine.py) and [exports its trees](export_forest.py) for server-side inference. |
| **Node.js · Express · Socket.IO** | Runs the local simulation and broadcasts telemetry. Local sessions use JSON or optional MongoDB. |

The [Vercel app](https://raksha-x.vercel.app/) calls a [serverless detector](api/intelligence.mjs) and keeps progress in your browser. The [GitHub Pages demo](https://bhavishya-2007.github.io/DhoomsDay/) runs entirely in the browser with Z-scores. Both work without a Gemini key.

</details>

## Run locally

Install Node.js 22.20 or newer. On Windows, you can open [Launch.cmd](Launch.cmd) after cloning the repository.

```sh
git clone https://github.com/BHAVISHYA-2007/DhoomsDay.git
cd DhoomsDay
npm ci
npm run build
npm start
```

Open [localhost:4080](http://127.0.0.1:4080). Keep this server local because it shares one session without authentication. The [developer guide](docs/local-setup.md) covers the optional Python detector, configuration and tests.

---

<p align="center">
  Built by <a href="https://github.com/BHAVISHYA-2007"><strong>Bhavishya</strong></a> and <a href="https://github.com/jatinkhandelwal662-jk"><strong>Jatin</strong></a> for Dunesday · Track 1
</p>
