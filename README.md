# RAKSHA-X

**[Open the live simulator](https://raksha-x.vercel.app/) · [Run locally](docs/local-setup.md) · [Try the browser-only version](https://bhavishya-2007.github.io/DhoomsDay/)**

A defense server in the Rogue Timeline starts behaving strangely. It has four neighbors, including two outside its own timeline. Would you cut one connection or take the whole server offline?

We built RAKSHA-X for **Project Doomsday — The Multiverse Protocol** to let you try both decisions on the same network. All 63 systems are simulated. You can break a connection, see what changed and run the exercise again without touching a real device.

[![RAKSHA-X Command Center showing the network globe, threat level and active incidents](docs/images/dashboard.png)](https://raksha-x.vercel.app/)

## Start with NODE-55

Open **Multiverse Map**, pick **Rogue Timeline** and select **NODE-55**. The map goes from seven timelines to nine systems to the four links you actually need to look at.

| Seven timelines | Inside the Rogue Timeline |
| --- | --- |
| [![Seven connected planets in the Multiverse Map](docs/images/map.png)](docs/images/map.png) | [![Nine systems and their individual status indicators in U-07](docs/images/nodes.png)](docs/images/nodes.png) |

Here's the part that's easy to miss. NODE-55 connects to NODE-46, NODE-54, NODE-56 and NODE-01. A link tells you where to look next. You still need to check whether the neighbor is compromised.

[![Direct connections from NODE-55 to its four neighbors](docs/images/trace.png)](docs/images/trace.png)

### Try the same breach twice

1. In **Attack Simulator**, launch **The Architect Breach** against **Rogue Timeline**. Open the new incident and check which signal moved furthest from its baseline.
2. Ask **RAKSHA-X AI** to “Analyze Universe-07”. Compare its explanation with the connections on the map.
3. In **Defense Protocols**, quarantine a link. Check which routes remain and save the incident report.
4. Reset the demo in **System Settings** and repeat the scenario. This time, isolate the node. Compare the two reports.

Export anything you want to keep before resetting. For a guided version, choose **Guided demo** in the Command Center.

> **Why is a case still open at 100% integrity?** Integrity tracks the share of systems without an active compromise. A server can be isolated and still need recovery. The incident stays open so you can finish that work.

## How detection works

The simulator generates eight readings per system, including traffic, failed sign-ins and behavior drift. The scenario supplies the threat category. The detector measures how unusual the readings are.

The [live site](https://raksha-x.vercel.app/) scores events immediately with Z-scores, then sends the readings to a [Vercel function](api/intelligence.mjs) that runs **64 Isolation Forest trees** trained with scikit-learn. If the request fails, the local score stays visible. Open an incident to see which detector scored it.

The assistant uses the current simulation to explain incidents and suggest actions. You confirm containment yourself. Gemini summaries are optional. The scores are for practice and have not been calibrated on real attacks.

## Six scenarios to explore

Start with *The Architect Breach* for a single timeline, or try *Zero Hour* to see several timelines affected at once. The other four drills are *Timeline Collapse*, *Ghost Protocol*, *Dark Matter Injection* and *Rogue AI Awakening*.

[![Mission Control showing Operation Zero Hour, objectives and progress](docs/images/mission.png)](docs/images/mission.png)

## Run it yourself

Use Node.js 22.20 or newer. On Windows you can open [Launch.cmd](Launch.cmd) after cloning the repo.

```sh
git clone https://github.com/BHAVISHYA-2007/DhoomsDay.git
cd DhoomsDay
npm ci
npm run build
npm start
```

Open [localhost:4080](http://127.0.0.1:4080). No API key is required.

| Version | Detection | Where progress lives |
| --- | --- | --- |
| [Vercel](https://raksha-x.vercel.app/) | Server-side Isolation Forest with browser Z-score fallback | Browser storage |
| [GitHub Pages](https://bhavishya-2007.github.io/DhoomsDay/) | Browser Z-scores | Browser storage |
| Local Express and Socket.IO | Z-scores with an optional Python FastAPI detector | Local JSON or MongoDB |

See the [setup guide](docs/local-setup.md) for Python, environment variables, audio controls, tests and a walkthrough. Keep the local server on loopback because it shares one session without authentication.

### Where to look in the code

- [Atlas.tsx](Atlas.tsx) draws the map. [model.ts](model.ts) defines the 126 directed links and estimates exposure after an action.
- [engine.py](engine.py) trains the detector. [export_forest.py](export_forest.py) exports the trees for Vercel.
- [cloud.test.mjs](cloud.test.mjs) compares 56 sample scores against Python. This checks that both implementations agree, not how accurately they detect real attacks.
- [test.mjs](test.mjs) runs the Chrome walkthrough that captured the screenshots above.

Built by [Bhavishya](https://github.com/BHAVISHYA-2007) and [Jatin](https://github.com/jatinkhandelwal662-jk) for Track 1.
