import { useEffect, useMemo, useState } from "react";
import {
  fetchCatalog,
  fetchCompare,
  fetchDifferential,
  fetchEvents,
  fetchLagAnalysis,
  fetchRecessions,
  fetchRegression,
  fetchRollingCorrelation,
  type CompareResponse,
  type DifferentialResponse,
  type EventsResponse,
  type LagAnalysisResponse,
  type RecessionsResponse,
  type RegressionResponse,
  type RollingCorrResponse,
  type SeriesMeta,
} from "./api";
import { downloadCsv, toCsv } from "./csv";
import DualAxisChart from "./components/DualAxisChart";
import LagChart from "./components/LagChart";
import RollingChart from "./components/RollingChart";
import ScatterPlot from "./components/ScatterPlot";
import { describeCorrelation, pearson } from "./stats";

type Mode = "single" | "differential" | "lag" | "regression" | "rolling";

const WINDOWS = [
  { label: "1 week (5d)", value: 5 },
  { label: "1 month (21d)", value: 21 },
  { label: "3 months (63d)", value: 63 },
];

const CORR_WINDOWS = [
  { label: "6 months (126d)", value: 126 },
  { label: "1 year (252d)", value: 252 },
  { label: "2 years (504d)", value: 504 },
];

export default function App() {
  const [rates, setRates] = useState<SeriesMeta[]>([]);
  const [currencies, setCurrencies] = useState<SeriesMeta[]>([]);

  const [mode, setMode] = useState<Mode>("single");

  const [rateKey, setRateKey] = useState("us-fed-funds");
  const [baseRateKey, setBaseRateKey] = useState("us-2y");
  const [quoteRateKey, setQuoteRateKey] = useState("ez-deposit-rate");
  const [fxKey, setFxKey] = useState("eur-usd");
  const [start, setStart] = useState("2015-01-01");
  const [end, setEnd] = useState("");
  const [window, setWindow] = useState(21);

  const [single, setSingle] = useState<CompareResponse | null>(null);
  const [diff, setDiff] = useState<DifferentialResponse | null>(null);
  const [lag, setLag] = useState<LagAnalysisResponse | null>(null);
  const [reg, setReg] = useState<RegressionResponse | null>(null);
  const [rolling, setRolling] = useState<RollingCorrResponse | null>(null);
  const [lagDays, setLagDays] = useState(0);
  const [corrWindow, setCorrWindow] = useState(252);
  const [real, setReal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showEvents, setShowEvents] = useState(false);
  const [events, setEvents] = useState<EventsResponse | null>(null);

  const [showRecessions, setShowRecessions] = useState(false);
  const [recessions, setRecessions] = useState<RecessionsResponse | null>(null);

  useEffect(() => {
    Promise.all([fetchCatalog("rate"), fetchCatalog("fx"), fetchCatalog("index")])
      .then(([r, fx, idx]) => {
        setRates(r);
        setCurrencies([...fx, ...idx]);
      })
      .catch((e) => setError(e.message));
  }, []);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      if (mode === "single") {
        setSingle(
          await fetchCompare({ rate: rateKey, fx: fxKey, real, start: start || undefined, end: end || undefined })
        );
      } else if (mode === "differential") {
        setDiff(
          await fetchDifferential({
            base_rate: baseRateKey,
            quote_rate: quoteRateKey,
            fx: fxKey,
            real,
            start: start || undefined,
            end: end || undefined,
          })
        );
      } else if (mode === "lag") {
        setLag(
          await fetchLagAnalysis({
            base_rate: baseRateKey,
            quote_rate: quoteRateKey,
            fx: fxKey,
            window,
            real,
            start: start || undefined,
            end: end || undefined,
          })
        );
      } else if (mode === "regression") {
        setReg(
          await fetchRegression({
            base_rate: baseRateKey,
            quote_rate: quoteRateKey,
            fx: fxKey,
            window,
            lag: lagDays,
            real,
            start: start || undefined,
            end: end || undefined,
          })
        );
      } else {
        setRolling(
          await fetchRollingCorrelation({
            base_rate: baseRateKey,
            quote_rate: quoteRateKey,
            fx: fxKey,
            window,
            corr_window: corrWindow,
            real,
            start: start || undefined,
            end: end || undefined,
          })
        );
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (rates.length && currencies.length) void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rates, currencies, mode]);

  const correlation = useMemo(() => {
    if (mode === "single") return single ? pearson(single.points, "rate", "fx") : null;
    if (mode === "differential") return diff ? pearson(diff.points, "differential", "fx") : null;
    return null;
  }, [mode, single, diff]);

  // Fetch policy-decision events for the current view's countries / range.
  useEffect(() => {
    if (!showEvents || (mode !== "single" && mode !== "differential")) {
      return;
    }
    const countries =
      mode === "single" && single
        ? single.rate_meta.country
        : mode === "differential" && diff
        ? `${diff.base_rate_meta.country},${diff.quote_rate_meta.country}`
        : null;
    if (!countries) return;
    const endDate = end || new Date().toISOString().slice(0, 10);
    fetchEvents({ start: start || "2000-01-01", end: endDate, countries })
      .then(setEvents)
      .catch((e) => setError(e instanceof Error ? e.message : String(e)));
  }, [showEvents, mode, single, diff, start, end]);

  // Recession periods (same regardless of pair; depends only on date range).
  useEffect(() => {
    if (!showRecessions) return;
    fetchRecessions({ start: start || undefined, end: end || undefined })
      .then(setRecessions)
      .catch((e) => setError(e instanceof Error ? e.message : String(e)));
  }, [showRecessions, start, end]);

  const recessionIntervals = showRecessions && recessions ? recessions.intervals : [];

  const eventMarkers = useMemo(
    () =>
      showEvents && events
        ? events.events.map((e) => ({ date: e.date, country: e.country, changed: e.changed }))
        : [],
    [showEvents, events]
  );

  const active =
    mode === "single"
      ? single
      : mode === "differential"
      ? diff
      : mode === "lag"
      ? lag
      : mode === "regression"
      ? reg
      : rolling;

  function exportCsv() {
    let headers: string[] = [];
    let rows: (string | number | null)[][] = [];
    if (mode === "single" && single) {
      headers = ["date", "rate", "fx"];
      rows = single.points.map((p) => [p.date, p.rate, p.fx]);
    } else if (mode === "differential" && diff) {
      headers = ["date", "base_rate", "quote_rate", "differential", "fx"];
      rows = diff.points.map((p) => [p.date, p.base_rate, p.quote_rate, p.differential, p.fx]);
    } else if (mode === "lag" && lag) {
      headers = ["lag_days", "r", "n"];
      rows = lag.points.map((p) => [p.lag, p.r, p.n]);
    } else if (mode === "regression" && reg) {
      headers = ["date", "diff_change", "fx_return"];
      rows = reg.points.map((p) => [p.date, p.x, p.y]);
    } else if (mode === "rolling" && rolling) {
      headers = ["date", "rolling_r", "n"];
      rows = rolling.points.map((p) => [p.date, p.r, p.n]);
    } else {
      return;
    }
    const tag = `${mode}${real ? "_real" : ""}`;
    downloadCsv(`macrosignal_${tag}.csv`, toCsv(headers, rows));
  }

  return (
    <div className="app">
      <header className="app__header">
        <h1 className="app__title">
          Macro<span className="accent">Signal</span>
        </h1>
        <span className="app__subtitle">Interest rates vs. currency prices</span>
      </header>

      <div className="toggle">
        <button className={mode === "single" ? "active" : ""} onClick={() => setMode("single")}>
          Single rate
        </button>
        <button className={mode === "differential" ? "active" : ""} onClick={() => setMode("differential")}>
          Rate differential
        </button>
        <button className={mode === "lag" ? "active" : ""} onClick={() => setMode("lag")}>
          Lead / lag
        </button>
        <button className={mode === "regression" ? "active" : ""} onClick={() => setMode("regression")}>
          Scatter
        </button>
        <button className={mode === "rolling" ? "active" : ""} onClick={() => setMode("rolling")}>
          Rolling r
        </button>
      </div>

      <div className="controls">
        {mode === "single" ? (
          <div className="field">
            <label htmlFor="rate">Interest rate</label>
            <select id="rate" value={rateKey} onChange={(e) => setRateKey(e.target.value)}>
              {rates.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <>
            <div className="field">
              <label htmlFor="base">Base rate</label>
              <select id="base" value={baseRateKey} onChange={(e) => setBaseRateKey(e.target.value)}>
                {rates.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="quote">Quote rate (subtracted)</label>
              <select id="quote" value={quoteRateKey} onChange={(e) => setQuoteRateKey(e.target.value)}>
                {rates.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

        <div className="field">
          <label htmlFor="fx">Currency</label>
          <select id="fx" value={fxKey} onChange={(e) => setFxKey(e.target.value)}>
            {currencies.map((s) => (
              <option key={s.key} value={s.key}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        {(mode === "lag" || mode === "regression" || mode === "rolling") && (
          <div className="field">
            <label htmlFor="window">Change window</label>
            <select id="window" value={window} onChange={(e) => setWindow(Number(e.target.value))}>
              {WINDOWS.map((w) => (
                <option key={w.value} value={w.value}>
                  {w.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {mode === "rolling" && (
          <div className="field">
            <label htmlFor="corrwindow">Rolling window</label>
            <select id="corrwindow" value={corrWindow} onChange={(e) => setCorrWindow(Number(e.target.value))}>
              {CORR_WINDOWS.map((w) => (
                <option key={w.value} value={w.value}>
                  {w.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {mode === "regression" && (
          <div className="field">
            <label htmlFor="lagdays">Lag (days)</label>
            <input
              id="lagdays"
              type="number"
              value={lagDays}
              step={1}
              onChange={(e) => setLagDays(Number(e.target.value))}
            />
          </div>
        )}

        <div className="field">
          <label htmlFor="start">Start</label>
          <input id="start" type="date" value={start} onChange={(e) => setStart(e.target.value)} />
        </div>

        <div className="field">
          <label htmlFor="end">End</label>
          <input id="end" type="date" value={end} onChange={(e) => setEnd(e.target.value)} />
        </div>

        {(mode === "single" || mode === "differential") && (
          <div className="field">
            <label htmlFor="events">Overlay</label>
            <label className="checkbox">
              <input
                id="events"
                type="checkbox"
                checked={showEvents}
                onChange={(e) => setShowEvents(e.target.checked)}
              />
              Policy decisions
            </label>
          </div>
        )}

        <div className="field">
          <label htmlFor="real">Rates</label>
          <label className="checkbox">
            <input id="real" type="checkbox" checked={real} onChange={(e) => setReal(e.target.checked)} />
            Real (inflation-adj.)
          </label>
        </div>

        {(mode === "single" || mode === "differential" || mode === "rolling") && (
          <div className="field">
            <label htmlFor="rec">Shading</label>
            <label className="checkbox">
              <input
                id="rec"
                type="checkbox"
                checked={showRecessions}
                onChange={(e) => setShowRecessions(e.target.checked)}
              />
              Recessions
            </label>
          </div>
        )}

        <button className="btn" onClick={() => void load()} disabled={loading}>
          {loading ? "Loading…" : "Update chart"}
        </button>

        <button className="btn btn--ghost" onClick={exportCsv} disabled={!active}>
          Download CSV
        </button>
      </div>

      {real && (
        <div className="info">
          ⓘ Showing <strong>real</strong> rates: nominal − year-over-year CPI inflation. Real-rate
          differentials often track FX better than nominal. CPI coverage on FRED supports{" "}
          <strong>US and euro-area</strong> rates only  other countries return a notice.
        </div>
      )}

      {showEvents && (mode === "single" || mode === "differential") && events?.note && (
        <div className="info">ⓘ {events.note}</div>
      )}

      {error && <div className="error">⚠ {error}</div>}

      {mode === "single" && single && (
        <div className="card">
          <div className="stats">
            <div className="stat">
              <div className="stat__label">{single.rate_meta.name}</div>
              <div className="stat__value gold">{single.rate_meta.units}</div>
            </div>
            <div className="stat">
              <div className="stat__label">{single.fx_meta.name}</div>
              <div className="stat__value silver">{single.fx_meta.units}</div>
            </div>
            <CorrelationStat r={correlation} />
          </div>
          <DualAxisChart
            data={single.points}
            leftKey="rate"
            rightKey="fx"
            leftLabel={`${single.rate_meta.name} (%)`}
            rightLabel={single.fx_meta.units}
            events={eventMarkers}
            recessions={recessionIntervals}
          />
          {showEvents && eventMarkers.length > 0 && <EventLegend />}
          <Note correlation={correlation} />
        </div>
      )}

      {mode === "differential" && diff && (
        <div className="card">
          <div className="stats">
            <div className="stat">
              <div className="stat__label">Rate differential</div>
              <div className="stat__value gold">
                {diff.base_rate_meta.country} − {diff.quote_rate_meta.country} (pp)
              </div>
            </div>
            <div className="stat">
              <div className="stat__label">{diff.fx_meta.name}</div>
              <div className="stat__value silver">{diff.fx_meta.units}</div>
            </div>
            <CorrelationStat r={correlation} />
          </div>
          <DualAxisChart
            data={diff.points}
            leftKey="differential"
            rightKey="fx"
            leftLabel={`${diff.base_rate_meta.country}−${diff.quote_rate_meta.country} rate differential (pp)`}
            rightLabel={diff.fx_meta.units}
            leftZeroLine
            events={eventMarkers}
            recessions={recessionIntervals}
          />
          {showEvents && eventMarkers.length > 0 && <EventLegend />}
          <Note correlation={correlation} differential />
        </div>
      )}

      {mode === "lag" && lag && (
        <div className="card">
          <div className="stats">
            <div className="stat">
              <div className="stat__label">Δ differential vs. FX return</div>
              <div className="stat__value gold">
                {lag.base_rate_meta.country}
                {lag.quote_rate_meta ? `−${lag.quote_rate_meta.country}` : ""} → {lag.fx_meta.name.split(" ")[0]}
              </div>
            </div>
            <div className="stat">
              <div className="stat__label">Peak correlation</div>
              <div className="stat__value silver">{lag.best_r === null ? "" : lag.best_r.toFixed(3)}</div>
            </div>
            <div className="stat">
              <div className="stat__label">at lag</div>
              <div className="stat__value">{lag.best_lag === null ? "" : `${lag.best_lag} d`}</div>
            </div>
            <div className="stat">
              <div className="stat__label">Effective N</div>
              <div className="stat__value">{Math.round(lag.n_effective)}</div>
            </div>
          </div>
          <LagChart points={lag.points} bestLag={lag.best_lag} rCritical={lag.r_critical_95} />
          <LagNote lag={lag} />
        </div>
      )}

      {mode === "regression" && reg && (
        <div className="card">
          <div className="stats">
            <div className="stat">
              <div className="stat__label">Slope (β)</div>
              <div className="stat__value gold">{reg.slope === null ? "" : reg.slope.toFixed(2)}</div>
            </div>
            <div className="stat">
              <div className="stat__label">R²</div>
              <div className="stat__value silver">{reg.r2 === null ? "" : reg.r2.toFixed(3)}</div>
            </div>
            <div className="stat">
              <div className="stat__label">r</div>
              <div className="stat__value">{reg.r === null ? "" : reg.r.toFixed(3)}</div>
            </div>
            <div className="stat">
              <div className="stat__label">Effective N</div>
              <div className="stat__value">{Math.round(reg.n_effective)}</div>
            </div>
          </div>
          <ScatterPlot
            points={reg.points}
            slope={reg.slope}
            intercept={reg.intercept}
            xLabel={`Δ ${reg.base_rate_meta.country}${
              reg.quote_rate_meta ? `−${reg.quote_rate_meta.country}` : ""
            } differential over ${reg.window}d (pp)`}
            yLabel={`${reg.fx_meta.name.split(" ")[0]} return over ${reg.window}d (%)`}
          />
          <RegressionNote reg={reg} />
        </div>
      )}

      {mode === "rolling" && rolling && (
        <RollingCard rolling={rolling} recessions={recessionIntervals} />
      )}

      {!active && !error && <div className="card">Loading data…</div>}
    </div>
  );
}

function RollingCard({
  rolling,
  recessions,
}: {
  rolling: RollingCorrResponse;
  recessions: { start: string; end: string }[];
}) {
  const valid = rolling.points.filter((p): p is { date: string; r: number; n: number } => p.r !== null);
  const rs = valid.map((p) => p.r);
  const min = rs.length ? Math.min(...rs) : null;
  const max = rs.length ? Math.max(...rs) : null;
  const latest = valid.length ? valid[valid.length - 1] : null;
  const yearsLabel =
    rolling.corr_window >= 252 ? `${(rolling.corr_window / 252).toFixed(0)}-year` : `${Math.round(rolling.corr_window / 21)}-month`;

  return (
    <div className="card">
      <div className="stats">
        <div className="stat">
          <div className="stat__label">Overall r</div>
          <div className="stat__value gold">{rolling.overall_r === null ? "" : rolling.overall_r.toFixed(3)}</div>
        </div>
        <div className="stat">
          <div className="stat__label">Latest</div>
          <div className="stat__value silver">{latest ? latest.r.toFixed(3) : ""}</div>
        </div>
        <div className="stat">
          <div className="stat__label">Range</div>
          <div className="stat__value">
            {min === null || max === null ? "" : `${min.toFixed(2)} … ${max.toFixed(2)}`}
          </div>
        </div>
      </div>
      <RollingChart points={rolling.points} overallR={rolling.overall_r} recessions={recessions} />
      <p className="note">
        Each point is the correlation between {rolling.window}-day changes in the{" "}
        {rolling.quote_rate_meta ? "rate differential" : "rate"} and {rolling.fx_meta.name.split(" ")[0]}{" "}
        returns over the trailing <strong>{yearsLabel}</strong> window. The gold dashed line is the
        full-sample average. Where the line dips well below zero, rates are driving the currency as theory
        predicts; where it rises toward (or above) zero, the relationship has{" "}
        <strong>broken down</strong>  other forces (risk sentiment, intervention, QE) dominate. Swings
        between these states are <em>regime changes</em>, which a single whole-period correlation hides.
      </p>
    </div>
  );
}

function RegressionNote({ reg }: { reg: RegressionResponse }) {
  const slope = reg.slope;
  return (
    <p className="note">
      Each dot is one {reg.window}-trading-day window: the change in the{" "}
      {reg.quote_rate_meta ? "rate differential" : "rate"} (x) vs. the currency's return (y)
      {reg.lag !== 0 ? `, with FX measured ${reg.lag} trading days later` : ""}. The gold line is the OLS fit.{" "}
      {slope === null
        ? "Not enough data to fit a line. "
        : `Slope β = ${slope.toFixed(2)} means a +1pp change in the differential is associated with about ${slope.toFixed(
            2
          )}% ${reg.fx_meta.name.split(" ")[0]} return over the window. `}
      {reg.r2 !== null &&
        `R² = ${reg.r2.toFixed(2)}  the differential change explains ~${Math.round(
          reg.r2 * 100
        )}% of the variation. `}
      <strong>{reg.significant ? "Significant" : "Not significant"}</strong> after correcting for overlap
      (effective N ≈ {Math.round(reg.n_effective)}). A low R² with a significant slope is normal in FX: rates
      are one real driver among many.
    </p>
  );
}

function EventLegend() {
  return (
    <p className="note" style={{ marginTop: 8 }}>
      <span style={{ color: "var(--gold)" }}>▏</span> Fed decisions&nbsp;&nbsp;
      <span style={{ color: "var(--silver)" }}>▏</span> ECB decisions&nbsp;&nbsp; bold lines mark an
      actual rate change; faint lines are no-change meetings. Narrow the date range to read them clearly.
    </p>
  );
}

function CorrelationStat({ r }: { r: number | null }) {
  return (
    <div className="stat">
      <div className="stat__label">Correlation (Pearson r)</div>
      <div className="stat__value">{r === null ? "" : r.toFixed(3)}</div>
    </div>
  );
}

function Note({ correlation, differential = false }: { correlation: number | null; differential?: boolean }) {
  return (
    <p className="note">
      {correlation === null
        ? "Not enough overlapping data to compute a correlation."
        : `Over this window the ${
            differential ? "rate differential" : "rate"
          } and currency show a ${describeCorrelation(correlation)} relationship (r = ${correlation.toFixed(
            2
          )}). `}
      {differential ? (
        <>
          A higher differential means the base economy pays more than the quote economy. For a pair quoted
          as <em>USD per foreign unit</em> (e.g. EUR/USD), theory expects a <em>negative</em> relationship:
          when the US out-yields the euro area, the dollar tends to strengthen and the pair falls. Note this
          correlates <em>levels</em>  see the Lead/lag tab for the more robust changes-based view.
        </>
      ) : (
        <>
          Remember: correlation here is sensitive to the window and to whether you compare rate{" "}
          <em>levels</em> vs. <em>changes</em>, and FX moves often price in rate expectations ahead of the
          actual decision.
        </>
      )}
    </p>
  );
}

function LagNote({ lag }: { lag: LagAnalysisResponse }) {
  const r = lag.best_r;
  const l = lag.best_lag;
  const crit = lag.r_critical_95;
  const ci = lag.best_r_ci;
  const significant = r !== null && crit != null && Math.abs(r) > crit;

  return (
    <p className="note">
      This correlates <em>changes</em> in the {lag.quote_rate_meta ? "rate differential" : "rate"} (over a{" "}
      {lag.window}-trading-day window) against the currency's <em>return</em> over the same window, scanned
      across lags. Using changes avoids the spurious-correlation trap of comparing two trending levels.{" "}
      {r === null || l === null
        ? "Not enough data to locate a peak. "
        : `The strongest relationship is r = ${r.toFixed(2)} at a lag of ${l} trading days` +
          (l === 0
            ? "  essentially contemporaneous, suggesting the FX market prices rate moves in within the window rather than reacting with a delay. "
            : l > 0
            ? "  the currency move tends to follow the rate-differential change, hinting the rate move leads. "
            : "  the currency move tends to precede the rate-differential change, hinting the market anticipates rate moves. ")}
      <br />
      <strong>Significance:</strong> the rolling windows overlap heavily, so the raw {lag.n_raw.toLocaleString()}{" "}
      observations only carry about {Math.round(lag.n_effective)} independent ones. Correcting for that, the
      95% noise band is ±{crit == null ? "" : crit.toFixed(2)}
      {r !== null &&
        ci &&
        ` and the peak's 95% CI is [${ci[0].toFixed(2)}, ${ci[1].toFixed(2)}]`}
      . The peak is therefore{" "}
      <strong>{significant ? "statistically significant" : "not distinguishable from noise"}</strong> at this
      window.
    </p>
  );
}
