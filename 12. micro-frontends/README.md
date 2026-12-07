# Micro Frontends in Angular

## Core Concept — The Problem First

Before learning the solution, understand the problem it solves.

A **monolithic frontend** is a single Angular application where every team — checkout, product catalog, user profile, recommendations — commits to the same codebase, runs the same build pipeline, and deploys together.

```
MONOLITH PROBLEM (5 teams, 1 repo):
┌─────────────────────────────────────────────────────┐
│                  mega-angular-app                   │
│                                                     │
│  Team A: Checkout  │  Team B: Catalog               │
│  Team C: Profile   │  Team D: Recommendations       │
│  Team E: Admin     │                                │
│                                                     │
│  Problems:                                          │
│  • Team A's bug blocks Team B's deploy              │
│  • 45-minute build for a 3-line change              │
│  • Team C can't upgrade Angular without all teams   │
│  • 1 failing test = nobody ships                    │
└─────────────────────────────────────────────────────┘

MICRO FRONTEND SOLUTION:
┌─────────────┐  ┌─────────────┐  ┌──────────────┐
│  checkout   │  │   catalog   │  │   profile    │
│  (Team A)   │  │  (Team B)   │  │  (Team C)    │
│  port 4201  │  │  port 4202  │  │  port 4203   │
│  deploys    │  │  deploys    │  │  deploys     │
│ independently│  │independently│  │independently │
└──────┬──────┘  └──────┬──────┘  └──────┬───────┘
       │                │                │
       └────────────────┼────────────────┘
                        │
              ┌─────────▼─────────┐
              │    shell (host)   │  port 4200
              │   - global nav    │  (Team Platform)
              │   - auth          │
              │   - routing       │
              └───────────────────┘
```

**When NOT to use Micro Frontends:**
- Team size < 8-10 frontend developers
- Single product with a coherent domain
- No independent deployment requirement
- Startup / early stage product

The overhead of MFE is real. Only adopt it when the monolith pain outweighs the MFE complexity cost.

---

## The Four Integration Approaches

### Approach 1: Build-Time Integration (Angular Libraries)

The simplest form. You publish reusable code as an npm package. Other apps install it as a dependency.

```
npm registry
     │
     │   @company/ui-components (published library)
     │
     ├── checkout-app (installs at build time)
     ├── catalog-app  (installs at build time)
     └── profile-app  (installs at build time)
```

**Create a library in an Nx/Angular workspace:**
```bash
# Nx monorepo (industry standard)
npx create-nx-workspace@latest company --preset=angular-monorepo
nx generate @nx/angular:library ui-components --publishable --importPath=@company/ui-components
nx generate @nx/angular:library shared-auth --publishable --importPath=@company/shared-auth
```

**The library structure (standalone component):**
```typescript
// libs/ui-components/src/lib/button/button.component.ts
import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'company-button',
  standalone: true,
  imports: [CommonModule],
  template: `
    <button
      [class]="'btn btn--' + variant"
      [disabled]="disabled"
      (click)="clicked.emit()">
      <ng-content />
    </button>
  `,
  styleUrls: ['./button.component.scss']
})
export class ButtonComponent {
  @Input() variant: 'primary' | 'secondary' | 'danger' = 'primary';
  @Input() disabled = false;
  @Output() clicked = new EventEmitter<void>();
}
```

**Export from library index:**
```typescript
// libs/ui-components/src/index.ts
export { ButtonComponent } from './lib/button/button.component';
export { CardComponent } from './lib/card/card.component';
export { InputComponent } from './lib/input/input.component';
```

**Consume in an app:**
```typescript
// apps/checkout/src/app/checkout.component.ts
import { ButtonComponent } from '@company/ui-components'; // ← build-time import

@Component({
  standalone: true,
  imports: [ButtonComponent],
  template: `<company-button variant="primary" (clicked)="pay()">Pay Now</company-button>`
})
export class CheckoutComponent { ... }
```

**Limitation:** If the library changes, ALL consuming apps must be rebuilt and redeployed. There is no runtime independence. This is NOT true micro-frontend architecture — it's shared code, not independent deployment.

**Use it for:** Design systems, shared utilities, common services. Not for independent feature areas.

---

### Approach 2: Angular Elements (Web Components)

Angular Elements wraps an Angular component into a **W3C Custom Element** — a self-contained HTML tag that works in any web page, any framework, or plain HTML. The Angular runtime is bundled inside the element itself.

