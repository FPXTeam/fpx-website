"use client";

import { useEffect, useState } from "react";

type Point = { date: string; value: number; status: string };
type Series = {
  key: string;
  unit: string;
  source: string;
  sourceUrl: string;
  points: Point[];
  latest: { date: string; value: number; change: number | null; previousDate: string };
};
type Topic = { id: string; title: string; series: Series[] };

function formatValue(value: number) {
  return new Intl.NumberFormat("en-NZ", { maximumFractionDigits: 2 }).format(value);
}

function formatDate(value: string) {
  const parsed = Date.parse(`${value}T00:00:00Z`);
  if (!Number.isFinite(parsed)) return value;
  return new Intl.DateTimeFormat("en-NZ", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(parsed);
}

function Chart({ series }: { series: Series }) {
  const width = 640;
  const height = 168;
  const pad = 12;
  const values = series.points.map((point) => point.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const path = series.points.map((point, index) => {
    const x = pad + (index / Math.max(series.points.length - 1, 1)) * (width - pad * 2);
    const y = height - pad - ((point.value - min) / span) * (height - pad * 2);
    return `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(" ");
  const change = series.latest.change;
  return <article className="fpi-market-card">
    <header>
      <h3>{series.key}</h3>
      <p><strong>{formatValue(series.latest.value)}{series.unit ? ` ${series.unit}` : ""}</strong><span>{formatDate(series.latest.date)}</span></p>
      {change == null ? <small>First published point in this series.</small> : <small>{change > 0 ? "Up" : change < 0 ? "Down" : "Unchanged"} {formatValue(Math.abs(change))}{series.unit ? ` ${series.unit}` : ""} since {formatDate(series.latest.previousDate)}.</small>}
    </header>
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${series.key} from ${formatDate(series.points[0].date)} to ${formatDate(series.latest.date)}`}>
      <path d={path} fill="none" stroke="#40973C" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>
    </svg>
    <footer>
      {series.sourceUrl ? <a href={series.sourceUrl} target="_blank" rel="noopener noreferrer">{series.source || "Source"}</a> : series.source ? <span>{series.source}</span> : null}
      <span>{series.points.length} published {series.points.length === 1 ? "point" : "points"}</span>
    </footer>
  </article>;
}

export function MarketFigures() {
  const [topics, setTopics] = useState<Topic[] | null>(null);
  const [configured, setConfigured] = useState(true);
  useEffect(() => {
    let active = true;
    fetch("/api/fpx-intelligence")
      .then((response) => response.json())
      .then((data) => {
        if (!active) return;
        setConfigured(data?.configured !== false);
        setTopics(Array.isArray(data?.topics) ? data.topics : []);
      })
      .catch(() => {
        if (!active) return;
        setConfigured(false);
        setTopics([]);
      });
    return () => { active = false; };
  }, []);

  return <section className="fpi-section" aria-labelledby="market-figures">
    <div className="fpi-heading">
      <div>
        <span className="fpi-eyebrow">PUBLIC MARKET INTELLIGENCE</span>
        <h2 id="market-figures">Market figures</h2>
        <p>Diesel prices, building consents, and timber production and stocks. Figures are the published series, with no sign-in required.</p>
      </div>
    </div>
    {topics === null ? <p className="fpi-market-note">Loading published market figures.</p> : null}
    {topics && topics.length === 0 ? <p className="fpi-market-note">{configured ? "No public market figures are listed right now." : "Public market figures are not available on this page right now."}</p> : null}
    {topics && topics.length > 0 ? topics.map((topic) => <div className="fpi-market-topic" key={topic.id}>
      <h3>{topic.title}</h3>
      <div className="fpi-market-grid">{topic.series.map((series) => <Chart series={series} key={series.key}/>)}</div>
    </div>) : null}
  </section>;
}
