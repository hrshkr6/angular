# Angular Universal SSR — Interview Questions

---

## The Basics

### Q1: What is Angular Universal and what problem does it solve?

**Answer (STAR):**

**Situation:** Angular, by default, ships an almost-empty HTML file to the browser. The browser then downloads JavaScript, executes it, and builds the DOM. During this time — which can be 2–5 seconds on slow connections — the user sees a blank white screen.

**Task:** Angular Universal moves the initial rendering from the browser to a Node.js server.

**Action:** When a request comes in, the Node.js server bootstraps an Angular application in a server-side context, renders the full component tree to an HTML string, and sends that complete HTML to the browser. The browser displays content immediately. Then Angular's JavaScript loads and **hydrates** the static HTML — attaching event listeners and making it interactive without destroying and re-creating the DOM.

**Result:** Three concrete benefits:
1. **SEO**: Search engine crawlers receive fully populated HTML to index
2. **Performance**: First Contentful Paint drops from 2–5s to ~200–300ms
3. **Social sharing**: `og:title`, `og:description` meta tags are in the initial HTML, so Twitter/LinkedIn previews work correctly

---

### Q2: What is hydration and why did Angular change from destructive to non-destructive hydration?

**Answer:**

**Hydration** is the process where the browser's Angular app "takes over" the server-rendered static HTML and makes it interactive.

**Destructive hydration** (pre-Angular 16): Angular ignored the server-rendered DOM entirely, wiped it, and re-rendered the entire component tree from scratch. This caused a flash of unstyled content (FOUC) as the DOM briefly disappeared during re-render.

**Non-destructive hydration** (Angular 16+, enabled via `provideClientHydration()`): Angular walks the existing server-rendered DOM, reconciles it with its virtual component tree, and attaches event listeners without touching the HTML. The result is:
- No visible flicker
- Faster Time to Interactive (no re-render work)
- Better Core Web Vitals scores — especially CLS (Cumulative Layout Shift)

The key mental model: destructive hydration is like demolishing a house to move in; non-destructive is like just unlocking the doors.

---

### Q3: Why must you use `provideHttpClient(withFetch())` in an SSR app?

**Answer:**

Angular's `HttpClient` defaults to using `XMLHttpRequest` under the hood. `XMLHttpRequest` is a browser-only API — it does not exist in Node.js. When your SSR server tries to make an HTTP call (e.g., in a component's `ngOnInit` during server rendering), it crashes with `XMLHttpRequest is not defined`.

`withFetch()` switches `HttpClient` to use the native `fetch` API, which is available in Node.js 18+ and all modern browsers. This makes HTTP calls work identically on both platforms.

Additionally, `withFetch()` enables automatic HTTP TransferState, where responses from the server are embedded in the HTML and replayed on the client, preventing duplicate network requests.

---

## The Scenario

### Q4: A product detail page at `/products/123` loads correctly in the browser, but Google Search Console reports the page can't be indexed. The page source shows only `<app-root></app-root>`. How do you diagnose and fix this?

**Answer (STAR):**

**Situation:** The page source shows an empty app root — classic CSR symptom. The JavaScript builds the page, but Google's crawler sees nothing.

**Task:** Enable SSR for that route while keeping existing functionality.

**Action (step by step):**

1. **Add SSR if not present:** `ng add @angular/ssr`

2. **Check the render mode** — if using Angular 17.2+ `RenderMode`, verify `/products/:id` is set to `RenderMode.Server` (or `Prerender` if feasible):
   ```typescript
   // app.routes.server.ts
   { path: 'products/:id', renderMode: RenderMode.Server }
   ```

3. **Fix browser API usage** — the most common cause of SSR failure on product pages. Check for `localStorage`, `window.scroll`, or third-party libraries (e.g., image carousels) that use `document`. Wrap with `afterNextRender` or `isPlatformBrowser`.

4. **Fix HTTP calls** — ensure `provideHttpClient(withFetch())` is configured so the API call works server-side.

5. **Verify transfer state** — confirm the API isn't called twice by checking Network tab: the XHR should not appear on initial load (server handled it).

6. **Test:** `ng build && node dist/my-app/server/server.mjs`, then `curl http://localhost:4000/products/123 | grep "<h1>"` — the product title must appear in the raw HTML.

**Result:** Google can now crawl and index the product page. Organic traffic improves within the next crawl cycle.

---

### Q5: After deploying SSR to production, you notice the Node.js server memory usage grows continuously and the process eventually crashes. What are the likely causes and how do you fix them?

**Answer (STAR):**

**Situation:** Memory grows linearly with requests — classic memory leak pattern in SSR.

**Task:** Identify and eliminate server-side memory leaks.

**Action:**

The root causes in Angular SSR are almost always **singleton services holding mutable state**:

**Cause 1 — `providedIn: 'root'` services with Subjects**
```typescript
// PROBLEM: BehaviorSubject lives for the entire server process
// It accumulates data from every request — never garbage collected
@Injectable({ providedIn: 'root' })
export class CartService {
  cart$ = new BehaviorSubject<Item[]>([]);
}
```
Fix: Provide the service at the component level or use `providedIn: 'platform'` carefully.

**Cause 2 — Subscriptions never unsubscribed**
Services that subscribe to intervals or HTTP polling and don't implement `ngOnDestroy` will hold references forever.
Fix: Always `takeUntilDestroyed()` or call `.complete()` in `ngOnDestroy`.

**Cause 3 — Third-party global state**
Some libraries attach event listeners to `globalThis` or store singletons. They were never designed for server-side execution.
Fix: Lazy-import these libraries inside `isPlatformBrowser` guards.

**Cause 4 — Missing Angular application teardown**
Each SSR render creates a full Angular app. If the `CommonEngine` doesn't properly destroy it after rendering, memory accumulates.
Fix: Ensure you're using `@angular/ssr`'s `CommonEngine`, which handles cleanup — not a custom renderer.

**Monitoring:** Add heap usage logging: `process.memoryUsage().heapUsed` per request. If it grows monotonically, a leak exists.

**Result:** After fixing service scoping and adding `ngOnDestroy` cleanup, memory stabilizes at a constant level regardless of request count.

---

## The Comparison

### Q6: Compare CSR, SSR, and SSG. When would you choose each in a large enterprise Angular app?

**Answer:**

| | CSR | SSR | SSG |
|--|-----|-----|-----|
| **When rendered** | Browser (on load) | Server (per request) | Build time |
| **SEO** | Poor | Excellent | Excellent |
| **First paint** | Slow (JS must execute) | Fast | Fastest (CDN) |
| **Data freshness** | Always live | Always live | Stale after build |
| **Server cost** | Zero | High (CPU per req) | Zero |
| **Personalization** | Full | Complex | None |

**Real-world decision matrix:**

- **CSR** → Admin dashboards, authenticated SPAs (banking portals, internal tools). SEO doesn't matter; data is always personalized.

- **SSR** → E-commerce product pages, news articles, real-time inventory pages. Data changes frequently, SEO critical, can't pre-render thousands of SKUs.

- **SSG** → Marketing pages, documentation sites, blogs. Content rarely changes, maximum performance needed, serve from CDN globally.

**The modern answer for enterprise:** Use **all three** via Angular's `RenderMode` API. A single app can have:
- `/` → `Prerender` (SSG)
- `/products/:id` → `Server` (SSR)
- `/dashboard` → `Client` (CSR)

This is called **hybrid rendering** and is the industry standard.

---

### Q7: What is TransferState and how does automatic HTTP transfer state differ from manual TransferState?

**Answer:**

**The problem:** Without TransferState, a component that fetches data in `ngOnInit` runs twice — once on the server (during SSR) and once on the browser (during hydration). The user sees the page load, then data disappear briefly as Angular re-fetches it.

**TransferState** is a mechanism to serialize server-fetched data into a `<script type="application/json">` block embedded in the HTML. On the browser, Angular reads from this embedded JSON instead of making a new HTTP request.

**Automatic (Angular 17+ with `withFetch()`):**
Angular intercepts all `HttpClient` responses on the server, automatically stores them keyed by URL, and on the browser, replays them from cache for identical URLs. Zero configuration needed. Works for 95% of use cases.

```typescript
provideHttpClient(withFetch()) // That's it — automatic transfer state enabled
```

**Manual TransferState:**
Required when:
- You fetch data outside of `HttpClient` (e.g., database query directly in a server-side interceptor)
- You need custom cache key logic
- You're using a third-party data fetching library

```typescript
const KEY = makeStateKey<Product>('product-detail');

// Server
this.transferState.set(KEY, productData);

// Browser
if (this.transferState.hasKey(KEY)) {
  const data = this.transferState.get(KEY, null);
  this.transferState.remove(KEY); // Important: prevents stale data on next navigation
}
```

The key difference: automatic is URL-keyed and zero-config; manual gives you full control over keys, TTL, and which data is transferred.

---

## The Senior / Architect

### Q8: Your SSR Node.js server handles 1,000 requests/minute. Response times are degrading under load. What architectural strategies would you implement to scale SSR?

**Answer (STAR):**

**Situation:** SSR is inherently expensive — each request spins up an Angular app, executes all component logic, and generates HTML. At high concurrency, this saturates Node.js (single-threaded event loop).

**Task:** Scale SSR to handle production traffic without degrading response times.

**Action — layered caching strategy:**

**Layer 1 — Express-level in-memory cache (ms gains, simple)**
Cache rendered HTML in an LRU cache for 30–60 seconds. Amortizes rendering cost across many requests for the same URL.
```typescript
import { LRUCache } from 'lru-cache';
const cache = new LRUCache<string, string>({ max: 500, ttl: 60_000 });

// Before rendering: check cache
// After rendering: store in cache
```