```
Angular Component → createCustomElement() → <my-widget></my-widget>
                                              (works in React, Vue, plain HTML, anywhere)
```

**Complete Setup:**
```bash
ng new my-element-app --standalone
cd my-element-app
npm install @angular/elements
```

**The Angular component to expose:**
```typescript
// src/app/rating-widget/rating-widget.component.ts
import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';

@Component({
  selector: 'app-rating-widget',
  standalone: true,
  template: `
    <div class="rating">
      <span class="label">{{ label }}</span>
      <button *ngFor="let star of stars; let i = index"
        (click)="rate(i + 1)"
        [class.filled]="i < currentRating">★</button>
    </div>
  `
})
export class RatingWidgetComponent implements OnChanges {
  @Input() label = 'Rating';
  @Input() value = 0;                          // Accepts attribute from outside world
  @Output() ratingChange = new EventEmitter<number>(); // Dispatches CustomEvent

  stars = [1, 2, 3, 4, 5];
  currentRating = 0;

  ngOnChanges(changes: SimpleChanges) {
    if (changes['value']) {
      this.currentRating = Number(changes['value'].currentValue); // Attributes are always strings!
    }
  }

  rate(stars: number) {
    this.currentRating = stars;
    this.ratingChange.emit(stars);
  }
}
```

**Bootstrap as a Custom Element (standalone API):**
```typescript
// src/main.ts
import { createApplication } from '@angular/platform-browser';
import { createCustomElement } from '@angular/elements';
import { RatingWidgetComponent } from './app/rating-widget/rating-widget.component';

(async () => {
  const app = await createApplication({
    providers: [
      // Add your providers here (HttpClient, etc.)
    ]
  });

  const RatingElement = createCustomElement(RatingWidgetComponent, {
    injector: app.injector
  });

  customElements.define('rating-widget', RatingElement);
})();
```

**Build to a single JS file:**
```json
// angular.json - configure single bundle output
{
  "build": {
    "options": {
      "outputHashing": "none" // deterministic filename for embedding
    }
  }
}
```

```bash
ng build --output-hashing none
# Produces: main.js (self-contained, includes Angular runtime)
```

**Use in any HTML page (no Angular needed):**
```html
<!DOCTYPE html>
<html>
<body>
  <!-- Include the Angular Element bundle -->
  <script src="https://cdn.company.com/rating-widget/main.js"></script>

  <!-- Use it like a native HTML element -->
  <rating-widget label="Product Quality" value="4"></rating-widget>

  <script>
    const widget = document.querySelector('rating-widget');

    // Listen to Angular @Output() events — they become DOM CustomEvents
    widget.addEventListener('ratingChange', (event) => {
      console.log('User rated:', event.detail); // { value: 3 }
    });

    // Update Angular @Input() — set as properties, not attributes
    // (complex objects must be set as properties)
    widget.value = 3;
  </script>
</body>
</html>
```

**Critical gotcha — Zone.js:**
Angular Elements bundles Zone.js by default. If you embed multiple Angular Elements on one page, multiple Zone.js instances conflict.

```typescript
// Fix: bootstrap with Zone.js-less scheduler (Angular 18+)
import { provideExperimentalZonelessChangeDetection } from '@angular/core';

const app = await createApplication({
  providers: [provideExperimentalZonelessChangeDetection()]
});
```

**Use Angular Elements for:** Embeddable widgets (chat, ratings, search bars), migrating legacy apps by replacing pieces incrementally, publishing reusable components to non-Angular teams.

---

### Approach 3: Module Federation (Webpack 5) — The Industry Standard

Module Federation is a **Webpack 5** feature that allows a JavaScript application to dynamically load code from another independently deployed application **at runtime**. It's the most powerful and most used MFE approach.

```
Build time:    host-app (4200)     remote-app (4201)
               builds separately  builds separately
               
Runtime:       Browser requests http://localhost:4200
               → Host loads shell
               → User navigates to /catalog
               → Host fetches http://localhost:4201/remoteEntry.js
               → Shared Angular/RxJS: only ONE copy loaded
               → CatalogComponent renders inside host
```

**Key Concepts:**
- **Host** (Shell): The main app. Loads remotes dynamically.
- **Remote**: An independently deployed app that exposes modules.
- **remoteEntry.js**: A manifest file each remote exposes. The host reads this to know what's available.
- **Shared**: Libraries loaded only once, shared across host and all remotes.

