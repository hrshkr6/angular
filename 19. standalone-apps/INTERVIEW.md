# Standalone Angular Apps — Interview Questions

---

## The Basics

### Q1: What is a standalone component and what fundamental problem does it solve over NgModules?

**Answer (STAR):**

**Situation:** In NgModule-based Angular, a component had no way to declare its own dependencies. It relied entirely on the module it was declared in to import whatever was needed. This meant you had to open 3 files to understand one component: the component itself, its module, and any parent modules that module imported.

**Task:** Make the component self-describing — its template dependencies visible right in its own file.

**Action:** Adding `standalone: true` to a component's `@Component()` decorator makes it its own compilation unit. It no longer needs to be `declared` in any `NgModule`. Instead, it has its own `imports: []` array where it lists exactly which components, directives, pipes, and modules its template uses.

```typescript
@Component({
  selector: 'app-product-card',
  standalone: true,
  imports: [CurrencyPipe, RouterLink, NgIf], // ← self-contained, visible at a glance
  template: `...`
})
export class ProductCardComponent {}
```

**Result:** Three concrete improvements:
1. **Locality** — all of a component's dependencies are visible in one file
2. **Tree-shaking** — only used imports are included in the bundle (no bloated modules pulling in unused code)
3. **Simpler mental model** — no more "which module declared this? which module exports that?" archaeology

The key shift: the **component** became the primary compilation and deployment unit in Angular, not the module.

---

### Q2: What is `bootstrapApplication()` and how does `app.config.ts` differ from the old `AppModule`?

**Answer:**

`bootstrapApplication()` is the standalone alternative to `platformBrowserDynamic().bootstrapModule(AppModule)`. It takes two arguments: the root component and an `ApplicationConfig` object.

```typescript
// main.ts
bootstrapApplication(AppComponent, appConfig);
```

The `ApplicationConfig` in `app.config.ts` is the new home for everything that was in `AppModule`'s `imports` and `providers` arrays:

```typescript
export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideHttpClient(withFetch(), withInterceptors([authInterceptor])),
    provideAnimations(),
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
  ]
};
```

**Key differences from `AppModule`:**

1. **`provide*()` functions replace `Module.forRoot()`**: `provideRouter()` replaces `RouterModule.forRoot()`, `provideHttpClient()` replaces `HttpClientModule`. Each is tree-shakeable — if you don't call `provideRouter()`, the entire router is excluded from the bundle.

2. **Separation of concerns**: `app.config.ts` can be imported in both `main.ts` (browser bootstrap) and `app.config.server.ts` (SSR server bootstrap) via `mergeApplicationConfig()`. The `AppModule` pattern couldn't do this cleanly.

3. **Testability**: `appConfig.providers` can be spread directly into `TestBed.configureTestingModule({ providers: [...appConfig.providers] })`, so tests can use the real application configuration.

---

### Q3: What is the difference between `inject()` and constructor injection? When would you choose each?

**Answer:**

Both are valid Angular DI mechanisms and Angular will continue to support constructor injection indefinitely. The choice is a matter of style and capability.

**Constructor injection:**
```typescript
constructor(private productService: ProductService, private router: Router) {}
```

**`inject()` function:**
```typescript
private productService = inject(ProductService);
private router = inject(Router);
```

**Functional difference — `inject()` works where constructors don't exist:**

Constructor injection is only possible in classes. But modern Angular has many injection points that are plain functions: functional guards (`CanActivateFn`), functional interceptors (`HttpInterceptorFn`), resolvers (`ResolveFn`), and composition functions. All of these require `inject()`:

```typescript
// This function has no class, no constructor — inject() is the only option
export const authGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService); // ← only way here
  return auth.isLoggedIn();
};
```

**`inject()` constraint:** It must be called in an **injection context** — during class field initialization, inside a constructor, or inside `runInInjectionContext()`. Calling it in a click handler throws `NG0203`.

**My preference:** Use `inject()` for class fields (cleaner, no constructor parameter list to maintain). Use constructor injection in older codebases being migrated incrementally, or when you need injection with `@Optional()`, `@Self()`, or `@Host()` decorators (which `inject()` also supports via options: `inject(Service, { optional: true, self: true })`).

---

## The Scenario

### Q4: A developer complains that after converting a component to standalone and adding `standalone: true`, the `*ngIf` directive in its template stopped working. What's the cause and how do you fix it?

**Answer (STAR):**

**Situation:** `*ngIf` worked before because `CommonModule` was imported by the component's parent `NgModule`, and all declarations in that module inherited the module's imports.

**Task:** In standalone mode, the component is its own compilation unit — it doesn't inherit anything from any module.

**Action:**