**Layer 2 — CDN/Edge cache (most impactful)**
Set `Cache-Control: public, max-age=60, stale-while-revalidate=300`. Cloudflare, Fastly, or AWS CloudFront will cache rendered pages at edge nodes globally. Node.js only processes the first request per cache TTL.

**Layer 3 — Horizontal scaling**
Run multiple Node.js instances behind a load balancer (NGINX/ALB). Use PM2 with cluster mode to utilize all CPU cores:
```
pm2 start server.mjs -i max  # One process per CPU core
```

**Layer 4 — Smart render mode selection**
Re-audit which routes truly need SSR. Migrate stable content to SSG (`RenderMode.Prerender`). A pre-rendered page requires zero server compute per request — just a CDN file serve.

**Layer 5 — Stale-While-Revalidate pattern**
Serve cached HTML immediately (even if slightly stale) while regenerating in the background. Users never wait for a fresh render.

**Result:** With CDN caching + SSG for static routes, 80% of traffic is served from cache/CDN with zero Node.js involvement. The remaining 20% (truly dynamic) is handled by the scaled Node.js cluster.

---

### Q9: A junior developer on your team adds `window.addEventListener('resize', handler)` directly in a component. What are the risks in an SSR context and what is the correct architecture?

**Answer:**

**Risk 1 — Server crash (immediate):** `window` is not defined in Node.js. The SSR server will throw `ReferenceError: window is not defined` on every request, causing 500 errors for all users.

**Risk 2 — Memory leak (subtle):** Even if guarded with `isPlatformBrowser`, if the event listener is added in `ngOnInit` but never removed, every component instance leaks a listener. In CSR this causes memory growth; in SSR, if somehow invoked, it could affect the server process.

**Correct architecture:**

**Option A — `afterNextRender` (Angular 16+, simplest)**
```typescript
constructor() {
  afterNextRender(() => {
    // Only runs in browser, never on server
    window.addEventListener('resize', this.onResize);
  });
}
```

**Option B — Angular `fromEvent` + `takeUntilDestroyed` (reactive, preferred)**
```typescript
import { fromEvent } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { isPlatformBrowser } from '@angular/common';

export class MyComponent {
  private platformId = inject(PLATFORM_ID);

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      fromEvent(window, 'resize')
        .pipe(takeUntilDestroyed()) // Auto-unsubscribes when component destroyed
        .subscribe(this.onResize);
    }
  }
}
```

**Option C — Angular CDK `BreakpointObserver` (fully SSR-safe, no manual guards needed)**
```typescript
import { BreakpointObserver } from '@angular/cdk/layout';

// CDK handles SSR safety internally
this.breakpointObserver.observe('(max-width: 768px)')
  .pipe(takeUntilDestroyed())
  .subscribe(result => { ... });
```

The architectural principle: **never directly access browser globals** (`window`, `document`, `navigator`) — always go through Angular abstractions or guards. This makes components portable between server and browser contexts by design.

---

### Q10: Explain the concept of "request isolation" in SSR and how Angular's dependency injection system helps (or can hurt) it.

**Answer:**

**Request isolation** means that data, state, and side effects from one user's request must never bleed into another user's response. This is fundamental to SSR correctness and security (imagine User A seeing User B's shopping cart).

**How Angular DI can hurt isolation:**

Angular's `providedIn: 'root'` creates a **singleton** scoped to the entire application. In the browser, "the entire application" is one user's browser tab — isolation is fine. On the server, "the entire application" is the **server process itself**, shared across all concurrent requests.

```typescript
// DANGEROUS: This service instance is shared across ALL users' requests
@Injectable({ providedIn: 'root' })
export class AuthService {
  currentUser: User | null = null; // User A's data could be seen by User B
}
```

**How to achieve request isolation:**

**Strategy 1 — Component-level providers**
Services provided in `@Component({ providers: [...] })` are instantiated per-component and destroyed when the component is destroyed (which happens after each SSR render).

**Strategy 2 — `REQUEST` token (Angular Universal)**
Angular SSR provides a `REQUEST` injection token representing the current HTTP request. Services can inject this to scope their state to the request:
```typescript
import { REQUEST } from '@angular/ssr/tokens'; // Angular 17.1+

@Injectable()
export class UserContextService {
  private request = inject(REQUEST, { optional: true }); // null in browser
  // Use this.request.headers to get user-specific data
}
```

**Strategy 3 — Stateless services**
The gold standard: services that hold no mutable state between calls. They accept parameters and return values — no instance variables. These are inherently safe on the server.

**The DI hierarchy in SSR:**
```
Platform Injector (one per server process)
  └── Application Injector (one per request render)
        └── Environment Injector
              └── Component Injector (one per component instance)
```

`providedIn: 'root'` lands at the **Application Injector** level — scoped to one render invocation. But if the `CommonEngine` reuses application state across renders (which it can under some configurations), even this isn't safe. Component-level providers are the safest choice for user-specific state.
