// Thin client for the MacroSignal FastAPI backend.

const API_BASE = import.meta.env.VITE_API_BASE ?? "http://127.0.0.1:8078";

export type SeriesKind = "rate" | "fx" | "index";

export interface RecessionInterval {
  start: string;
  end: string;
}

export interface RecessionsResponse {
  intervals: RecessionInterval[];
}

export interface SeriesMeta {
  key: string;
  fred_id: string;
  name: string;
  kind: SeriesKind;
  country: string;
  units: string;
  frequency: string;
  quote: string;
}

export interface ComparePoint {
  date: string;
  rate: number | null;
  fx: number | null;
}

export interface CompareResponse {
  rate_meta: SeriesMeta;
  fx_meta: SeriesMeta;
  points: ComparePoint[];
}

export interface DifferentialPoint {
  date: string;
  base_rate: number | null;
  quote_rate: number | null;
  differential: number | null;
  fx: number | null;
}

export interface DifferentialResponse {
  base_rate_meta: SeriesMeta;
  quote_rate_meta: SeriesMeta;
  fx_meta: SeriesMeta;
  points: DifferentialPoint[];
}

export interface PolicyEvent {
  date: string;
  country: string;
  event: string;
  actual: number | null;
  prev: number | null;
  changed: boolean;
}

export interface EventsResponse {
  configured: boolean;
  note: string | null;
  events: PolicyEvent[];
}

export interface RollingCorrPoint {
  date: string;
  r: number | null;
  n: number;
}

export interface RollingCorrResponse {
  base_rate_meta: SeriesMeta;
  quote_rate_meta: SeriesMeta | null;
  fx_meta: SeriesMeta;
  window: number;
  corr_window: number;
  points: RollingCorrPoint[];
  overall_r: number | null;
}

export interface ScatterPoint {
  date: string;
  x: number;
  y: number;
}

export interface RegressionResponse {
  base_rate_meta: SeriesMeta;
  quote_rate_meta: SeriesMeta | null;
  fx_meta: SeriesMeta;
  window: number;
  lag: number;
  points: ScatterPoint[];
  slope: number | null;
  intercept: number | null;
  r: number | null;
  r2: number | null;
  n: number;
  n_effective: number;
  r_critical_95: number | null;
  significant: boolean;
}

export interface LagPoint {
  lag: number;
  r: number | null;
  n: number;
}

export interface LagAnalysisResponse {
  base_rate_meta: SeriesMeta;
  quote_rate_meta: SeriesMeta | null;
  fx_meta: SeriesMeta;
  window: number;
  points: LagPoint[];
  best_lag: number | null;
  best_r: number | null;
  n_raw: number;
  n_effective: number;
  r_critical_95: number | null;
  best_r_ci: [number, number] | null;
}

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`);
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.detail) detail = body.detail;
    } catch {
      /* ignore parse errors */
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export function fetchCatalog(kind?: SeriesKind): Promise<SeriesMeta[]> {
  const q = kind ? `?kind=${kind}` : "";
  return getJson<SeriesMeta[]>(`/api/catalog${q}`);
}

export function fetchRecessions(params: { start?: string; end?: string }): Promise<RecessionsResponse> {
  const q = new URLSearchParams();
  if (params.start) q.set("start", params.start);
  if (params.end) q.set("end", params.end);
  const qs = q.toString();
  return getJson<RecessionsResponse>(`/api/recessions${qs ? `?${qs}` : ""}`);
}

export function fetchCompare(params: {
  rate: string;
  fx: string;
  real?: boolean;
  start?: string;
  end?: string;
}): Promise<CompareResponse> {
  const q = new URLSearchParams({ rate: params.rate, fx: params.fx });
  if (params.real) q.set("real", "true");
  if (params.start) q.set("start", params.start);
  if (params.end) q.set("end", params.end);
  return getJson<CompareResponse>(`/api/compare?${q.toString()}`);
}

export function fetchDifferential(params: {
  base_rate: string;
  quote_rate: string;
  fx: string;
  real?: boolean;
  start?: string;
  end?: string;
}): Promise<DifferentialResponse> {
  const q = new URLSearchParams({
    base_rate: params.base_rate,
    quote_rate: params.quote_rate,
    fx: params.fx,
  });
  if (params.real) q.set("real", "true");
  if (params.start) q.set("start", params.start);
  if (params.end) q.set("end", params.end);
  return getJson<DifferentialResponse>(`/api/differential?${q.toString()}`);
}

export function fetchEvents(params: {
  start: string;
  end: string;
  countries: string;
}): Promise<EventsResponse> {
  const q = new URLSearchParams({
    start: params.start,
    end: params.end,
    countries: params.countries,
  });
  return getJson<EventsResponse>(`/api/events?${q.toString()}`);
}

export function fetchRollingCorrelation(params: {
  base_rate: string;
  quote_rate?: string;
  fx: string;
  window?: number;
  corr_window?: number;
  real?: boolean;
  start?: string;
  end?: string;
}): Promise<RollingCorrResponse> {
  const q = new URLSearchParams({ base_rate: params.base_rate, fx: params.fx });
  if (params.quote_rate) q.set("quote_rate", params.quote_rate);
  if (params.window) q.set("window", String(params.window));
  if (params.corr_window) q.set("corr_window", String(params.corr_window));
  if (params.real) q.set("real", "true");
  if (params.start) q.set("start", params.start);
  if (params.end) q.set("end", params.end);
  return getJson<RollingCorrResponse>(`/api/rolling-correlation?${q.toString()}`);
}

export function fetchRegression(params: {
  base_rate: string;
  quote_rate?: string;
  fx: string;
  window?: number;
  lag?: number;
  real?: boolean;
  start?: string;
  end?: string;
}): Promise<RegressionResponse> {
  const q = new URLSearchParams({ base_rate: params.base_rate, fx: params.fx });
  if (params.quote_rate) q.set("quote_rate", params.quote_rate);
  if (params.window) q.set("window", String(params.window));
  if (params.lag != null) q.set("lag", String(params.lag));
  if (params.real) q.set("real", "true");
  if (params.start) q.set("start", params.start);
  if (params.end) q.set("end", params.end);
  return getJson<RegressionResponse>(`/api/regression?${q.toString()}`);
}

export function fetchLagAnalysis(params: {
  base_rate: string;
  quote_rate?: string;
  fx: string;
  window?: number;
  max_lag?: number;
  real?: boolean;
  start?: string;
  end?: string;
}): Promise<LagAnalysisResponse> {
  const q = new URLSearchParams({ base_rate: params.base_rate, fx: params.fx });
  if (params.quote_rate) q.set("quote_rate", params.quote_rate);
  if (params.window) q.set("window", String(params.window));
  if (params.max_lag) q.set("max_lag", String(params.max_lag));
  if (params.real) q.set("real", "true");
  if (params.start) q.set("start", params.start);
  if (params.end) q.set("end", params.end);
  return getJson<LagAnalysisResponse>(`/api/lag-analysis?${q.toString()}`);
}
