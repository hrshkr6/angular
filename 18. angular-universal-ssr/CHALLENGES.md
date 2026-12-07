# Angular Universal SSR — Machine Coding Challenges

---

## Level 1 — Junior: SSR-Safe Blog Post Page

### Scenario
You are building a public blog. The marketing team reports that Google is not indexing any blog posts. After investigation, you find the app is a pure CSR Angular app. Your task is to create an SSR-compatible blog post component that fetches and renders content server-side.

### Requirements
1. Create a `BlogPostComponent` that fetches a post from `https://jsonplaceholder.typicode.com/posts/1`
2. The HTTP call must work on both server and browser (use `withFetch()`)
3. Display the post's `title` and `body` on the page
4. The component must **not** double-fetch — use automatic HTTP transfer state
5. Add a `<title>` meta tag using Angular's `Title` service that gets set to the post's title
6. Verify SSR is working by checking the page source (right-click → View Page Source) — the content must be in the raw HTML, not injected by JS

### Starter Setup
```bash
ng new blog-ssr --ssr
cd blog-ssr
ng generate component blog-post
```

### Acceptance Criteria
- [ ] `ng build && node dist/blog-ssr/server/server.mjs` runs without errors
- [ ] Visiting `http://localhost:4000` and viewing page source shows the post title in the HTML
- [ ] Network tab shows the API is called only **once** (server handles it, browser uses transfer state)
- [ ] The `<title>` in the page source reflects the post's title

### What You'll Learn
- Basic SSR project structure
- `provideHttpClient(withFetch())` necessity
- `provideClientHydration()` for hydration
- Angular `Title` service
- The concept of transfer state (automatic)

---

## Level 2 — Mid: E-Commerce Product Page with Per-Route Render Mode

### Scenario
You are building an e-commerce site. Different pages have different rendering requirements:
- `/` (Home): Pre-rendered at build time (static, rarely changes)
- `/products` (Product Listing): Server-rendered per-request (inventory changes frequently)
- `/dashboard` (User Dashboard): Client-rendered only (requires authentication, personalized)
- `/about` (About Page): Pre-rendered at build time

### Requirements
1. Set up a new Angular SSR project with **4 routes** as described above
2. Configure `app.routes.server.ts` with the correct `RenderMode` for each route
3. The `/products` route must fetch from `https://jsonplaceholder.typicode.com/posts?_limit=10` and render on the server
4. The `/dashboard` route must use `isPlatformBrowser` to read from `localStorage` and display a fake "Welcome, [username]" message — this must NOT crash the server
5. Add a visible indicator on each page showing which render mode was used (hint: inject `PLATFORM_ID` and display "Rendered on: Server" or "Rendered on: Browser")
6. The `/dashboard` link must still work (CSR fallback) when navigating directly to it

### Acceptance Criteria
- [ ] `app.routes.server.ts` exists and is registered in `app.config.server.ts`
- [ ] Viewing `/products` page source shows product titles in raw HTML
- [ ] Viewing `/dashboard` page source shows only the shell (no "Welcome" text — it's CSR)
- [ ] Navigating to `/dashboard` in browser shows the Welcome message
- [ ] No `localStorage is not defined` error in server logs
- [ ] Build and serve work without errors

### What You'll Learn
- `RenderMode.Prerender`, `RenderMode.Server`, `RenderMode.Client`
- `provideServerRoutesConfig`
- `isPlatformBrowser` guard pattern
- Per-route rendering strategy — the industry-standard approach

---

## Level 3 — Senior/Architect: SSR with Custom Transfer State, SEO Service, and Server Memory Safety

### Scenario
You are the lead engineer on a news aggregator platform. You need to build an architecture that:
1. Fetches article data server-side and transfers it to the client without double-fetching
2. Dynamically sets SEO meta tags per article (title, description, og:image) for social sharing
3. Ensures that a singleton `ReadingHistoryService` (which uses a BehaviorSubject) does **not** leak state between users on the server
4. Handles SSR failures gracefully by falling back to CSR

### Requirements

#### Part A — SEO Meta Service
Create a `SeoService` that:
```typescript
interface SeoConfig {
  title: string;
  description: string;
  ogImage: string;
  ogUrl: string;
  canonicalUrl: string;
}
```
- Uses Angular's `Title` and `Meta` services
- Sets `og:title`, `og:description`, `og:image`, `og:url`, `og:type`
- Sets a `canonical` link element using `DOCUMENT` injection (not `document` directly)
- Has a `setDefaults()` method that resets all meta tags when navigating away
- Can be called from both server and browser context safely

#### Part B — Manual TransferState
The `ArticleService` fetches from a hypothetical `/api/articles/:id` endpoint. Implement **manual** TransferState (do not rely on automatic HTTP transfer cache, to demonstrate you understand the underlying mechanism):
- Use `makeStateKey<Article>('article-{id}')` with dynamic keys
- On the server: fetch, set state, return data
- On the browser: check state key first, consume and remove it, then return data
- Use `isPlatformServer` / `isPlatformBrowser` correctly

#### Part C — Request-Scoped Service (Memory Safety)
The `ReadingHistoryService` tracks articles a user has viewed (stored in a BehaviorSubject array). Demonstrate the memory leak problem and then fix it:
1. First, show (in comments) how `providedIn: 'root'` would cause cross-request state contamination on the server
2. Fix it by providing the service at the component level via `providers: [ReadingHistoryService]` in the component decorator
3. Add an `ngOnDestroy` that calls `.complete()` on the BehaviorSubject

#### Part D — Error Boundary in `server.ts`
Modify `server.ts` to:
- Wrap `commonEngine.render()` in try/catch
- On failure: log the error with the request URL, then serve the static CSR `index.html` as fallback
- Add a `/health` endpoint that returns `{ status: 'ok', timestamp: Date.now() }` — used by load balancers

#### Part E — SSR Performance: Caching Rendered HTML
Add a simple in-memory LRU cache to `server.ts` (use the `lru-cache` npm package):
- Cache key: `req.url`
- TTL: 60 seconds
- Skip caching for URLs containing `/dashboard` or `/admin`
- Add a `X-Cache: HIT` or `X-Cache: MISS` response header

### Acceptance Criteria
- [ ] `SeoService.set()` called in a component's `ngOnInit` — page source shows correct `og:` meta tags
- [ ] `ArticleService` logs "Serving from TransferState" on the browser's first load — only ONE network request to `/api/articles` visible in DevTools
- [ ] `ReadingHistoryService` is component-scoped — switching between article routes does not accumulate history across requests on the server
- [ ] Intentionally throwing an error in `bootstrap` causes `server.ts` to serve `index.html` instead of a 500 page
- [ ] `/health` endpoint returns 200 with JSON
- [ ] Second request to the same URL within 60s returns `X-Cache: HIT` header
- [ ] Direct navigation to `/dashboard` returns CSR shell (no SSR attempted)

### What You'll Learn
- Deep understanding of Angular's rendering pipeline
- Manual vs. automatic TransferState — when to use each
- Server-side memory safety — the most common production SSR bug
- Per-request service scoping strategy
- SSR error boundaries and graceful degradation
- HTTP response caching at the Express layer — reduces Node.js CPU load by 90%+
