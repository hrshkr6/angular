# Angular Universal & Server-Side Rendering (SSR)

## Core Concept

By default, Angular runs entirely in the **browser** — your server sends a nearly empty HTML file, and JavaScript bootstraps the app. This is **Client-Side Rendering (CSR)**. The user sees a blank screen until JS downloads, parses, and executes.

**Angular Universal** is the technology that lets Angular run on a **Node.js server**, generating fully populated HTML before it ever reaches the browser. This is **Server-Side Rendering (SSR)**.

```
CSR Flow:
Browser → GET /            → Server sends: <div id="app"></div>
Browser → downloads JS     → JS executes → DOM painted (2-5s blank screen)

SSR Flow:
Browser → GET /            → Server executes Angular → sends full HTML
Browser renders HTML       → Downloads JS → "Hydrates" → App interactive
                              (user sees content immediately, ~300ms)
```

---

## Why SSR Exists — The Three Problems It Solves

### 1. SEO (Search Engine Optimization)
Google's crawler visits your URL and reads the HTML. With CSR, it gets `<div id="app"></div>` — nothing to index. With SSR, it gets fully rendered content. For e-commerce, blogs, or any public-facing app, this is **critical**.

### 2. Performance — First Contentful Paint (FCP)
The Core Web Vitals metric **LCP (Largest Contentful Paint)** must be under 2.5s. SSR serves pre-rendered HTML so users see real content in milliseconds, not after JS executes.

### 3. Social Sharing (Open Graph)
When you share a link on Twitter/LinkedIn, their crawlers fetch the URL and read `<meta og:title>` tags. CSR never populates those tags. SSR does.

---

## How Angular Universal Works Internally

```
                  ┌─────────────────────────────┐
                  │         Node.js Server       │
                  │                              │
Request ────────► │  Express.js + Angular Engine │
                  │                              │
                  │  1. Creates Angular App in   │
                  │     a server-side context    │
                  │                              │
                  │  2. Renders component tree   │
                  │     to HTML string           │
                  │                              │
                  │  3. Serializes app state     │
                  │     into TransferState       │
                  │                              │
                  └──────────┬──────────────────┘
                             │
                  Full HTML + State JSON
                             │
                  ┌──────────▼──────────────────┐
                  │         Browser              │
                  │                              │
                  │  1. Paints HTML immediately  │
                  │                              │
                  │  2. Downloads Angular JS     │
                  │                              │
                  │  3. HYDRATION: Angular      │
                  │     re-uses existing DOM     │
                  │     instead of re-creating   │
                  │                              │
                  └─────────────────────────────┘
```

The critical step is **Hydration** — Angular v16+ has **non-destructive hydration**, meaning it doesn't wipe and re-render the server-generated DOM. It walks the existing DOM and attaches event listeners. Pre-v16 used destructive hydration (flash of unstyled content on re-render).

---

## Setting Up Angular Universal (Angular 17+ / Standalone)

Angular 17+ includes SSR support built-in. The CLI handles setup.

### New Project with SSR
```bash
ng new my-app --ssr
```

### Add SSR to Existing Project
```bash
ng add @angular/ssr
```

This command modifies your project and generates:
```
my-app/
├── src/
│   ├── app/
│   │   └── app.config.ts          # Browser config
│   ├── app.config.server.ts       # Server-specific config (merged with browser)
│   └── main.server.ts             # Server bootstrap entry point
├── server.ts                      # Express.js server
└── angular.json                   # Updated with "server" builder
```

---

## Key Configuration Files

### `app.config.ts` (Browser)
```typescript
import { ApplicationConfig } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideClientHydration } from '@angular/platform-browser';
import { provideHttpClient, withFetch } from '@angular/common/http';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideClientHydration(),   // ← Enables non-destructive hydration
    provideHttpClient(withFetch()) // ← withFetch() required for SSR
  ]
};
```

**Why `withFetch()`?** Node.js doesn't have `XMLHttpRequest`. `withFetch()` forces Angular's HTTP client to use the native `fetch` API, which works in both browser and Node environments.