**Option 1 — Import `CommonModule` (quickest):**
```typescript
@Component({
  standalone: true,
  imports: [CommonModule], // ← imports NgIf, NgFor, AsyncPipe, etc. all at once
  template: `<div *ngIf="show">Hello</div>`
})
```

**Option 2 — Import individual directive (preferred, more tree-shakeable):**
```typescript
import { NgIf } from '@angular/common';

@Component({
  standalone: true,
  imports: [NgIf], // ← only NgIf, not the entire CommonModule
  template: `<div *ngIf="show">Hello</div>`
})
```

**Option 3 — Use the modern control flow syntax (Angular 17+, no import needed):**
```typescript
@Component({
  standalone: true,
  imports: [], // ← @if needs no import
  template: `@if (show) { <div>Hello</div> }`
})
```

**Result:** The new Angular 17+ `@if`, `@for`, `@switch` block syntax is built into the template engine and requires zero imports — the cleanest long-term solution for standalone components.

**The root cause to remember:** In standalone, `imports: []` is not optional — it's mandatory for anything your template uses. Nothing is inherited.

---

### Q5: Your team is adding feature-level state management. The `AdminDataService` holds sensitive admin state. How do you prevent it from being accidentally injected in non-admin components using standalone/route-level providers?

**Answer (STAR):**

**Situation:** `providedIn: 'root'` makes a service available everywhere — including components that shouldn't have access. In a multi-team codebase, a developer might accidentally inject an admin service into a public-facing component.

**Task:** Scope `AdminDataService` to the admin route subtree only.

**Action — Route-level providers:**

Instead of `@Injectable({ providedIn: 'root' })`, remove `providedIn` entirely and provide the service in the route definition:

```typescript
// admin/admin.routes.ts
export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    component: AdminLayoutComponent,
    providers: [
      AdminDataService,      // ← only available in this route subtree
      AdminPermissionService,
    ],
    children: [
      { path: 'dashboard', component: AdminDashboardComponent },
      { path: 'users', component: UserManagementComponent },
    ]
  }
];

// app.routes.ts
{
  path: 'admin',
  canActivate: [authGuard, roleGuard('admin')],
  loadChildren: () => import('./admin/admin.routes').then(m => m.ADMIN_ROUTES)
}
```

```typescript
// admin-data.service.ts — NO providedIn
@Injectable() // ← no providedIn: 'root'
export class AdminDataService {
  constructor() { console.log('AdminDataService created'); }
  ngOnDestroy() { console.log('AdminDataService destroyed'); }
}
```

**What this achieves:**
- `AdminDataService` is created when the admin route is entered
- It's destroyed when the user navigates away from admin
- Any component OUTSIDE the admin route subtree that tries to inject `AdminDataService` gets `null` (with `@Optional()`) or a DI error — caught at development time, not production

```typescript
// In a public component — correctly fails to inject
constructor(@Optional() private adminSvc: AdminDataService | null) {
  console.log(adminSvc); // null — scoped correctly
}
```

**Result:** Accidental admin service injection is a compile-time / runtime error, not a silent security hole. Service lifecycle is also correctly tied to the route — no lingering admin state after logout.

---

## The Comparison

### Q6: Compare functional interceptors to class-based interceptors. What are the practical advantages and are there any cases where class-based is still better?

**Answer:**

**Class-based interceptor (legacy):**
```typescript
@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  constructor(private authService: AuthService) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const token = this.authService.getToken();
    return next.handle(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
  }
}

// Registration — easy to make mistakes
{ provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true }
// Forgot multi: true? Silently replaces all interceptors
// Order unclear — depends on provider declaration order across modules
```

**Functional interceptor (modern):**
```typescript
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthService).getToken();
  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};

// Registration — explicit, ordered, no multi: true
provideHttpClient(withInterceptors([authInterceptor, loggingInterceptor, retryInterceptor]))
```

**Functional wins:**
1. **Explicit order** — the array IS the execution order, visible at a glance
2. **No `multi: true` footgun** — omitting `multi: true` with class interceptors silently replaces all others
3. **Tree-shakeable** — unused interceptor functions are excluded from the bundle
4. **Easier to test** — just call the function with mocks; no TestBed needed for simple cases
5. **No class overhead** — leaner, no `@Injectable()`, no constructor

**When class-based is still useful:**
1. **Migrating legacy code** — use `withInterceptorsFromDi()` to keep existing class interceptors working during migration without rewriting everything at once
2. **Complex stateful interceptors** — if an interceptor needs to maintain state across requests (e.g., a token refresh queue with a `BehaviorSubject` managing concurrent refresh), a class with proper lifecycle management may be cleaner than a closure

But for new code: always functional.

---

### Q7: What is the difference between `loadComponent` and `loadChildren` in Angular routing, and when do you use each?