#### Complete Setup with `@angular-architects/module-federation`

```bash
# Create host and remote apps
ng new shell --routing --standalone
ng new catalog --routing --standalone
ng new checkout --routing --standalone

# Add module federation to each
cd shell
ng add @angular-architects/module-federation --project shell --port 4200 --type host

cd ../catalog
ng add @angular-architects/module-federation --project catalog --port 4201 --type remote

cd ../checkout
ng add @angular-architects/module-federation --project checkout --port 4202 --type remote
```

#### Remote App Configuration (`catalog/`)

**Expose a component:**
```typescript
// catalog/src/app/products/products.component.ts
@Component({
  selector: 'app-products',
  standalone: true,
  template: `
    <h2>Product Catalog (from Remote)</h2>
    <div *ngFor="let p of products">{{ p.name }} - {{ p.price | currency }}</div>
  `
})
export class ProductsComponent {
  products = [
    { name: 'Angular Book', price: 49.99 },
    { name: 'RxJS Course', price: 29.99 },
  ];
}
```

**Webpack config for the remote:**
```javascript
// catalog/webpack.config.js
const { shareAll, withModuleFederationPlugin } = require('@angular-architects/module-federation/webpack');

module.exports = withModuleFederationPlugin({
  name: 'catalog',           // Unique name for this remote
  filename: 'remoteEntry.js', // The manifest file the host will fetch

  exposes: {
    // Key: the import path the host will use  Value: the actual file
    './ProductsComponent': './src/app/products/products.component.ts',
    './Routes': './src/app/catalog.routes.ts', // ← Expose entire route configs!
  },

  shared: {
    ...shareAll({            // Share ALL node_modules
      singleton: true,       // ← CRITICAL: only one copy of each library
      strictVersion: true,   // ← Throw if version mismatch
      requiredVersion: 'auto' // ← Read version from package.json automatically
    })
  }
});
```

**Expose routes (recommended pattern):**
```typescript
// catalog/src/app/catalog.routes.ts
import { Routes } from '@angular/router';

export const CATALOG_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./products/products.component').then(m => m.ProductsComponent)
  },
  {
    path: ':id',
    loadComponent: () =>
      import('./product-detail/product-detail.component').then(m => m.ProductDetailComponent)
  }
];
```

#### Host App Configuration (`shell/`)

**Webpack config for the host:**
```javascript
// shell/webpack.config.js
const { shareAll, withModuleFederationPlugin } = require('@angular-architects/module-federation/webpack');

module.exports = withModuleFederationPlugin({
  // No name needed for host (it doesn't expose anything)

  remotes: {
    // Key: the name used in import statements  Value: URL of the remote entry
    'catalog':  'http://localhost:4201/remoteEntry.js',
    'checkout': 'http://localhost:4202/remoteEntry.js',
  },

  shared: {
    ...shareAll({ singleton: true, strictVersion: true, requiredVersion: 'auto' })
  }
});
```

**TypeScript declaration for remote modules:**
```typescript
// shell/src/decl.d.ts
// Without this, TypeScript doesn't know about dynamically loaded modules
declare module 'catalog/Routes' {
  import { Routes } from '@angular/router';
  export const CATALOG_ROUTES: Routes;
}
declare module 'checkout/Routes' {
  import { Routes } from '@angular/router';
  export const CHECKOUT_ROUTES: Routes;
}
```

**Lazy-load remote routes in the host router (Recommended Pattern):**
```typescript
// shell/src/app/app.routes.ts
import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./home/home.component').then(m => m.HomeComponent)
  },
  {
    path: 'catalog',
    // loadChildren returns a promise of a Routes array
    loadChildren: () =>
      import('catalog/Routes')       // ← fetches remoteEntry.js first
        .then(m => m.CATALOG_ROUTES) // ← then resolves the routes
  },
  {
    path: 'checkout',
    loadChildren: () =>
      import('checkout/Routes').then(m => m.CHECKOUT_ROUTES)
  }
];
```

**Result:** When a user navigates to `/catalog`, Angular's router fetches `remoteEntry.js` from `localhost:4201`, loads the component, and renders it — all at runtime. The catalog team deployed independently 3 hours ago. The shell doesn't know or care.