**Why `provideClientHydration()`?** Tells Angular to reuse the server-rendered DOM instead of destroying and re-rendering it.

### `app.config.server.ts` (Server — merged with browser config)
```typescript
import { mergeApplicationConfig, ApplicationConfig } from '@angular/core';
import { provideServerRendering } from '@angular/platform-server';
import { appConfig } from './app.config';

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering() // ← Enables Angular to run in Node.js
  ]
};

// Server config merges ON TOP of browser config
export const config = mergeApplicationConfig(appConfig, serverConfig);
```

### `main.server.ts`
```typescript
import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app/app.component';
import { config } from './app/app.config.server';

// This is what the Express server calls for each request
const bootstrap = () => bootstrapApplication(AppComponent, config);
export default bootstrap;
```

### `server.ts` (Express Server)
```typescript
import { APP_BASE_HREF } from '@angular/common';
import { CommonEngine } from '@angular/ssr';
import express from 'express';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import bootstrap from './src/main.server';

export function app(): express.Express {
  const server = express();
  const serverDistFolder = dirname(fileURLToPath(import.meta.url));
  const browserDistFolder = resolve(serverDistFolder, '../browser');
  const indexHtml = join(serverDistFolder, 'index.server.html');

  const commonEngine = new CommonEngine();

  // Serve static files from /browser
  server.get('**', express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
  }));

  // Handle all other requests via Angular Universal
  server.get('**', (req, res, next) => {
    const { protocol, originalUrl, baseUrl, headers } = req;

    commonEngine
      .render({
        bootstrap,
        documentFilePath: indexHtml,
        url: `${protocol}://${headers.host}${originalUrl}`,
        publicPath: browserDistFolder,
        providers: [{ provide: APP_BASE_HREF, useValue: baseUrl }],
      })
      .then((html) => res.send(html))
      .catch((err) => next(err));
  });

  return server;
}
```

---

## The #1 Problem: Browser APIs in Server Context

On the server, there is no `window`, `document`, `localStorage`, or `navigator`. Any code that uses these will **crash Node.js**.

### The Naive (Broken) Approach
```typescript
// ❌ CRASHES the server
@Component({ ... })
export class MyComponent implements OnInit {
  ngOnInit() {
    const token = localStorage.getItem('token'); // ReferenceError: localStorage is not defined
    window.scrollTo(0, 0);                       // ReferenceError: window is not defined
  }
}
```

### Solution 1: `isPlatformBrowser` Guard
```typescript
import { Component, OnInit, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

@Component({ ... })
export class MyComponent implements OnInit {
  private platformId = inject(PLATFORM_ID);

  ngOnInit() {
    if (isPlatformBrowser(this.platformId)) {
      // This block ONLY runs in the browser
      const token = localStorage.getItem('token');
      window.scrollTo(0, 0);
    }
  }
}
```

### Solution 2: `afterNextRender` (Angular 16+, Preferred)
`afterNextRender` is a lifecycle hook that **only runs in the browser**, never on the server. It's the cleanest modern solution.

```typescript
import { Component, afterNextRender, ElementRef, viewChild } from '@angular/core';

@Component({ ... })
export class MyComponent {
  private chartEl = viewChild<ElementRef>('chartCanvas');

  constructor() {
    afterNextRender(() => {
      // Safe: this never executes on the server
      const ctx = this.chartEl()?.nativeElement.getContext('2d');
      // Initialize Chart.js here
    });
  }
}
```

### Solution 3: Inject `DOCUMENT` Token
Instead of `document` directly, inject Angular's `DOCUMENT` token which is safely abstracted.
```typescript
import { Inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';

@Component({ ... })
export class MyComponent {
  constructor(@Inject(DOCUMENT) private document: Document) {
    // Works on server AND browser (server has a virtual document)
    this.document.title = 'My Page';
  }
}
```

---

## TransferState — Preventing Double HTTP Requests

Without TransferState, this happens:
1. **Server** fetches `/api/products` → renders HTML with data
2. HTML sent to browser
3. **Browser** bootstraps Angular, `ngOnInit` runs again → fetches `/api/products` **again**
4. Flickering! Data disappears then reappears

**TransferState** serializes the server's HTTP response into a JSON blob embedded in the HTML. When the browser hydrates, Angular reads from this cache instead of making a new request.

### Angular 17+ — Automatic TransferState with `withFetch()`
If you use `provideHttpClient(withFetch())`, Angular **automatically** handles TransferState for HTTP calls. No manual work needed.

```typescript
// app.config.ts
provideHttpClient(
  withFetch(),
  withHttpTransferCacheOptions({
    includePostRequests: false, // optional: also cache POST requests
  })
)
```

### Manual TransferState (for non-HTTP data)
```typescript
import { Component, inject, makeStateKey, TransferState } from '@angular/core';
import { isPlatformServer } from '@angular/common';

const PRODUCTS_KEY = makeStateKey<Product[]>('products');

@Component({ ... })
export class ProductListComponent implements OnInit {
  private transferState = inject(TransferState);
  private platformId = inject(PLATFORM_ID);
  products: Product[] = [];

  ngOnInit() {
    // Check if data was transferred from server
    if (this.transferState.hasKey(PRODUCTS_KEY)) {
      this.products = this.transferState.get(PRODUCTS_KEY, []);
      this.transferState.remove(PRODUCTS_KEY); // Clean up after use
      return;
    }

    // Otherwise fetch (this is the server path, or browser on direct nav)
    this.fetchProducts().subscribe(data => {
      this.products = data;
      if (isPlatformServer(this.platformId)) {
        // Server: save to transfer state
        this.transferState.set(PRODUCTS_KEY, data);
      }
    });
  }
}
```

---

## Static Site Generation (SSG / Pre-rendering)

SSG is the third option alongside CSR and SSR. Pages are pre-rendered **at build time**, not per-request. The output is static HTML files that can be served from a CDN.

```
Build Time:  ng build → Angular executes routes → generates /index.html, /about/index.html, /blog/1/index.html
Deploy:      Upload HTML files to CDN
Request:     CDN serves pre-built HTML instantly (fastest possible)
```

### Configure Pre-rendering in `angular.json`
```json
{
  "architect": {
    "build": {
      "configurations": {
        "production": {
          "prerender": true
        }
      }
    }
  }
}
```

### Pre-render Specific Routes
```json
{
  "prerender": {
    "routesFile": "routes.txt"
  }
}
```

`routes.txt`:
```
/
/about
/blog/1
/blog/2
/products/angular-book
```

### Dynamic Routes with `PrerenderFallback`
For routes with dynamic params (e.g., `/products/:id`), configure fallback behavior:
```typescript
// app.routes.ts
{
  path: 'products/:id',
  component: ProductDetailComponent,
  data: {
    // Options: 'server' (SSR fallback), 'client' (CSR fallback), 'none' (404)
    renderMode: RenderMode.Prerender
  }
}
```

---

## RenderMode API (Angular 17.2+)

Angular 17.2 introduced per-route render mode configuration directly in the router.

```typescript
// app.routes.server.ts (new file)
import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  {
    path: '',             // Home page
    renderMode: RenderMode.Prerender  // Pre-render at build time (fastest)
  },
  {
    path: 'about',
    renderMode: RenderMode.Prerender
  },
  {
    path: 'dashboard',
    renderMode: RenderMode.Client     // CSR — has auth, personalized data
  },
  {
    path: 'products/:id',
    renderMode: RenderMode.Server     // SSR per-request (dynamic content)
  }
];
```

Register it in `app.config.server.ts`:
```typescript
import { provideServerRoutesConfig } from '@angular/ssr';
import { serverRoutes } from './app.routes.server';

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(),
    provideServerRoutesConfig(serverRoutes) // ← Register route config
  ]
};
```

This is the **industry standard** approach — different pages have different rendering needs.

---

## Build and Run

```bash
# Build for production (outputs /dist/browser and /dist/server)
ng build

