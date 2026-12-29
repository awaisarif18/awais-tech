export type ProjectKind = "survey" | "travel" | "build" | "trade" | "clinic" | "undo";

export type CaseText = string | (string | { strong: string; tone?: "result" })[];

type Project = {
  slug: string;
  kind: ProjectKind;
  title: string;
  summary: string;
  /** The result in one line, for the homepage and /projects. */
  proof: string;
  context: string;
  premise: string;
  search: { title: string; description: string };
  caption: string;
  status?: string;
  videoUrl?: string | null;
  actions: { label: string; href: string }[];
  service?: { href: string; label: string };
  /** The second part is the icon's file name in public/images/tech, if there is one. */
  tools: [name: string, icon?: string][];
  skills: string[];
  /** The story, one step for each stop along the thread. app/components/case/scenes.tsx adds a drawing to some of them, by number. */
  steps: { title: string; body: CaseText[] }[];
  booking: { title: string; description: string };
};

export const mintTradesUrl = "https://minttrades.awaisarif.tech/";
export const surveyLiveAppUrl = "https://thematic-analysis-awais.streamlit.app/";

export const projects: Project[] = [
  {
    slug: "survey-theme-analysis",
    kind: "survey",
    title: "Survey Theme Analysis",
    summary: "Find recurring themes in feedback and inspect the clause behind each tag.",
    proof: "80% theme matching · 94% sentiment accuracy",
    context: "Internal evaluation · 500 open-ended responses",
    premise: "Turn hundreds of open-ended responses into themes you can check against what people actually said.",
    search: {
      title: "Survey Theme and Sentiment Analysis",
      description: "A Python and Streamlit tool for open-ended survey analysis. See how it groups themes, scores sentiment by clause, and lets analysts correct tags.",
    },
    caption: "The flavour clause gets a positive tag. The packaging clause gets a negative one.",
    actions: [
      { label: "Open Live App", href: surveyLiveAppUrl },
    ],
    service: { href: "/survey-analysis", label: "Survey Analysis Service" },
    tools: [["Streamlit", "streamlit"], ["spaCy", "spacy"], ["Python", "python"], ["Transformers", "huggingface"], ["scikit-learn", "scikitlearn"]],
    skills: ["Aspect-based sentiment", "Agglomerative clustering", "Local model inference", "Analyst review workflows"],
    steps: [
      {
        title: "One answer, two opinions",
        body: ["A survey response can praise the flavour and criticize the packaging in the same sentence. A single sentiment label loses that distinction. Manually tagging every response gives analysts more control, but the work grows with each new survey."],
      },
      {
        title: "Every tag keeps its words",
        body: [
          [
            "I built a Python pipeline and Streamlit app that take a CSV or Excel file and return a theme catalogue, sentiment by theme, and ",
            { strong: "the clauses behind each tag" },
            ". Reviewers can adjust the catalogue or correct individual tags, then compare their edited result with the automatic output.",
          ],
        ],
      },
      {
        title: "Three passes over the answers",
        body: [
          [
            "The pipeline first scores overall sentiment. It then uses spaCy to extract candidate phrases, embeds them with local models, and groups similar phrases with ",
            { strong: "cosine-based agglomerative clustering" },
            ". The last stage checks which themes apply to each response, then scores sentiment on the relevant clauses.",
          ],
        ],
      },
      {
        title: "Themes come from the people who answered",
        body: ["Clustering candidate phrases lets themes emerge from the survey. I included threshold-based discovery and a fixed-count option for cases where an analyst needs a particular level of detail."],
      },
      {
        title: "Each clause gets its own score",
        body: ["Linking each tag to a specific clause lets reviewers see why one response received different sentiments for flavour and packaging."],
      },
      {
        title: "Corrections are remembered",
        body: [
          [
            "Theme changes ",
            { strong: "reuse saved embeddings" },
            " and rerun the scoring step. A one-off tag correction saves a review revision without running the models again. The pipeline runs with local models.",
          ],
        ],
      },
      {
        title: "Checked against 500 answers",
        body: [
          [
            "On an internal evaluation set of 500 open-ended responses, the pipeline reached ",
            { strong: "80% theme matching and 94% sentiment accuracy", tone: "result" },
            ". In a separate reproducibility check, the modular version matched the saved notebook run’s theme catalogue, binary tags, and aspect scores.",
          ],
        ],
      },
    ],
    booking: {
      title: "Have feedback your team still tags by hand?",
      description: "Bring a sample survey or a set of comments. We can talk through which decisions to automate and which should stay with your reviewers.",
    },
  },
  {
    slug: "clinic-waitlist-automation",
    kind: "clinic",
    title: "Clinic Waitlist Automation",
    summary: "Offer a cancelled appointment to the next eligible patient on the waitlist.",
    proof: "Five-Zap workflow design",
    context: "Fictional clinic data · Interactive walkthrough",
    premise: "When a patient cancels, give the next person on the waitlist a chance to take the appointment.",
    search: {
      title: "Clinic Waitlist Automation Case Study",
      description: "Explore a five-Zap clinic waitlist design and try an interactive demo of cancellations, offers, expiry, and rebooking.",
    },
    caption: "The calendar preview shows the 2:30 p.m. slot confirmed for the next available patient.",
    videoUrl: null,
    actions: [],
    service: { href: "/zapier-automation", label: "Explore Zapier Use Cases" },
    tools: [["Zapier"], ["Google Sheets"], ["Gmail"], ["Next.js", "nextdotjs"]],
    skills: ["Waitlist matching", "Conditional routing", "Offer expiry", "Reception handoff"],
    steps: [
      {
        title: "The 2:30 just opened",
        body: ["A last-minute cancellation leaves reception with an empty slot and a list of people to call. Staff have to check who wants that appointment type, who can make the time and when to move on if someone is silent."],
      },
      {
        title: "Five Zaps take it from there",
        body: ["Three Zaps handle matching, replies, and offer expiry. I designed two more to connect the waitlist to the clinic calendar. The interactive walkthrough shows how all five would work together."],
      },
      {
        title: "Detect Calendar Cancellation",
        body: ["A cancellation in the clinic calendar opens the matching slot in Google Sheets. Reception can then see that the time is available for an offer."],
      },
      {
        title: "Send Offer",
        body: ["A ready slot in Google Sheets starts the workflow. Zapier checks who opted in, needs that appointment type and is free for the full slot. It emails the first eligible patient in join order and holds the slot for five minutes."],
      },
      {
        title: "Waitlist - Process Reply",
        body: ["The patient uses the offer link to accept or decline. An acceptance records the patient’s reply and emails reception. A decline reopens the slot so the next eligible person gets an offer."],
      },
      {
        title: "Waitlist - Expire Offer",
        body: ["When the deadline passes, the Zap checks that the same offer is still active before it reopens the slot. The next patient gets a fresh offer. If the list runs out, reception gets a review email."],
      },
      {
        title: "Book Accepted Appointment",
        body: ["An acceptance triggers a fresh availability check. If the slot is still free, the Zap creates the calendar booking and sends a confirmation. If another booking took the slot, reception gets the case to review."],
      },
    ],
    booking: {
      title: "Still filling cancellations by hand?",
      description: "Bring your booking and waitlist process. We can map what can be automated and when a slot needs reception’s attention.",
    },
  },
  {
    slug: "undo",
    kind: "undo",
    title: "Undo",
    summary: "A safety net for AI agents that change real databases.",
    proof: "All 5,300 rows back after I deleted everything",
    context: "Recovery test on a demo shop · Open source",
    premise: "Let an AI agent change a real database, but only after a rehearsal and your signature.",
    search: {
      title: "Undo: Safe Database Changes for AI Agents",
      description: "An open-source MCP server that rehearses an AI agent’s database change on a copy, shows the real damage and waits for approval. Try it on a real Postgres.",
    },
    caption: "Two ropes are cut on a theatre stage, and everything tied to them falls.",
    actions: [
      { label: "View GitHub Repository", href: "https://github.com/awaisarif18/undo" },
    ],
    service: { href: "/ai-coding-agents", label: "AI Coding Agent Setup" },
    tools: [["Python", "python"], ["MCP"], ["PostgreSQL"], ["Docker"], ["AWS"]],
    skills: ["Agent safety", "Isolated rehearsals", "Locked backups", "Restore testing"],
    // app/components/case/theatre/theatre-story.tsx has one floor of the theatre for each step, in this order.
    steps: [
      {
        title: "Nine seconds",
        body: [
          "In April 2026, an AI coding agent hit a credential problem in a startup’s test environment. To get past it, the agent deleted a storage volume. That volume held the production database. It took nine seconds.",
          "The backups were on the same volume, so they went too. The newest separate copy was three months old. The company got its data back two days later, but nobody should have to count on that.",
        ],
      },
      {
        title: "A second stage, with the doors locked",
        body: [
          "You never try a dangerous scene for the first time in front of a full house. So Undo, an MCP server, builds a second stage with the same set, and lets the agent cut whatever it wants there.",
          [{ strong: "It can only copy." }, " The login that makes the copy can’t change your data."],
          [{ strong: "No way out." }, " The copy loses its network before anything is restored in it."],
          [{ strong: "Gone afterwards." }, " Undo destroys it after the rehearsal. If Undo crashes, a timer does it within 15 minutes."],
          [{ strong: "A tested backup, for free." }, " The copy was just restored from it, so you know the file works."],
        ],
      },
      {
        title: "What fell",
        body: [
          ["I asked an AI to clean up inactive users in a demo shop. The SQL was one short, correct line. Nothing in it mentioned orders or payments. ", { strong: "It would have deleted 250 users and 1,500 other rows", tone: "result" }, "."],
          "You only find that out by running it. The report hides names and emails, because the AI reads it too.",
        ],
      },
      {
        title: "COMMIT isn’t in this script",
        body: [
          "COMMIT saves everything on the spot. One hidden in the SQL could save the damage before any check runs.",
          ["Searching the SQL for forbidden words leaves gaps. Undo hands the change to Postgres in a form where ", { strong: "Postgres itself refuses to save" }, ", so there is no list for me to get wrong."],
        ],
      },
      {
        title: "Opening night has to match",
        body: [
          "Most safety tools ask whether a command looks dangerous. Undo asks whether it did exactly what you approved.",
          ["The real change runs inside a transaction and gets measured the same way as the rehearsal. ", { strong: "If the numbers differ, everything is cancelled" }, "."],
        ],
      },
      {
        title: "The room under the stage",
        body: [
          "A rehearsal can’t help if the agent goes around it. So before a change, Undo can send the backup to a vault in AWS, which locks it for seven days.",
          "The key on my computer can add a backup and check its lock. It can’t read, hide or delete one. Once a day, AWS restores the newest backup by itself, and I get an email if that fails.",
        ],
      },
      {
        title: "Then I burned the theatre down",
        body: [
          ["I deleted the shop’s database, its stored data and every backup on my computer. Only the locked copy was left. ", { strong: "All 5,300 rows came back identical", tone: "result" }, ", and restoring them took five seconds."],
        ],
      },
      {
        title: "The test that proved nothing",
        body: [
          "My first network test said “blocked”, which looked like success. It had also said “blocked” before I cut the network, so the test itself was broken.",
          "Now it first proves that the copy can reach the internet, then cuts it off, then proves that it can’t. I also switched off two safety rules on purpose. The tests that guard them failed, as they should.",
        ],
      },
      {
        title: "What it still can’t do",
        body: [
          [{ strong: "Postgres only," }, " for databases up to 1 GB."],
          [{ strong: "It compares counts and structure," }, " not every row. The same number of different rows would pass."],
          [{ strong: "Numbers aren’t hidden." }, " Names are, but a salary would reach the AI."],
          [{ strong: "Some things can’t be undone," }, " such as an email that was already sent."],
          [{ strong: "An agent with full access to your computer" }, " could still tamper with Undo itself."],
          [{ strong: "Demo and test data so far." }, " It hasn’t protected a real production database yet."],
        ],
      },
    ],
    booking: {
      title: "Letting an AI near data you can’t lose?",
      description: "Bring one task you’d like an agent to handle. We can work out what it may do alone, what needs your signature, and how you’d get everything back.",
    },
  },
  {
    slug: "pakistan-north-travel-ai",
    kind: "travel",
    title: "Pakistan North Travel AI",
    summary: "A travel assistant that cites the guide page behind every claim.",
    proof: "Right page first for 30 of 32 test questions",
    context: "Held-out retrieval test · 92-page guide",
    premise: "Ask about northern Pakistan, plan a trip, and see the guide page behind each answer.",
    search: {
      title: "RAG Chatbot with PDF Citations",
      description: "A RAG chatbot that answers from a 92-page travel guide, cites the PDF page behind each claim, and adds live weather and routes. Try the live app.",
    },
    caption: "An example answer with its source pages from the travel guide.",
    actions: [
      { label: "Open Live App", href: "https://north.awaisarif.tech/" },
      { label: "View GitHub Repository", href: "https://github.com/awaisarif18/pakistan-north-travel-buddy" },
    ],
    service: { href: "/rag-chatbots", label: "RAG Chatbot Development" },
    tools: [["Next.js", "nextdotjs"], ["LangGraph", "langgraph"], ["Gemini", "googlegemini"], ["Chroma"], ["OpenStreetMap"]],
    skills: ["Conversational RAG", "Page-level citations", "Live data grounding", "Retrieval evaluation"],
    steps: [
      {
        title: "Old blogs, closed passes",
        body: [
          "Travel information for northern Pakistan is spread across blogs, forums and tour operator pages, and much of it is out of date. Many places are reached by road only part of the way, then by jeep or on foot.",
          "A general chatbot answers confidently about fuel, seasons and routes it doesn’t know. In the mountains that matters. Babusar and Deosai close for months in winter, and a trek squeezed into too few days is unsafe. I wanted an assistant that says only what its source supports, shows that source, and says when the guide doesn’t cover something.",
        ],
      },
      {
        title: "One guide, 49 passages",
        body: [
          [
            "I split a 92-page guide into ",
            { strong: "49 passages that keep their PDF page numbers", tone: "result" },
            " and indexed them in Chroma. The app is a Next.js website with its own API. It answers questions, remembers the conversation, and builds day-by-day trip outlines. Each paragraph cites the guide page it came from.",
          ],
        ],
      },
      {
        title: "Weather and roads come separately",
        body: ["Since v1.5 it also uses live data. Open-Meteo supplies weather, Geoapify supplies road routes and places along them, and answers can include a map of the place or route. Live facts reach the model as separate, labelled sources. The guide stays the authority on access, seasons and safety."],
      },
      {
        title: "Field notes for the thin pages",
        body: ["In v1.6 I added field notes for 11 places the guide covers thinly, each checked against its sources, plus checked map points for 150 places. Answers and plans come from DeepSeek V4.1 Flash Fast, with Gemini as a fallback when DeepSeek is unreachable. Gemini Embedding 2 builds the index."],
      },
      {
        title: "Code writes the page numbers",
        body: [
          [
            "The model never writes a page number. It picks source IDs, Python checks them and attaches the real page range, and ",
            { strong: "a paragraph with an invalid citation is dropped" },
            " instead of repaired.",
          ],
        ],
      },
      {
        title: "It can say “not in the guide”",
        body: [
          [
            "Early versions padded unsupported destinations with generic Pakistan facts. I rewrote the planner prompt and compared both versions live, reading every plan. Kathmandu went from a padded plan in 4 of 4 runs to ",
            { strong: "“not supported” in 5 of 5", tone: "result" },
            ". Treks keep their documented length, so Rakaposhi Base Camp is always two days up and one down.",
          ],
        ],
      },
      {
        title: "Live data can be wrong too",
        body: ["Reanalysis weather gave Hunza 115 mm of July rain, while station records show about 10 mm, so I removed rain totals. Geocoding “Haramosh” returned the 7,338 m summit and a −48 °C forecast. Weather now comes from the road head or the nearest town, never a summit."],
      },
      {
        title: "A mountain road is not a city road",
        body: ["The shortest Islamabad to Skardu route crosses Babusar and Deosai. From November to April the app takes the year-round Karakoram Highway and shows the pass as a seasonal option. Motorbike routes move off motorways onto the old roads beside them. For Fairy Meadows or Rush Lake, the route goes to the road head, then follows the mapped trail or draws an off-road leg that it never puts a time on."],
      },
      {
        title: "The simple search won",
        body: [
          [
            "I tested dense similarity, BM25 keyword search and hybrid retrieval. ",
            { strong: "Dense stayed the default" },
            ". I chose it on development data before the held-out run and tuned nothing afterwards.",
          ],
        ],
      },
      {
        title: "32 questions it had never seen",
        body: [
          [
            "On 32 held-out questions, dense retrieval reached ",
            { strong: "93.75% Hit@1 and 100% Hit@5", tone: "result" },
            ". BM25 reached 87.5% Hit@1, and hybrid matched dense on both measures. Adding field notes in v1.6 left the guide rankings identical on all 75 evaluation questions.",
          ],
          [
            "At a 2,400-token output limit, 8 of 31 trip plans were cut off. After I raised it to 5,000, ",
            { strong: "none of 24 were", tone: "result" },
            ".",
          ],
          [
            "Recommendations reached ",
            { strong: "three of six full passes", tone: "result" },
            ", so they ship as a beta. One case cited useful pages but suggested a 3–4-hour walk to someone who asked for minimal walking. That is why I test the recommendation itself, not only the citation.",
          ],
        ],
      },
      {
        title: "Running it in public",
        body: [
          "In December 2026 I moved it from Streamlit to a website of its own. It has accounts that keep questions and trips on every device, 193 place pages, 3D maps, and real photos with credits.",
          "The demo runs on free tiers. Each visitor gets 3 questions and 1 trip plan per day, or 10 and 3 with an account, and the app has its own limits on model calls and tokens. Geoapify use stops at 2,500 of the 3,000 free daily credits, and a plan costs about 8.",
          "Usage counters store no question or answer text. Between 18 October and 28 December 2026, visitors asked 131 questions and made 30 trip plans.",
        ],
      },
      {
        title: "What it can’t do",
        body: ["The guide can be out of date. Live routes are estimates without traffic or closures, and OpenStreetMap listings are unverified. The benchmarks are small, one guide and 25 to 75 questions, so they show how I test rather than general accuracy."],
      },
    ],
    booking: {
      title: "Have a knowledge base people struggle to search?",
      description: "Bring a few questions and the documents that answer them. We can use those examples to define how a first version should retrieve, cite, and handle gaps.",
    },
  },
  {
    slug: "overnight-ai-build-lab",
    kind: "build",
    title: "Overnight AI Build Lab",
    summary: "Send a brief from your phone. Review the plan, build, and checks from one report.",
    proof: "Checkpointed builds",
    context: "Private build environment",
    premise: "I close my laptop. The build keeps running.",
    search: {
      title: "Overnight AI Build Lab: Remote AI Coding Agents",
      description: "An AI development workflow that runs on a remote VM with checkpoints. See how it produced a tool that compares invoices, purchase orders, and contracts.",
    },
    caption: "A Telegram brief starts a checkpointed OpenCode build on a remote VM. The bot sends back a report for review.",
    status: "Private build environment.",
    actions: [],
    service: { href: "/ai-coding-agents", label: "AI Coding Agent Setup" },
    tools: [["Telegram", "telegram"], ["Podman", "podman"], ["OpenCode", "opencode"], ["Tailscale", "tailscale"], ["Ubuntu", "ubuntu"]],
    skills: ["Agent orchestration", "Checkpoint recovery", "Rootless containers", "CI/CD and rollback"],
    steps: [
      {
        title: "Every evening started from zero",
        body: ["I wanted to test small product ideas without spending every evening starting from an empty repo. The build needed to run independently of my laptop, preserve progress, and leave me enough evidence to review the result in the morning."],
      },
      {
        title: "A brief goes in",
        body: ["I set up one Ubuntu ARM64 VM on Oracle Cloud for remote development and overnight builds. During the day I connect over Tailscale with VS Code Remote SSH. For an overnight build, I send a brief to a Telegram bot. OpenCode agents plan the work, implement it, run checks, and review it before sending a report. Systemd keeps the bot and preview services running."],
      },
      {
        title: "My phone is enough",
        body: ["I can submit a brief or check a run from my phone. Code, logs, and artifacts stay on the VM."],
      },
      {
        title: "Every step leaves a checkpoint",
        body: [
          [
            "The ",
            { strong: "plan and task ledger" },
            " show what finished and where the run stopped. A recoverable failure can retry or switch model providers. A blocked task can report what happened and wait for me to intervene.",
          ],
        ],
      },
      {
        title: "Builds stay in their own box",
        body: [
          [
            "Builds run inside ",
            { strong: "rootless Podman" },
            ". Published previews use a separate runtime with CPU and memory limits. Provider and signing credentials stay on the host.",
          ],
        ],
      },
      {
        title: "What one build found",
        body: [
          [
            "The Supplier Invoice Reviewer checks invoices against purchase orders and contract terms. In the demo, both the invoice and purchase order listed $12 per unit. The contract listed $10. Across 100 units, the reviewer flagged ",
            { strong: "a $200 discrepancy", tone: "result" },
            " and pointed to the invoice row and pricing amendment.",
          ],
        ],
      },
      {
        title: "A bad release rolls back",
        body: [
          [
            "Prototype previews can use Tailscale Funnel. The invoice reviewer has a separate path: GitHub Actions tests and builds the React app, sends the artifact to the VM over restricted SSH, and switches the Caddy-served HTTPS release. It ",
            { strong: "retains the prior build for rollback" },
            ".",
          ],
        ],
      },
    ],
    booking: {
      title: "Have a workflow you’d like to prototype?",
      description: "Bring one task that can be defined and checked independently. We’ll work out what a first run should produce and how you’ll know it succeeded.",
    },
  },
  {
    slug: "mint-trades",
    kind: "trade",
    title: "Mint Trades",
    summary: "Copy trades across MetaTrader 5 accounts with independent risk settings.",
    proof: "New signals delivered after reconnect",
    context: "Backend-restart smoke test · Live app",
    premise: "Copy a trade across MetaTrader 5 accounts while respecting each account’s own risk settings.",
    search: {
      title: "Mint Trades MT5 Copy Trading System",
      description: "A MetaTrader 5 copy trading case study: real-time signal delivery, position sizing for each account, and recovery after a reconnect. See how it works.",
    },
    caption: "The Socket.IO gateway routes the MT5 provider’s signal. Each copier applies its own risk limits and position sizing.",
    actions: [
      { label: "Open Live App", href: mintTradesUrl },
      { label: "View GitHub Repository", href: "https://github.com/awaisarif18/TradeSync_Pro/" },
    ],
    service: { href: "/mt5-trade-copier", label: "Trade Copier Development" },
    tools: [["MetaTrader 5"], ["PySide6", "qt"], ["Socket.IO", "socketdotio"], ["NestJS", "nestjs"], ["Next.js", "nextdotjs"]],
    skills: ["WebSocket event routing", "Broker symbol mapping", "Ticket reconciliation", "Account-level risk controls"],
    steps: [
      {
        title: "One trade opens",
        body: ["Trade copying involves more than relaying a buy or sell message. Brokers can use different symbols for the same instrument, accounts need different position sizes, and a later close has to target the position the copier actually opened."],
      },
      {
        title: "The gateway passes it on",
        body: [
          [
            "I built a real-time system with Python and PySide6 desktop clients, a ",
            { strong: "NestJS and Socket.IO gateway" },
            ", a PostgreSQL database, and a Next.js dashboard. The provider client watches positions in its MT5 terminal and emits open and close events. The gateway routes the signal to subscribers. Each copier applies its local rules and submits the order through its own terminal.",
          ],
        ],
      },
      {
        title: "Every subscriber gets its own signals",
        body: ["Socket.IO rooms give the gateway a way to deliver each provider’s signals to the right group of clients. The web dashboard handles subscriptions, account views, trade history, and admin controls."],
      },
      {
        title: "Each account decides for itself",
        body: [
          [
            "The copier maps broker symbols, applies fixed or multiplier sizing, and checks configured equity, loss, position, and price-drift limits. After opening a trade, it ",
            { strong: "maps the provider’s ticket to the local ticket" },
            " so a later close targets the right position.",
          ],
        ],
      },
      {
        title: "You can follow a signal all the way",
        body: ["Clients register again after reconnecting. Acknowledgments and trace IDs help follow a signal across the provider, gateway, and copier."],
      },
      {
        title: "Then I cut the line",
        body: [
          [
            "In the documented restart smoke test, the system delivered a signal before the gateway restarted. After clients reconnected and registered again, ",
            { strong: "it delivered a new signal", tone: "result" },
            ". That test covers reconnect and new delivery. Replay of signals missed during downtime remains outside the verified flow.",
          ],
        ],
      },
    ],
    booking: {
      title: "Building a system that has to react in real time?",
      description: "We can start by mapping what must happen when an event arrives, and what the system should do when part of the connection drops.",
    },
  },
];