#### Dynamic Remote URLs (Production Pattern)

Hard-coding `localhost:4201` in webpack.config is only for development. In production, remote URLs come from a config service.

```typescript
// shell/src/app/mfe-loader.ts
import { loadRemoteModule } from '@angular-architects/module-federation';

// In production, this config comes from an API or environment variable
const REMOTE_MANIFEST = {
  catalog:  { remoteEntry: 'https://catalog.company.com/remoteEntry.js' },
  checkout: { remoteEntry: 'https://checkout.company.com/remoteEntry.js' },
};

export function loadCatalogRoutes() {
  return loadRemoteModule({
    type: 'manifest',
    remoteName: 'catalog',
    exposedModule: './Routes'
  }).then(m => m.CATALOG_ROUTES);
}
```

```typescript
// shell/src/main.ts — load manifest before app starts
import { setRemoteDefinitions } from '@angular-architects/module-federation';

fetch('/assets/mfe-manifest.json')        // ← load from server at runtime
  .then(res => res.json())
  .then(manifest => setRemoteDefinitions(manifest)) // ← register remotes
  .then(() => import('./bootstrap'))      // ← then bootstrap Angular
  .catch(err => console.error('MFE manifest load failed', err));
```

```json
// shell/src/assets/mfe-manifest.json (can be updated without rebuild)
{
  "catalog":  "https://catalog.company.com/remoteEntry.js",
  "checkout": "https://checkout.company.com/remoteEntry.js"
}
```

**This is the production pattern** — the manifest JSON can be swapped without redeploying the shell.

---

### Approach 4: Iframes

Each MFE runs in a fully isolated `<iframe>`.

```html
<iframe src="https://catalog.company.com" title="Product Catalog"></iframe>
```

**Pros:** Complete isolation, zero shared dependency issues, can embed any technology.
**Cons:** Terrible UX (scrolling, sizing), no shared auth cookies by default (cross-origin), routing is broken, accessibility nightmares, SEO impact.