# Run the SSR server
node dist/my-app/server/server.mjs

# Or with npm script (from package.json)
npm run serve:ssr:my-app
```

---

## The Industry Way — Enterprise-Scale SSR

### 1. Caching at the Edge
Running SSR per-request is expensive. At scale:
- Use **Nginx / Varnish / CDN (Cloudflare, Fastly)** to cache rendered HTML
- Cache headers: `Cache-Control: public, max-age=60, stale-while-revalidate=300`
- Use route-level cache keys (URL + query params)

### 2. Separate Rendering from API Server
```
Browser → CDN Cache → SSR Node.js Server → Backend API
                          ↑
               Only runs if cache miss
```

### 3. Memory Management — Avoid Server-Side Memory Leaks
Each SSR render creates an Angular application instance. Poorly written services with global state or subscriptions that never complete will **leak memory** across requests.

```typescript
// ❌ MEMORY LEAK on server — BehaviorSubject held in singleton service
@Injectable({ providedIn: 'root' })
export class CartService {
  cart$ = new BehaviorSubject<Item[]>([]);
  // This service lives for the server process lifetime, shared across ALL users
}

// ✅ CORRECT: Scope to request with REQUEST_CONTEXT or use component-level providers
@Injectable() // No providedIn: 'root'
export class CartService {
  cart$ = new BehaviorSubject<Item[]>([]);
}
// Provided at component level so it's destroyed per-request
```

### 4. Health Checks and Graceful Shutdown
Production Express servers need health endpoints and graceful shutdown for zero-downtime deploys.

### 5. Error Handling in SSR
If Angular throws during SSR, fall back to CSR gracefully:
```typescript
commonEngine.render({ ... })
  .then(html => res.send(html))
  .catch(err => {
    console.error('SSR failed, falling back to CSR', err);
    res.sendFile(join(browserDistFolder, 'index.html')); // Send CSR shell
  });
