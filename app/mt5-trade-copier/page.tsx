import { ServicePage, serviceMetadata, type ServiceContent } from "../components/service-page";

const content: ServiceContent = {
  path: "/mt5-trade-copier",
  title: "MT5 Trade Copier & Real-Time Trading Systems",
  description: "Copy MT5 trades to many accounts, each with its own lot size, symbol mapping and risk limits. See how I build trade copiers and real-time systems.",
  name: "MT5 Trade Copier Development",
  serviceType: "Trading software development",
  heading: "Every MT5 trade, copied at the right size for each account",
  lede: "I build systems that copy a MetaTrader 5 trade to many accounts, each with its own size and risk limits. The same design works for any system where an event has to reach the right place, even after a connection drops.",
  caseStudy: { href: "/projects/tradesync-pro", label: "TradeSync Pro case study" },
  cover: "trade",
  caption: "One signal from the provider, different position sizes on each copier account.",
  sections: [
    {
      title: "Where it helps",
      intro: "These are the kinds of setups this work fits. TradeSync Pro, further down, is the system I’ve built and tested.",
      body: [
        { heading: "Signal providers.", text: "One provider account opens and closes trades, and subscriber accounts follow with their own settings." },
        { heading: "Managers running several accounts.", text: "The same strategy runs on accounts with different balances and brokers, so each needs its own sizing and limits." },
        { heading: "Other real-time systems.", text: "Alerts, dashboards or order flows where events must arrive in order and the system has to recover cleanly after a restart." },
      ],
    },
    {
      title: "How I build it",
      body: [
        { heading: "Map broker symbols.", text: "Brokers name the same instrument differently. Each copier maps the provider’s symbol to its own before placing an order." },
        { heading: "Size and limit each account.", text: "A copier can use a fixed size or a multiplier, and it checks its own equity, loss, position and price-drift limits before trading." },
        { heading: "Close the right position.", text: "After opening a trade, the copier records which local ticket matches the provider’s ticket, so a later close targets the position it actually opened." },
        { heading: "Make reconnection visible.", text: "Clients register again after reconnecting, and acknowledgements and trace IDs let you follow one signal from provider to gateway to copier." },
        { heading: "Give people a dashboard.", text: "A web dashboard handles subscriptions, account views, trade history and admin controls." },
      ],
    },
  ],
  proof: {
    title: "Proof from TradeSync Pro",
    intro: "TradeSync Pro uses Python and PySide6 desktop clients, a NestJS and Socket.IO gateway, SQL Server and a Next.js dashboard.",
    items: [
      <>In a documented restart smoke test, the system delivered a signal, survived a gateway restart, and <strong className="case-result">delivered a new signal after clients reconnected</strong>.</>,
      <>Replaying signals missed during downtime is not yet verified, and live deployment is planned. I state this so you know exactly what has been tested.</>,
    ],
    link: "Read how I built and tested it",
  },
  questions: [
    { heading: "Can a trade copier work across different brokers?", text: "Yes. Each copier maps the provider’s symbol to its own broker’s name for the same instrument before it places the order." },
    { heading: "Can each account trade a different lot size?", text: "Yes. Each copier uses a fixed size or a multiplier and applies its own risk limits, so one signal can produce different trade sizes." },
    { heading: "Will a trade copier make my strategy profitable?", text: "No. A copier executes trades from a signal. It doesn’t judge the strategy, and I make no claims about trading results." },
  ],
  cta: {
    title: "Building a system that has to react in real time?",
    text: "We can start by mapping what must happen when an event arrives, and what the system should do when part of the connection drops.",
  },
};

/** Prebuilt, then refreshed on visits every 5 minutes at most, so scheduled posts appear. */
export const revalidate = 300;

export const metadata = serviceMetadata(content);

export default function TradeCopierPage() {
  return <ServicePage content={content} />;
}
