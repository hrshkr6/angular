# Micro Frontends — Machine Coding Challenges

---

## Level 1 — Junior: Angular Element Rating Widget

### Scenario
Your company's marketing team embeds third-party product review widgets on various pages — some built in React, some in plain HTML, one legacy JSP page. They want your Angular team to build a reusable "star rating" widget that can drop into any of these pages without caring what framework the host page uses.

### Requirements
1. Create a standalone Angular project (`ng new rating-element --standalone`)
2. Build a `RatingWidgetComponent` with:
   - `@Input() label: string` — label displayed next to the stars
   - `@Input() max: number` — total number of stars (default: 5)
   - `@Input() value: number` — currently selected rating (default: 0)
   - `@Output() ratingChange: EventEmitter<number>` — emits when user clicks a star
3. Convert it to a Custom Element using `createCustomElement` and `customElements.define('rating-widget', ...)`
4. Build with `outputHashing: none` so the output filename is predictable (`main.js`)
5. Create a plain `test.html` file (outside the Angular project) that:
   - Loads `main.js` via a `<script>` tag
   - Uses `<rating-widget label="Quality" value="3">` as an HTML tag
   - Listens for the `ratingChange` event and logs the new value to the console
   - Programmatically sets `element.value = 5` on button click to test two-way binding

### Acceptance Criteria
- [ ] `ng build` produces a `main.js` with no hash in the filename
- [ ] Opening `test.html` in a browser shows 3 filled stars with label "Quality"
- [ ] Clicking a star fires the `ratingChange` event with the correct value (check DevTools console)
- [ ] Clicking the "Set to 5" button fills all 5 stars
- [ ] `<rating-widget>` works with no Angular knowledge in the consuming HTML page

### Key Concepts Practiced
- `createCustomElement()` and `customElements.define()`
- `@Input()` as HTML attributes (note: attributes are always strings — you must cast with `Number()`)
- `@Output()` as DOM CustomEvents
- `ngOnChanges` for reacting to attribute changes
- Building Angular as a distributable web standard

---

## Level 2 — Mid: Module Federation — Shell + Catalog + Cart Remotes

### Scenario
Your e-commerce company is splitting its monolith into micro frontends. You are responsible for setting up the foundational architecture: a shell application and two remotes (catalog and cart) that each own their own routes and deploy independently.

### Requirements

#### Setup
```bash
ng new shell --routing --standalone --style=scss
ng new catalog --routing --standalone --style=scss
ng new cart --routing --standalone --style=scss

cd shell && ng add @angular-architects/module-federation --port 4200 --type host
cd ../catalog && ng add @angular-architects/module-federation --port 4201 --type remote
cd ../cart && ng add @angular-architects/module-federation --port 4202 --type remote
```

#### Catalog Remote (`catalog/`, port 4201)
1. Create `ProductListComponent` that displays a hardcoded array of 5 products (id, name, price)
2. Create `ProductDetailComponent` that reads `:id` from the route and shows product details
3. Create `catalog.routes.ts` that exports `CATALOG_ROUTES: Routes` with paths `''` and `':id'`
4. Expose `'./Routes': './src/app/catalog.routes.ts'` in `webpack.config.js`
5. When a product is clicked in `ProductListComponent`, dispatch a DOM `CustomEvent` on `window`:
   ```typescript
   window.dispatchEvent(new CustomEvent('mfe:add-to-cart', {
     detail: { id: product.id, name: product.name, price: product.price }
   }));
   ```

#### Cart Remote (`cart/`, port 4202)
1. Create `CartComponent` that:
   - Listens for `'mfe:add-to-cart'` events on `window` in `ngOnInit`
   - Removes the listener in `ngOnDestroy`
   - Displays a list of added items and a running total
2. Create `cart.routes.ts` that exports `CART_ROUTES: Routes`
3. Expose `'./Routes': './src/app/cart.routes.ts'` in `webpack.config.js`

#### Shell Host (`shell/`, port 4200)
1. Configure `webpack.config.js` with both remotes pointing to `localhost:4201` and `localhost:4202`
2. Create `decl.d.ts` with TypeScript declarations for `'catalog/Routes'` and `'cart/Routes'`
3. Configure `app.routes.ts` to lazy-load remote routes:
   ```typescript
   { path: 'catalog', loadChildren: () => import('catalog/Routes').then(m => m.CATALOG_ROUTES) }
   { path: 'cart',    loadChildren: () => import('cart/Routes').then(m => m.CART_ROUTES) }
   ```
4. Add a `HeaderComponent` in the shell with navigation links: Home | Catalog | Cart

### Acceptance Criteria
- [ ] Running all three apps simultaneously (`ng serve` in each), navigate to `http://localhost:4200/catalog` — products list renders (from the catalog remote)
- [ ] Click a product — navigates to `http://localhost:4200/catalog/1`
- [ ] "Add to Cart" fires the `mfe:add-to-cart` event
- [ ] Navigate to `http://localhost:4200/cart` — cart remote loads and shows items added from catalog
- [ ] DevTools Network tab: `remoteEntry.js` from port 4201/4202 is fetched when navigating to those routes
- [ ] Only ONE `main.js` for Angular core is loaded (check Network tab — no duplicate Angular bundles)
- [ ] Stopping the catalog server (`Ctrl+C`) and navigating to `/catalog` logs an error but does NOT crash the shell