```

---

## Common Pitfalls

| Pitfall | Problem | Fix |
|---------|---------|-----|
| Using `window`/`document` directly | Crashes Node.js server | Use `DOCUMENT` token or `afterNextRender` |
| Using `localStorage`/`sessionStorage` | Not available in Node.js | `isPlatformBrowser` guard |
| `setTimeout`/`setInterval` in services | Keeps server process hanging | Clean up in `ngOnDestroy` or avoid on server |
| Third-party libraries using browser APIs | Breaks SSR | Lazy load them inside `isPlatformBrowser` check |
| `APP_ID` collision | Multiple apps on one page share state | Set unique `APP_ID` per application |
| Absolute URLs in HTTP calls | `fetch('/api/data')` fails in Node.js (no base URL) | Always use absolute URLs in SSR or configure `BASE_URL` |
| Not using `withFetch()` | `XMLHttpRequest` not available in Node.js | Always add `withFetch()` to `provideHttpClient` |
| Route not pre-rendered causes 404 | Static host gets request for un-pre-rendered route | Configure fallback or use SSR mode |

---

## Mental Model Summary

```
                 ┌──────────┐    ┌─────────────┐    ┌──────────────┐
                 │   CSR    │    │     SSR     │    │     SSG      │
                 ├──────────┤    ├─────────────┤    ├──────────────┤
  When rendered  │ Browser  │    │   Server    │    │  Build time  │
                 │          │    │ (per req)   │    │              │
  SEO            │   Poor   │    │    Great    │    │    Great     │
  TTFB           │   Fast   │    │   Medium    │    │  Fastest     │
  Dynamic data   │   Yes    │    │     Yes     │    │  Build-time  │
  Auth/Personal  │   Yes    │    │  Possible   │    │     No       │
  Server cost    │   None   │    │    High     │    │    None      │
  Use case       │  SPAs    │    │E-commerce   │    │  Blogs/Docs  │
                 │  Admin   │    │  News sites │    │  Marketing   │
                 └──────────┘    └─────────────┘    └──────────────┘
```

The modern Angular architecture uses **all three** via `RenderMode` — static marketing pages get Prerender, dynamic product pages get Server, personalized dashboards get Client.