**Answer:**

Both are lazy-loading mechanisms but they serve different purposes.

**`loadComponent`** — lazily loads a **single** standalone component:
```typescript
{
  path: 'about',
  loadComponent: () => import('./about/about.component').then(m => m.AboutComponent)
}
```
Use when: the route maps to exactly one component with no child routes. Simple pages, modals loaded as routes, detail pages with no sub-navigation.

**`loadChildren`** — lazily loads an entire **subtree of routes** (a `Routes` array):
```typescript
{
  path: 'products',
  loadChildren: () => import('./products/products.routes').then(m => m.PRODUCT_ROUTES)
}

// products.routes.ts
export const PRODUCT_ROUTES: Routes = [
  { path: '', loadComponent: () => import('./list/product-list.component')... },
  { path: ':id', loadComponent: () => import('./detail/product-detail.component')... },
  { path: ':id/edit', loadComponent: () => import('./edit/product-edit.component')... },
];
```
Use when: a feature area has multiple sub-routes, needs route-level providers scoped to the whole feature, or represents a distinct micro-domain owned by a team.

**The key practical difference:**

`loadChildren` creates a new lazy chunk boundary and supports **route-level providers** (environment injector). All providers in the `providers: []` of a `loadChildren` route are scoped to that subtree.

`loadComponent` alone does NOT create an environment injector — providers on a `loadComponent` route are available only to that specific component. If you need feature-scoped providers for multiple routes, use `loadChildren`.

**Combined pattern (most common in production):**
```typescript
// loadChildren for the feature boundary + route-level providers
// loadComponent inside for each individual view
{
  path: 'admin',
  loadChildren: () => import('./admin/admin.routes').then(m => m.ADMIN_ROUTES),
  providers: [AdminService] // scoped to all admin routes
}

// Inside admin.routes.ts, each page uses loadComponent
{ path: 'users', loadComponent: () => import('./users/users.component')... }
```

---

## The Senior / Architect

### Q8: What is an "injection context" in Angular and why does understanding it matter when building composition functions with `inject()`?

**Answer (STAR):**

**Situation:** A developer writes a composition function using `inject()` and gets `NG0203: inject() must be called from an injection context`. The function looks correct but the error is cryptic.

**Task:** Understand what Angular means by "injection context" and how to write `inject()`-based code that always works.

**An injection context** is any execution environment where Angular's DI system is active and knows which injector to use. Angular creates these contexts in specific, well-defined places:

**Valid injection contexts:**
1. **Class field initialization** — `private svc = inject(MyService)` (runs during class instantiation, DI is active)
2. **Constructor body** — `constructor() { const svc = inject(MyService); }`
3. **Factory functions** — `{ provide: TOKEN, useFactory: () => inject(SomeService) }`
4. **`APP_INITIALIZER` factory** — `useFactory: () => { const cfg = inject(ConfigService); return () => cfg.load(); }`
5. **Functional guards/interceptors/resolvers** — Angular invokes these inside an injection context
6. **`runInInjectionContext(injector, fn)`** — manually create a context

**Invalid injection contexts (common mistakes):**
```typescript
@Component({ ... })
export class MyComponent {
  private svc = inject(MyService); // ✓ valid — field init

  handleClick() {
    const svc = inject(MyService); // ✗ NG0203 — click handler is NOT an injection context
  }

  ngOnInit() {
    setTimeout(() => {
      const svc = inject(MyService); // ✗ NG0203 — async callback, context is gone
    }, 0);
  }
}
```

**For composition functions — the rule:**
A composition function that calls `inject()` MUST be called from within an injection context (i.e., during component construction):

```typescript
// ✓ Valid — called during field initialization (injection context)
@Component({ ... })
export class ProductListComponent {
  private { search, page } = useQueryParams(); // useQueryParams() calls inject() internally
}

// ✗ Invalid — called after construction
ngOnInit() {
  const { search } = useQueryParams(); // NG0203
}
```

**Why this matters architecturally:** It means composition functions are "constructor-phase only" — they declare reactive state, not execute side effects. This is actually a feature: it enforces that your composition functions declare reactive relationships (signals, observables) up front, keeping them synchronous and predictable.

**`runInInjectionContext` escape hatch:**
```typescript
// When you genuinely need inject() outside the constructor (dynamic component loading)
const ref = viewContainerRef.createComponent(MyComponent, {
  environmentInjector: this.envInjector // ← provides the context
});
```

---

### Q9: How has the standalone architecture changed Angular's approach to tree-shaking, and what specific patterns make a standalone app more bundle-efficient than an NgModule app?

**Answer:**

Tree-shaking is the compiler's ability to exclude unused code from the final bundle. NgModules actively fought against good tree-shaking in several ways; standalone architecture was designed to enable it.