### Key Concepts Practiced
- Module Federation webpack configuration (host vs remote)
- `exposes` and `remotes` configuration
- TypeScript declarations for remote modules
- `loadChildren` with remote route config
- Singleton shared dependencies
- Cross-MFE communication via DOM events
- Basic resilience (what happens when a remote is unreachable)

---

## Level 3 — Senior/Architect: Production-Grade MFE with Dynamic Manifest, Shared Auth, and Fallback Strategy

### Scenario
You are the platform lead for a large SaaS product. Three feature teams (Catalog, Checkout, Analytics) each own their micro frontend. You must design and implement the shell infrastructure that:
1. Loads remote URLs dynamically from a manifest (so remotes can be redeployed to new URLs without rebuilding the shell)
2. Provides centralized authentication that all remotes consume
3. Exposes a shared event bus service via Module Federation
4. Degrades gracefully when a remote fails to load
5. Tracks which MFE is active for analytics

### Requirements

#### Part A — Dynamic Manifest Loading
1. Create `shell/src/assets/mfe-manifest.json`:
   ```json
   {
     "catalog":   "http://localhost:4201/remoteEntry.js",
     "checkout":  "http://localhost:4202/remoteEntry.js",
     "analytics": "http://localhost:4203/remoteEntry.js"
   }
   ```
2. In `shell/src/main.ts`, fetch this manifest before bootstrapping Angular, and call `setRemoteDefinitions(manifest)` from `@angular-architects/module-federation`
3. In `app.routes.ts`, use `loadRemoteModule({ type: 'manifest', remoteName: 'catalog', exposedModule: './Routes' })` instead of a direct import
4. Prove that changing a URL in `mfe-manifest.json` redirects all traffic without rebuilding the shell

#### Part B — Shared Authentication Service
1. Create a `SharedAuthService` in a `shared-lib` library (simulate with a folder `shell/src/shared/auth/`):
   ```typescript
   @Injectable({ providedIn: 'root' })
   export class SharedAuthService {
     private user = signal<{ name: string; role: string } | null>(null);
     readonly currentUser = this.user.asReadonly();

     login(name: string, role: string) { this.user.set({ name, role }); }
     logout() { this.user.set(null); }
     isLoggedIn(): boolean { return this.user() !== null; }
   }
   ```
2. Expose this service from the shell via `exposes`: `'./AuthService': './src/shared/auth/shared-auth.service.ts'`
3. In the catalog remote, dynamically import and inject this service using `loadRemoteModule`:
   ```typescript
   // catalog reads auth state from shell — NOT its own copy
   const { SharedAuthService } = await loadRemoteModule({
     type: 'manifest',
     remoteName: 'shell',
     exposedModule: './AuthService'
   });
   ```
4. The catalog `ProductListComponent` must show "Login to add items" if `!isLoggedIn()`, using the shell's auth state

#### Part C — Graceful Degradation
1. Wrap ALL `loadChildren` route definitions in the shell with `.catch()` that returns a fallback route:
   ```typescript
   .catch(() => [{ path: '**', component: MfeUnavailableComponent }])
   ```
2. `MfeUnavailableComponent` must display: the name of the failed MFE (pass via route `data`), a "Retry" button that attempts `location.reload()`, and a support link
3. Add a global `ErrorHandler` in the shell that catches MFE load errors and logs them (simulate with `console.error` with a structured log: `{ timestamp, mfeName, url, errorMessage }`)
4. Write a `canActivate` guard that blocks `/analytics` for users without `role === 'admin'`, redirecting to `/` with a query param `?error=unauthorized`

#### Part D — MFE Activity Tracking
1. Every time an MFE route loads, fire a `mfe:navigation` CustomEvent on `window`:
   ```typescript
   { detail: { mfeName: 'catalog', path: '/catalog/123', timestamp: Date.now() } }
   ```
2. Do this in a `RouteEventService` (in the shell) that subscribes to `Router.events`, filters for `NavigationEnd`, determines which MFE is active from the URL, and dispatches the event
3. The analytics remote listens for `mfe:navigation` events and displays a live navigation log in its UI

### Acceptance Criteria
- [ ] Changing `mfe-manifest.json` URL and refreshing (no rebuild) routes traffic to the new remote
- [ ] Catalog shows "Login to add items" when no user is logged in; shows "Add to Cart" when logged in via shell login form
- [ ] Navigating to `/checkout` while checkout remote is stopped shows `MfeUnavailableComponent` — shell does not crash
- [ ] A non-admin user navigating to `/analytics` is redirected to `/?error=unauthorized`
- [ ] Analytics remote displays a live feed of navigation events: `"2026-05-09 10:23:01 → catalog /catalog/1"`
- [ ] DevTools console shows structured error logs when any remote fails
- [ ] Zero duplicate Angular/RxJS bundles in Network tab (verify via Webpack Bundle Analyzer)

### Key Concepts Practiced
- `setRemoteDefinitions` and manifest-driven MFE loading
- Shell-to-remote service sharing (reverse direction from the usual)
- Signal-based shared state across MFE boundary
- Production error boundaries and fallback components
- Custom `ErrorHandler` for centralized MFE error reporting
- Route guards in a multi-MFE context
- Cross-MFE analytics via DOM event bus
- Webpack Bundle Analyzer to verify no duplicate dependencies