**Verdict:** Avoid. Only use for embedding completely foreign third-party content (payment iframes, legacy apps you can't touch).

---

## Communication Between Micro Frontends

MFEs are independent — they should NOT import each other's code directly. Communication must be decoupled.

### Pattern 1: Custom DOM Events (Simplest, Recommended for loose coupling)

```typescript
// catalog MFE — dispatches event when product selected
@Component({ ... })
export class ProductCardComponent {
  @Input() product!: Product;

  selectProduct() {
    // Dispatch on window — crosses MFE boundaries
    window.dispatchEvent(new CustomEvent('mfe:product-selected', {
      bubbles: true,
      detail: { productId: this.product.id, productName: this.product.name }
    }));
  }
}
```

```typescript
// cart MFE — listens for product selections from any source
@Component({ ... })
export class CartComponent implements OnInit, OnDestroy {
  private handler = (e: Event) => this.addToCart((e as CustomEvent).detail);

  ngOnInit() {
    window.addEventListener('mfe:product-selected', this.handler);
  }

  ngOnDestroy() {
    window.removeEventListener('mfe:product-selected', this.handler); // ← CRITICAL: clean up
  }

  addToCart(detail: { productId: string; productName: string }) {
    console.log('Adding to cart:', detail);
  }
}
```

**Convention:** Prefix all MFE events with `mfe:` to avoid collisions with browser events.

### Pattern 2: Shared State via Module Federation (Tightly coupled but powerful)

When both host and remote share the same Angular singleton (via `singleton: true`), a shared service can be the communication bridge.

```typescript
// shared-lib/src/lib/app-state.service.ts
@Injectable({ providedIn: 'root' })  // Singleton — same instance across MFEs when shared correctly
export class AppStateService {
  private cartCount = signal(0);
  private authUser = signal<User | null>(null);

  readonly cartCount$ = this.cartCount.asReadonly();
  readonly authUser$ = this.authUser.asReadonly();

  setUser(user: User | null) { this.authUser.set(user); }
  incrementCart() { this.cartCount.update(n => n + 1); }
}
```

**This only works if:**
1. The service is in a **shared library** exposed by Module Federation
2. Both host and remote declare this library as `singleton: true` in their webpack configs
3. The same Angular instance is shared (same `@angular/core` singleton)

### Pattern 3: Browser Storage + BroadcastChannel (Cross-origin)

For MFEs on different domains (true polyrepo):
```typescript
// Auth token stored in sessionStorage after login
sessionStorage.setItem('auth_token', token);

// BroadcastChannel works across tabs/windows on same origin
const channel = new BroadcastChannel('mfe-events');
channel.postMessage({ type: 'USER_LOGGED_OUT' });

// Other MFEs listen
channel.onmessage = (event) => {
  if (event.data.type === 'USER_LOGGED_OUT') {
    this.clearUserState();
  }
};
```

---

## Authentication in Micro Frontends

Auth is a cross-cutting concern. The golden rule: **the shell owns authentication**.

```
User → Shell (http://localhost:4200)
           │
           ├─── Auth Guard (checks token)
           │      └── If not logged in → redirect to /login
           │
           ├─── Route: /catalog → Lazy load catalog remote
           │                           │
           │           catalog remote ─┘ has NO auth logic
           │           it TRUSTS the shell already verified auth
           │
           └─── GlobalHeaderComponent shows username
                    (reads from shared AppStateService or localStorage)
```

```typescript
// shell/src/app/auth/auth.service.ts
@Injectable({ providedIn: 'root' })
export class AuthService {
  private token = signal<string | null>(null);

  login(credentials: Credentials): Observable<void> {
    return this.http.post<{ token: string }>('/api/auth/login', credentials).pipe(
      tap(response => {
        this.token.set(response.token);
        localStorage.setItem('jwt', response.token); // ← shared across MFEs on same origin
      }),
      map(() => void 0)
    );
  }

  getToken(): string | null {
    return this.token() ?? localStorage.getItem('jwt');
  }
}
```

```typescript
// Each remote MFE reads the token from localStorage for API calls
// shell/src/app/interceptors/auth.interceptor.ts (exposed via Module Federation)
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = localStorage.getItem('jwt');
  if (token) {
    req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  }
  return next(req);
};
```

---

## Shared Dependencies — Deep Dive (The Most Important Config)

This is where MFE projects succeed or fail. Misconfigured sharing = duplicate Angular instances = broken apps.

```javascript
// The three critical flags:
shared: {
  '@angular/core': {
    singleton: true,      // Only ONE instance of Angular loaded, period.
    strictVersion: true,  // Version 17.3 ≠ version 17.2. Throw an error.
    requiredVersion: 'auto' // Read from package.json: "^17.3.0"
  }
}
```

**What happens without `singleton: true`:**
```
Host loads Angular 17.3.0       (first instance: 200KB)
Catalog remote loads Angular 17.3.0 (second instance: 200KB)
Checkout remote loads Angular 17.3.0 (third instance: 200KB)

Total wasted: 400KB + two broken DI contexts + two Zone.js instances = 💥
```

**What happens WITH `singleton: true`:**
```
Host loads Angular 17.3.0       (first instance: 200KB, shared)
Catalog remote: Angular already loaded, reuse ✓
Checkout remote: Angular already loaded, reuse ✓

Total Angular cost: 200KB (saved 400KB) + one DI context ✓
```

**`strictVersion: false` (relaxed sharing):**
Use when a remote has a slightly different minor version. Module Federation will use the higher version and warn in the console. Risky but sometimes necessary during migrations.

```javascript
// During migration: one team is on Angular 17.2, another on 17.3
'@angular/core': {
  singleton: true,
  strictVersion: false,  // Allow version mismatch
  requiredVersion: '^17.0.0' // Accept any 17.x
}
```

---

## Routing Strategies

### Strategy 1: Host-Controlled (Simple, Recommended for most teams)
The shell defines all top-level routes. Each remote exposes a `Routes` array the shell loads lazily.

```typescript
// shell: /catalog → loads catalog MFE routes
// shell: /checkout → loads checkout MFE routes
// Shell controls what URL maps to what remote
```

### Strategy 2: Remote-Controlled (Advanced)
Each remote registers its own routes with the shell at runtime via a manifest.

```typescript
// Remote announces: "I own routes: /catalog, /catalog/:id, /catalog/search"
// Shell reads manifests from all remotes and builds its router dynamically
```

### Strategy 3: Single-SPA (Framework-agnostic orchestrator)
A separate library (`single-spa`) manages routing across MFEs that may be Angular, React, and Vue simultaneously.

```typescript
import { registerApplication, start } from 'single-spa';

registerApplication({
  name: 'catalog',
  app: () => import('catalog/main'),
  activeWhen: ['/catalog'] // single-spa activates this MFE for /catalog routes
});

registerApplication({
  name: 'checkout',
  app: () => import('checkout/main'),
  activeWhen: ['/checkout']
});

start(); // Start the single-spa router
```

---

## The Industry Way — Enterprise Nx Monorepo + Module Federation

The most common enterprise setup:

```
company-workspace/  (Nx monorepo)
├── apps/
│   ├── shell/          (host, port 4200)
│   ├── catalog/        (remote, port 4201)
│   ├── checkout/       (remote, port 4202)
│   └── profile/        (remote, port 4203)
├── libs/
│   ├── ui-components/  (Angular library — design system)
│   ├── shared-auth/    (auth service, interceptors)
│   ├── shared-models/  (TypeScript interfaces shared by all)
│   └── shared-utils/   (pipes, validators, etc.)
└── nx.json
```

**Why Nx?**
- `nx affected` — only rebuild/test apps affected by a change
- Enforced dependency rules (`@nx/enforce-module-boundaries`)
- Code generation for libraries, MFEs
- Shared TypeScript configs, ESLint, Jest configs

**CI/CD in this setup:**
```yaml
# On PR: only test/build affected apps
nx affected --target=test
nx affected --target=build

# Deploy only changed remotes
# Shell only redeploys if shell/* changed
# catalog redeploys if catalog/* or libs/ui-components/* changed
```

---

## Error Handling — MFE Resilience

A remote being down must not crash the shell.

```typescript
// shell/src/app/app.routes.ts
{
  path: 'catalog',
  loadChildren: () =>
    import('catalog/Routes')
      .then(m => m.CATALOG_ROUTES)
      .catch(() => {
        // Remote is down — load a fallback component instead
        return import('./fallback/mfe-error.component')
          .then(m => [{ path: '**', component: m.MfeErrorComponent }]);
      })
}
```

```typescript
// shell/src/app/fallback/mfe-error.component.ts
@Component({
  standalone: true,
  template: `
    <div class="mfe-error">
      <h2>This section is temporarily unavailable.</h2>
      <p>Our team has been notified. Please try again later.</p>
    </div>
  `
})
export class MfeErrorComponent {}
```

---

## Common Pitfalls

| Pitfall | Problem | Fix |
|---------|---------|-----|
| `singleton: false` for Angular | Two Angular instances = broken DI, broken change detection | Always `singleton: true` for Angular, RxJS, Zone.js |
| Hard-coded remote URLs | Can't change remote URL without rebuilding shell | Use `mfe-manifest.json` loaded at runtime |
| Remote importing from host | Creates circular dependency, breaks independence | Communication via events or shared library only |
| Shared state in `providedIn: 'root'` without singleton sharing | Multiple service instances = stale/conflicting state | Share the service's library via Module Federation |
| Not exposing Routes (exposing components instead) | Shell can't lazy-load sub-routes of remote | Expose a `Routes` array from each remote |
| `strictVersion: true` during migration | Throws when one team is 1 patch version behind | Use `strictVersion: false` temporarily during migration |
| Zone.js loaded multiple times | Two Zone.js = double change detection cycles | Use `singleton: true` for `zone.js` in shared config |
| No fallback when remote is down | Shell crashes if catalog.company.com is unreachable | Catch errors in `loadChildren` and render fallback component |
| MFE for a 3-developer team | Massive overhead with no benefit | Don't use MFE below ~8-10 frontend devs |

---

## Mental Model Summary

```
               Build-Time          Angular Elements      Module Federation
               (Libraries)         (Web Components)      (Webpack 5)
               ─────────────────   ─────────────────     ──────────────────
Integration    At npm install       At page load          At runtime (fetch)
Independence   No (build couples)  Yes                   Yes
Framework      Angular only        Any                   Any (Angular+React+Vue)
Shared deps    npm dedup           Bundled separately    Shared singleton
Communication  Direct import       DOM events            Events / shared service
Best for       Design systems      Widgets in other apps Enterprise portals
               Shared utilities    Legacy migration       Large team products
Team size      Any                 Any                   8+ devs, 3+ teams
Complexity     Low                 Medium                High
```

The real-world answer for large companies: **Nx monorepo + Module Federation for app composition + Angular Libraries for the design system**. That combination gives you independent deployability for features while sharing the design system efficiently.