**Problem 1 — `BrowserModule` and `CommonModule` imported entire feature sets**

```typescript
// NgModule — importing CommonModule gives you everything:
// NgIf, NgFor, NgSwitch, NgClass, NgStyle, NgTemplateOutlet, AsyncPipe, DatePipe,
// CurrencyPipe, DecimalPipe, PercentPipe, JsonPipe, SlicePipe, KeyValuePipe, TitleCasePipe...
// Even if your template uses zero of these
imports: [CommonModule] // 45KB+ pulled in regardless
```

```typescript
// Standalone — import ONLY what you use
imports: [NgIf, CurrencyPipe] // only 2 items, ~2KB
```

**Problem 2 — `RouterModule.forRoot()` bundled everything**

The old `RouterModule.forRoot()` included ALL router features: hash location, preloading strategies, debug tracing, scroll restoration — regardless of whether you used them.

```typescript
// New — opt-in features only
provideRouter(
  routes,
  withPreloading(PreloadAllModules) // only this feature is included
  // withHashLocation() NOT called = hash location code tree-shaken away
)
```

**Problem 3 — `HttpClientModule` bundled JSONP, XSRF, etc.**

```typescript
// Old — entire HttpClient with all features
HttpClientModule // XSRF, JSONP, all interceptor infrastructure

// New — opt-in per feature
provideHttpClient(
  withFetch() // only fetch-based client
  // withJsonpSupport() NOT called = JSONP code excluded
)
```

**Quantified impact (real-world):**
A typical Angular 16+ standalone app with careful imports is 15-25% smaller than an equivalent NgModule app, with the largest gains in apps that used many Angular built-in pipes/directives sparingly.

**The mental model:** In NgModule Angular, you opted OUT of things (couldn't easily exclude `CommonModule` items). In standalone Angular, you opt IN — only what you explicitly import exists in the bundle. Tree-shaking works perfectly because the dependency graph is explicit and static.

---

### Q10: A team adopts composition functions (like `useQueryParams()`) heavily. A tech lead raises concerns about testability — "how do we test a component that uses these functions?". How do you address this?

**Answer:**

The concern is valid — a composition function that calls `inject()` internally hides its dependencies from the component's public interface. But Angular provides clean solutions.

**The testing challenge:**

```typescript
// useQueryParams() calls inject(ActivatedRoute) and inject(Router) internally
// How does TestBed know to provide these?
@Component({ standalone: true, template: `{{ search() }}` })
export class SearchComponent {
  { search } = useQueryParams(); // ← dependencies hidden inside the function
}
```

**Solution 1 — TestBed provides what `inject()` resolves (automatic)**

TestBed's DI system is the same DI system that `inject()` uses. If you provide `ActivatedRoute` and `Router` in your test module, `inject()` inside the composition function resolves them automatically:

```typescript
TestBed.configureTestingModule({
  imports: [SearchComponent],
  providers: [
    provideRouter([]), // ← this provides Router AND ActivatedRoute
    // Or: { provide: ActivatedRoute, useValue: mockActivatedRoute }
  ]
});
// useQueryParams() inside SearchComponent will inject these providers correctly
```

**Solution 2 — Test the composition function directly with `runInInjectionContext`**

For complex composition functions, test them in isolation without any component:

```typescript
it('returns current search from query params', fakeAsync(() => {
  const mockRoute = { queryParams: of({ search: 'angular' }) };

  TestBed.configureTestingModule({
    providers: [
      { provide: ActivatedRoute, useValue: mockRoute },
      provideRouter([]),
    ]
  });

  let result!: ReturnType<typeof useQueryParams>;

  TestBed.runInInjectionContext(() => {
    result = useQueryParams(); // ← injection context provided by runInInjectionContext
  });

  tick();
  TestBed.flushEffects();
  expect(result.search()).toBe('angular');
}));
```

**Solution 3 — Dependency injection into composition functions (for complex cases)**

If a composition function has many dependencies, you can make them injectable as parameters with defaults:

```typescript
export function useQueryParams(
  route = inject(ActivatedRoute), // ← default: inject, but overridable
  router = inject(Router)
) {
  // ...
}

// In tests, pass mocks directly — no DI setup needed
const result = TestBed.runInInjectionContext(() =>
  useQueryParams(mockRoute, mockRouter)
);
```

**The architectural answer to the tech lead:** Composition functions don't hide dependencies — they relocate them. The dependencies are still fully visible in the function's `inject()` calls. TestBed handles them the same way it handles constructor injection. The only difference is you need to know WHERE to look (the function implementation), not just the constructor parameters. Document your composition functions' DI requirements and the concern largely disappears.
