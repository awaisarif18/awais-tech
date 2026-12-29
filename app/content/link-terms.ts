/**
 * Phrases that should link to each page, most specific first. The SEO tab looks for them in a post's
 * text and suggests the page. Posts use their own focus keyword and title instead.
 */
export const linkTerms: Record<string, string[]> = {
  "/rag-chatbots": ["RAG chatbot", "document chatbot", "knowledge base chatbot", "retrieval-augmented generation", "RAG pipeline", "RAG system"],
  "/zapier-automation": ["Zapier automation", "workflow automation", "automate the workflow", "Zapier"],
  "/survey-analysis": ["open-ended survey analysis", "survey analysis", "open-ended survey response", "open-ended response", "survey response", "sentiment analysis"],
  "/ai-coding-agents": ["AI coding agent", "coding agent"],
  "/mt5-trade-copier": ["MT5 trade copier", "trade copier", "copy trading", "MetaTrader 5", "MT5"],
  "/forward-deployed-engineer": ["forward deployed AI engineer", "forward deployed engineer"],
  "/projects/survey-theme-analysis": ["survey theme analysis", "theme analysis", "aspect-based sentiment", "clause-level", "theme and sentiment"],
  "/projects/clinic-waitlist-automation": ["clinic waitlist", "waitlist automation", "waitlist"],
  "/projects/undo": ["MCP server", "AI agent safety", "tested backup"],
  "/projects/pakistan-north-travel-ai": ["Pakistan North Travel AI", "travel chatbot", "PDF citation", "page citation", "travel guide"],
  "/projects/overnight-ai-build-lab": ["Overnight AI Build Lab", "overnight build", "invoice review", "purchase order"],
  "/projects/mint-trades": ["Mint Trades"],
};
