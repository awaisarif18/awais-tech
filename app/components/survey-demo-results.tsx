import { ArrowRight } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useState, type Ref } from "react";
import { responses, reviewLabel, sentiments, summarizeThemes, tagKey, themes, type ReviewLabel, type Reviews, type SampleTag, type Theme } from "./survey-demo-data";
import styles from "./survey-demo.module.css";

const modelOutput: Reviews = {};

export function SurveyResults({ headingRef }: { headingRef: Ref<HTMLHeadingElement> }) {
  const [view, setView] = useState<"Themes" | "Responses">("Themes");
  const [theme, setTheme] = useState<Theme>("flavour");
  const [filter, setFilter] = useState<Theme | "all">("all");
  const [responseId, setResponseId] = useState(1);
  const [reviews, setReviews] = useState<Reviews>(modelOutput);
  const [showReviewed, setShowReviewed] = useState(true);
  const [announcement, setAnnouncement] = useState("");
  const hasReviews = Object.keys(reviews).length > 0;
  const reviewed = hasReviews && showReviewed;
  const activeReviews = reviewed ? reviews : modelOutput;
  const summary = summarizeThemes(activeReviews);
  const untagged = responses.filter((row) => row.tags.every((tag) => reviewLabel(row.id, tag, activeReviews) === "Remove Tag")).length;
  const matched = responses.filter((row) => filter === "all" || row.tags.some((tag) => tag.theme === filter && reviewLabel(row.id, tag, activeReviews) !== "Remove Tag"));
  const response = matched.find((row) => row.id === responseId) ?? matched[0];

  function updateTag(id: number, tag: SampleTag, label: ReviewLabel) {
    const key = tagKey(id, tag.theme);
    setReviews((current) => {
      const next = { ...current };
      if (label === tag.sentiment) delete next[key];
      else next[key] = label;
      return next;
    });
    if (label === "Remove Tag" && filter === tag.theme) {
      setFilter("all");
      setResponseId(id);
    }
    setShowReviewed(true);
    setAnnouncement(label === "Remove Tag" ? `${themes[tag.theme]} tag removed from response ${id}.` : `${themes[tag.theme]} on response ${id} is now ${label.toLowerCase()}.`);
  }

  return (
    <div className={styles.results}>
      <div className={styles.resultsHeader}>
        <div>
          <h3 ref={headingRef} tabIndex={-1}>Sample Results</h3>
          <p>{responses.length} responses · {summary.filter(({ total }) => total > 0).length} active themes · {untagged} untagged</p>
        </div>
        <div className={styles.switch} role="group" aria-label="Result version">
          <button type="button" aria-pressed={!reviewed} onClick={() => setShowReviewed(false)}>Model Output</button>
          <button type="button" aria-pressed={reviewed} disabled={!hasReviews} onClick={() => setShowReviewed(true)}>Reviewed Tags</button>
        </div>
      </div>
      <div className={styles.viewSwitch} role="group" aria-label="Results view">
        {(["Themes", "Responses"] as const).map((value) => (
          <button type="button" key={value} aria-pressed={value === view} onClick={() => setView(value)}>{value}</button>
        ))}
      </div>
      <div className="visually-hidden" role="status">{announcement}</div>
      {view === "Themes" ? (
        <ThemeResults summary={summary} selected={theme} onSelect={setTheme} onReview={() => { setFilter(theme); setView("Responses"); }} />
      ) : (
        <div className={styles.responseView}>
          <div className={styles.filters}>
            <label>Theme
              <select value={filter} onChange={(event) => setFilter(event.target.value as Theme | "all")}>
                <option value="all">All Themes</option>
                {Object.entries(themes).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </label>
            <label>Response
              <select value={response?.id ?? ""} disabled={!response} onChange={(event) => setResponseId(Number(event.target.value))}>
                {!response && <option value="">No Matching Responses</option>}
                {matched.map(({ id }) => <option key={id} value={id}>Response {id}</option>)}
              </select>
            </label>
          </div>
          {response ? (
            <div className={styles.response}>
              <blockquote>{response.text}</blockquote>
              {response.tags.length ? (
                <ul className={styles.evidence}>
                  {response.tags.map((tag) => {
                    const label = reviewLabel(response.id, tag, activeReviews);
                    return (
                      <li key={tag.theme}>
                        <div>
                          <span className={styles.tag} data-sentiment={label}>{themes[tag.theme]} · {label === "Remove Tag" ? "Removed" : label}</span>
                          <p>“{tag.evidence}”</p>
                        </div>
                        <label>Edit {themes[tag.theme]} Tag
                          <select value={label} onChange={(event) => updateTag(response.id, tag, event.target.value as ReviewLabel)}>
                            {sentiments.map((value) => <option key={value}>{value}</option>)}
                            <option>Remove Tag</option>
                          </select>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              ) : <p className={styles.empty}>The model found no theme tags for this response.</p>}
            </div>
          ) : <p className={styles.empty}>No responses have this tag in the selected results.</p>}
        </div>
      )}
    </div>
  );
}

function ThemeResults({ summary, selected, onSelect, onReview }: {
  summary: ReturnType<typeof summarizeThemes>;
  selected: Theme;
  onSelect: (theme: Theme) => void;
  onReview: () => void;
}) {
  const reducedMotion = useReducedMotion();
  const selectedTheme = summary.find(({ theme }) => theme === selected) ?? summary[0];
  const { counts, total, share } = selectedTheme;

  return (
    <div className={styles.themeView}>
      <div>
        <h4>Responses by Theme</h4>
        <p>Each response can count toward several themes.</p>
        <ul className={styles.chart}>
          {summary.map(({ theme, total, share }) => (
            <li key={theme}>
              <button type="button" aria-pressed={theme === selected} onClick={() => onSelect(theme)}>
                <span>{themes[theme]}</span>
                <span className={styles.track} aria-hidden="true">
                  <motion.span initial={reducedMotion ? false : { width: 0 }} animate={{ width: `${share}%` }} transition={{ duration: reducedMotion ? 0 : .27 }} />
                </span>
                <span><span className="visually-hidden">{total} responses, </span>{share}%</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className={styles.themeDetail} aria-label="Selected theme">
        <h4>{themes[selectedTheme.theme]}</h4>
        <p>{total} of {responses.length} responses · {share}%</p>
        <div className={styles.sentimentBar} aria-hidden="true">
          {sentiments.map((sentiment) => <span key={sentiment} data-sentiment={sentiment} style={{ flexGrow: counts[sentiment] }} />)}
        </div>
        <dl className={styles.legend}>
          {sentiments.map((sentiment) => (
            <div key={sentiment}>
              <dt><span data-sentiment={sentiment} aria-hidden="true" />{sentiment}</dt><dd>{counts[sentiment]}</dd>
            </div>
          ))}
        </dl>
        <button type="button" className={styles.textButton} onClick={onReview}>Review Responses <ArrowRight size={16} aria-hidden="true" /></button>
      </div>
    </div>
  );
}
