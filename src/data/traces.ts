// All workspace, service and traffic data below is fictional.

export type Span = {
  service: string;
  /** Service that made the call. The root span has none. */
  parent?: string;
  /** Milliseconds from the start of the trace. */
  offset: number;
  duration: number;
  /** How the call failed, read as "The {service} call {failure}". */
  failure?: string;
};

export type Trace = {
  id: string;
  method: "GET" | "POST";
  path: string;
  status: number;
  duration: number;
  /** Seconds between the start of the request and the end of the time window. */
  startedAgo: number;
  /** In start order. Each service appears once per trace. */
  spans: Span[];
};

export type Route = { route: string; requests: number; errors: number };

export const workspace = {
  name: "Storefront",
  environment: "Production",
  windowMinutes: 15,
  p95LatencyMs: 231,
};

/** Traffic in the time window. The workspace totals are summed from these. */
export const routes: Route[] = [
  { route: "POST /v1/checkout", requests: 2140, errors: 31 },
  { route: "GET /v1/cart", requests: 7860, errors: 6 },
  { route: "GET /v1/products", requests: 6482, errors: 4 },
  { route: "GET /v1/orders", requests: 1720, errors: 2 },
  { route: "POST /v1/refunds", requests: 218, errors: 1 },
];

/** Newest first. The first trace is the one the inspector opens on. */
export const traces: [Trace, ...Trace[]] = [
  {
    id: "checkout",
    method: "POST",
    path: "/v1/checkout",
    status: 502,
    duration: 248,
    startedAgo: 8,
    spans: [
      { service: "gateway", offset: 0, duration: 248 },
      { service: "checkout", parent: "gateway", offset: 6, duration: 236 },
      { service: "inventory", parent: "checkout", offset: 14, duration: 41 },
      { service: "payments", parent: "checkout", offset: 62, duration: 177 },
      { service: "issuer", parent: "payments", offset: 96, duration: 112, failure: "timed out" },
    ],
  },
  {
    id: "cart",
    method: "GET",
    path: "/v1/cart",
    status: 200,
    duration: 86,
    startedAgo: 19,
    spans: [
      { service: "gateway", offset: 0, duration: 86 },
      { service: "cart", parent: "gateway", offset: 4, duration: 78 },
      { service: "inventory", parent: "cart", offset: 10, duration: 24 },
      { service: "pricing", parent: "cart", offset: 38, duration: 32 },
      { service: "tax", parent: "pricing", offset: 42, duration: 18 },
    ],
  },
  {
    id: "products",
    method: "GET",
    path: "/v1/products",
    status: 200,
    duration: 64,
    startedAgo: 31,
    spans: [
      { service: "gateway", offset: 0, duration: 64 },
      { service: "catalog", parent: "gateway", offset: 4, duration: 57 },
      { service: "inventory", parent: "catalog", offset: 10, duration: 36 },
      // Runs beside inventory and finishes first, so it adds no time to the request.
      { service: "pricing", parent: "catalog", offset: 10, duration: 28 },
      { service: "search", parent: "catalog", offset: 47, duration: 10 },
    ],
  },
  {
    id: "refunds",
    method: "POST",
    path: "/v1/refunds",
    status: 201,
    duration: 194,
    startedAgo: 52,
    spans: [
      { service: "gateway", offset: 0, duration: 194 },
      { service: "payments", parent: "gateway", offset: 5, duration: 184 },
      { service: "ledger", parent: "payments", offset: 12, duration: 28 },
      { service: "issuer", parent: "payments", offset: 48, duration: 123 },
      { service: "notify", parent: "payments", offset: 173, duration: 13 },
    ],
  },
  {
    id: "orders",
    method: "GET",
    path: "/v1/orders",
    status: 200,
    duration: 121,
    startedAgo: 74,
    spans: [
      { service: "gateway", offset: 0, duration: 121 },
      { service: "orders", parent: "gateway", offset: 5, duration: 113 },
      { service: "auth", parent: "orders", offset: 8, duration: 12 },
      { service: "orders-db", parent: "orders", offset: 26, duration: 70 },
      { service: "pricing", parent: "orders", offset: 98, duration: 14 },
    ],
  },
];
