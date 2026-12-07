# Standalone Angular Apps

## The Problem Standalone Solved — NgModules First

To understand why Standalone exists, you must feel the pain it replaced. In Angular's original design (pre-v14), **everything** had to belong to an `NgModule`. There was no other way.

```typescript
// PRE-STANDALONE: You want to use DatePipe in a component
// Step 1: Find which module exports DatePipe → CommonModule
// Step 2: Import CommonModule into YOUR module
// Step 3: Declare your component in YOUR module
// Step 4: If another module needs your component, export it from YOUR module
// Step 5: That other module must import YOUR module

@NgModule({
  declarations: [ProductCardComponent],       // ← I belong here
  imports: [CommonModule, RouterModule],       // ← I need these
  exports: [ProductCardComponent],             // ← others can use me only if this
})
export class ProductsModule {}
```

The result: **every feature** produced a boilerplate module file. New developers spent days just understanding the import/export/declaration triangle before writing a single line of business logic. Worse — you had to trace through multiple modules to understand what a single component actually depended on.

```
// The "where is this component declared?" archaeology problem
AppModule
  → imports SharedModule
    → exports HeaderComponent
      → imports IconsModule
        → exports MatIconModule
          → ... 4 levels deep to find why MatIcon works
```

**Standalone is the answer:** a component declares its own dependencies directly, like every other modern framework has always done.

---

## Core Concept — What "Standalone" Actually Means

A standalone component, directive, or pipe is one that **manages its own imports**. It does not need to be declared in any `NgModule`.

```typescript
// STANDALONE: The component IS its own compilation context
@Component({
  selector: 'app-product-card',
  standalone: true,               // ← This flag is the entire change
  imports: [CurrencyPipe, RouterLink, NgIf],  // ← Declare dependencies HERE
  template: `
    <a [routerLink]="['/products', product.id]">
      <h3>{{ product.name }}</h3>
      <span>{{ product.price | currency }}</span>
      <span *ngIf="product.onSale" class="badge">Sale!</span>
    </a>
  `
})
export class ProductCardComponent {
  @Input() product!: Product;
}
```

The `imports` array on a standalone component accepts:
- Other standalone components, directives, pipes
- `NgModule`s (for gradual migration — you can import legacy modules)
- Angular built-ins like `CommonModule`, `RouterModule`, `FormsModule`

**The mental model shift:**

```
NgModule world:
  Component → belongs to → Module → imports → other Modules

Standalone world:
  Component → directly imports → other Components/Directives/Pipes
```

---

## How Application Bootstrapping Changed

This is the most impactful change for configuration. The entire app setup moved from `AppModule` into `main.ts` via `bootstrapApplication()`.

### Before (NgModule-based)

```typescript
// app.module.ts
@NgModule({
  declarations: [AppComponent],
  imports: [
    BrowserModule,
    HttpClientModule,
    RouterModule.forRoot(routes),
    StoreModule.forRoot(reducers),
    EffectsModule.forRoot([AppEffects]),
    TranslateModule.forRoot({ loader: ... }),
  ],
  providers: [
    { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
  ],
  bootstrap: [AppComponent]
})
export class AppModule {}

// main.ts
import { platformBrowserDynamic } from '@angular/platform-browser-dynamic';
platformBrowserDynamic().bootstrapModule(AppModule);
```

### After (Standalone)

```typescript
// main.ts — the AppModule is GONE. Everything lives here.
import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app/app.component';
import { appConfig } from './app/app.config';

bootstrapApplication(AppComponent, appConfig);

// app.config.ts — the new home for application-wide configuration
import { ApplicationConfig } from '@angular/core';
import { provideRouter, withPreloading, PreloadAllModules } from '@angular/router';
import { provideHttpClient, withInterceptors, withFetch } from '@angular/common/http';
import { provideStore } from '@ngrx/store';
import { provideEffects } from '@ngrx/effects';
import { provideAnimations } from '@angular/platform-browser/animations';
import { routes } from './app.routes';
import { reducers } from './store/reducers';
import { AppEffects } from './store/app.effects';
import { authInterceptor } from './interceptors/auth.interceptor';
import { GlobalErrorHandler } from './error-handler';
import { ErrorHandler } from '@angular/core';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes, withPreloading(PreloadAllModules)),
    provideHttpClient(
      withFetch(),
      withInterceptors([authInterceptor])
    ),
    provideAnimations(),
    provideStore(reducers),
    provideEffects([AppEffects]),
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
  ]
};
```

**Why `app.config.ts` is separated from `main.ts`:**
- `app.config.ts` can be imported in tests: `TestBed.configureTestingModule({ providers: [...appConfig.providers] })`
- Enables server-side config merging for SSR: `mergeApplicationConfig(appConfig, serverConfig)`
- Clean separation of "what to bootstrap" vs "how to configure it"

---

## The New Provider Functions — Replacing `Module.forRoot()`

The old pattern was `SomeModule.forRoot(config)`. Standalone replaced this with dedicated `provide*()` functions. These are **tree-shakeable** — if you don't call `provideRouter()`, the entire router is excluded from the bundle.

### Router

```typescript
// OLD
RouterModule.forRoot(routes, {
  preloadingStrategy: PreloadAllModules,
  scrollPositionRestoration: 'enabled'
})

// NEW — each feature is an opt-in function
provideRouter(
  routes,
  withPreloading(PreloadAllModules),    // opt-in preloading
  withInMemoryScrolling({               // opt-in scroll restoration
    scrollPositionRestoration: 'enabled',
    anchorScrolling: 'enabled'
  }),
  withRouterConfig({ paramsInheritanceStrategy: 'always' }),
  withDebugTracing(),                   // opt-in (dev only)
  withHashLocation(),                   // opt-in hash routing
  withComponentInputBinding(),          // opt-in: route params → @Input()
  withViewTransitions()                 // opt-in: View Transitions API
)
```

`withComponentInputBinding()` deserves special attention — it lets route params, query params, and data bind directly to component `@Input()` properties without injecting `ActivatedRoute`:

```typescript
// Route: { path: 'products/:id', component: ProductDetailComponent }
// With withComponentInputBinding():
@Component({ standalone: true, ... })
export class ProductDetailComponent {
  @Input() id!: string;       // ← automatically bound from :id param
  @Input() tab?: string;      // ← automatically bound from ?tab= query param
}
// No ActivatedRoute needed!
```

### HttpClient

```typescript
// OLD
HttpClientModule  (imported in NgModule)

// NEW
provideHttpClient(
  withFetch(),                          // use fetch API (required for SSR)
  withInterceptors([authInterceptor, loggingInterceptor]), // functional interceptors
  withInterceptorsFromDi(),             // opt-in legacy class-based interceptors
  withJsonpSupport(),                   // opt-in JSONP
  withNoXsrfProtection(),               // opt-in (when backend handles XSRF differently)
  withRequestsMadeViaParent(),          // opt-in (for child injector HTTP clients)
  withHttpTransferCacheOptions({ includePostRequests: false }) // SSR transfer state
)
```

### Animations

```typescript
// OLD
BrowserAnimationsModule   or   NoopAnimationsModule

// NEW
provideAnimations()         // enable animations
provideNoopAnimations()     // disable animations (testing, reduced-motion)
```

---

## Functional Interceptors — The Biggest DI Change

Pre-standalone interceptors were classes implementing `HttpInterceptor`. Standalone introduced **functional interceptors** that are just functions — no class, no `@Injectable`, no `multi: true`.

### Old Class-Based Interceptor

```typescript
// auth.interceptor.ts
@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  constructor(private authService: AuthService) {}

  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    const token = this.authService.getToken();
    if (token) {
      req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
    }
    return next.handle(req);
  }
}

// app.module.ts — must register with multi: true (easy to forget)
providers: [
  { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true }
]
```

### New Functional Interceptor

```typescript
// auth.interceptor.ts
import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';

// Just a function — no class, no decorator, no constructor
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService); // inject() works in injection context
  const token = authService.getToken();

  if (token) {
    return next(req.clone({
      setHeaders: { Authorization: `Bearer ${token}` }
    }));
  }

  return next(req);
};

// app.config.ts — clean, ordered, no multi: true boilerplate
provideHttpClient(withInterceptors([authInterceptor, loggingInterceptor, errorInterceptor]))
```

**Why functional interceptors are better:**
- Order is explicit and visible in the array (no more guessing which class-based interceptor runs first)
- Tree-shakeable — unused interceptors are excluded from the bundle
- No DI boilerplate — use `inject()` directly in the function body
- Easier to test — just call the function with mock `req` and `next`

### Composing Multiple Interceptors

```typescript
// The order in the array = the order of execution
provideHttpClient(
  withInterceptors([
    authInterceptor,     // 1st: adds auth header
    loggingInterceptor,  // 2nd: logs the request
    retryInterceptor,    // 3rd: retries on 5xx
    errorInterceptor,    // 4th: transforms error responses
  ])
)
```

---

## Route Guards — Now Functions Too

Guards went through the same transformation. Class-based guards implementing `CanActivate` are replaced by functions returning `boolean | UrlTree | Observable<boolean | UrlTree>`.

### Old Class-Based Guard

```typescript
@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate {
  constructor(private auth: AuthService, private router: Router) {}

  canActivate(route: ActivatedRouteSnapshot): boolean | UrlTree {
    return this.auth.isLoggedIn()
      ? true
      : this.router.createUrlTree(['/login']);
  }
}

// In routes:
{ path: 'dashboard', component: DashboardComponent, canActivate: [AuthGuard] }
```

### New Functional Guard

```typescript
// auth.guard.ts
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return auth.isLoggedIn()
    ? true
    : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

// In routes — same syntax, but now it's a function reference
{ path: 'dashboard', component: DashboardComponent, canActivate: [authGuard] }
```

**Role-based guard with parameters:**

```typescript
// Factory function that returns a CanActivateFn
export const roleGuard = (requiredRole: string): CanActivateFn => {
  return (route, state) => {
    const auth = inject(AuthService);
    const router = inject(Router);

    if (auth.hasRole(requiredRole)) return true;
    return router.createUrlTree(['/unauthorized']);
  };
};

// Usage
{ path: 'admin', component: AdminComponent, canActivate: [roleGuard('admin')] }
{ path: 'reports', component: ReportsComponent, canActivate: [roleGuard('viewer')] }
```

**All guard types now have functional equivalents:**
- `CanActivateFn` — replaces `CanActivate`
- `CanActivateChildFn` — replaces `CanActivateChild`
- `CanDeactivateFn<T>` — replaces `CanDeactivate<T>`
- `CanMatchFn` — replaces `CanMatch`
- `ResolveFn<T>` — replaces `Resolve<T>`

---

## Lazy Loading in a Standalone World

The old `loadChildren: () => import('./feature/feature.module').then(m => m.FeatureModule)` pattern is replaced by directly loading routes.

### Old (Module-based lazy loading)

```typescript
// app-routing.module.ts
{
  path: 'products',
  loadChildren: () => import('./products/products.module').then(m => m.ProductsModule)
  // ProductsModule had its own RouterModule.forChild(routes) inside
}
```

### New (Standalone lazy loading)

```typescript
// app.routes.ts
{
  path: 'products',
  loadChildren: () => import('./products/products.routes').then(m => m.PRODUCT_ROUTES)
}

// products/products.routes.ts
export const PRODUCT_ROUTES: Routes = [
  { path: '', component: ProductListComponent },
  { path: ':id', component: ProductDetailComponent },
  {
    path: ':id/edit',
    component: ProductEditComponent,
    canActivate: [authGuard, roleGuard('editor')]
  }
];
```

**Lazy loading a single component (no routes file needed):**

```typescript
{
  path: 'about',
  loadComponent: () => import('./about/about.component').then(m => m.AboutComponent)
}
```

**Route-level providers (feature-scoped DI):**

```typescript
{
  path: 'products',
  loadChildren: () => import('./products/products.routes').then(m => m.PRODUCT_ROUTES),
  providers: [
    ProductService,             // ← only available in /products subtree
    ProductStateService,        // ← destroyed when leaving /products
    provideEffects([ProductEffects]),  // ← feature NgRx effects, scoped to this route
    provideState(productFeature),      // ← feature NgRx state, scoped to this route
  ]
}
```

This is the **environment injector** pattern — you scope providers to a route subtree instead of `providedIn: 'root'` (global) or component-level (too granular). The providers are created when the route is entered and destroyed when it's left.

---

## `inject()` — Replacing Constructor Injection

Standalone enabled first-class use of the `inject()` function. While it existed before, standalone patterns made it idiomatic everywhere.

### Constructor Injection (still valid, always will be)

```typescript
@Component({ ... })
export class ProductComponent {
  constructor(
    private productService: ProductService,
    private router: Router,
    private route: ActivatedRoute
  ) {}
}
```

### `inject()` Function (modern style)

```typescript
@Component({ ... })
export class ProductComponent {
  // Declare as class fields — cleaner, works with readonly
  private readonly productService = inject(ProductService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  // Can be used inline in signal expressions
  products = toSignal(inject(ProductService).getProducts(), { initialValue: [] });
}
```

**Why `inject()` is often preferred:**
- No constructor parameter list to maintain
- Works in standalone functions (interceptors, guards, resolvers) — no class required
- Required for injection in `computed()`, `effect()`, and `toSignal()` which run outside constructors
- Enables **composition functions** (Angular's take on composable logic):

```typescript
// A reusable "composition function" — like a React hook but for Angular
function usePagination(pageSize = 10) {
  const route = inject(ActivatedRoute);
  const router = inject(Router);

  const currentPage = toSignal(
    route.queryParams.pipe(map(p => Number(p['page']) || 1)),
    { initialValue: 1 }
  );

  function goToPage(page: number) {
    router.navigate([], { queryParams: { page }, queryParamsHandling: 'merge' });
  }

  return { currentPage, goToPage };
}

// Used in any component without any inheritance or mixin
@Component({ standalone: true, ... })
export class ProductListComponent {
  private { currentPage, goToPage } = usePagination(20); // ← compose behavior
  products = inject(ProductService).getPage(this.currentPage);
}
```

**`inject()` constraints:** It can only be called in an **injection context**:
- During class field initialization
- Inside the constructor
- Inside a factory function passed to `inject()`
- Inside `runInInjectionContext()`

Calling it outside these contexts (e.g., in a button click handler) throws `NG0203: inject() must be called from an injection context`.

---

## Testing Standalone Components — Configuration Simplification

Testing became dramatically simpler. You configure only what the component actually needs.

### Old (Module-based testing)

```typescript
// ProductCard test — had to import the entire ProductsModule
beforeEach(async () => {
  await TestBed.configureTestingModule({
    imports: [
      ProductsModule,    // ← pulls in ALL of ProductsModule's declarations and imports
      HttpClientTestingModule,
      RouterTestingModule,
      NoopAnimationsModule,
    ],
    // Maybe also had to provide services from OTHER modules ProductsModule imports
  }).compileComponents();
});
```

### New (Standalone testing)

```typescript
// ProductCard test — declare only what THIS component needs
beforeEach(async () => {
  await TestBed.configureTestingModule({
    imports: [
      ProductCardComponent, // ← the component IS the compilation unit
    ],
    providers: [
      { provide: ProductService, useValue: mockProductService }
    ]
  }).compileComponents();
  // No module to pull in — TestBed is done
});
```

**Testing functional interceptors:**

```typescript
// Direct unit test — just call the function
it('adds auth header when token exists', () => {
  const mockReq = { clone: jest.fn().mockReturnValue({ cloned: true }) } as any;
  const mockNext = jest.fn().mockReturnValue(of({}));

  TestBed.runInInjectionContext(() => {
    // runInInjectionContext provides the injection context for inject() calls inside the interceptor
    authInterceptor(mockReq, mockNext);
  });

  expect(mockReq.clone).toHaveBeenCalledWith({
    setHeaders: { Authorization: 'Bearer mock-token' }
  });
});
```

---

## Environment Injectors and `runInInjectionContext`

Standalone introduced the `EnvironmentInjector` — an injector that lives outside the component tree, associated with the application or a route.

```typescript
// Manually running code in an injection context (useful for dynamic component creation)
@Component({ standalone: true, ... })
export class AppComponent {
  private envInjector = inject(EnvironmentInjector);

  loadDynamicFeature() {
    // Run arbitrary code with access to Angular DI
    this.envInjector.runInContext(() => {
      const service = inject(SomeLazyService); // works!
      service.initialize();
    });
  }
}
```

This is used internally by Angular for guards, resolvers, and interceptors — which is why `inject()` works in functional guard/interceptor functions.

---

## Migrating from NgModule to Standalone

### Automatic Migration (Angular 15+)

```bash
ng generate @angular/core:standalone
```

This schematic offers three migration steps (run in order):
1. **Convert components, directives, pipes** to standalone
2. **Remove unnecessary NgModules** (modules that only existed to hold declarations)
3. **Bootstrap the application** using `bootstrapApplication`

### Manual Migration Strategy

**Step 1 — Mark leaf components as standalone first** (components with no other components declared in their module):
```typescript
@Component({
  selector: 'app-button',
  standalone: true,
  imports: [CommonModule], // move module imports here
  template: `...`
})
export class ButtonComponent {}
```

**Step 2 — Remove from `declarations` in the NgModule, add to `exports`:**
```typescript
@NgModule({
  // declarations: [ButtonComponent], ← REMOVE
  imports: [ButtonComponent],        // ← ADD to imports (not declarations)
  exports: [ButtonComponent],        // ← keep in exports if other modules need it
})
export class SharedModule {}
```

**Step 3 — Work up the component tree**, making parent components standalone once all their children are standalone.

**Step 4 — Convert feature modules to route-based providers.**

**Step 5 — Convert `AppModule` to `bootstrapApplication()`.**

---

## The Full Configuration Comparison

```typescript
// ═══════════════════════════════════════════════
// BEFORE — NgModule world (app.module.ts)
// ═══════════════════════════════════════════════
@NgModule({
  declarations: [AppComponent, HeaderComponent, FooterComponent],
  imports: [
    BrowserModule,
    BrowserAnimationsModule,
    HttpClientModule,
    RouterModule.forRoot(routes, { preloadingStrategy: PreloadAllModules }),
    StoreModule.forRoot(reducers, { metaReducers }),
    EffectsModule.forRoot([AppEffects]),
    StoreDevtoolsModule.instrument({ maxAge: 25 }),
    TranslateModule.forRoot({ loader: { provide: TranslateLoader, useFactory: ... } }),
    ReactiveFormsModule,
  ],
  providers: [
    { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
    { provide: HTTP_INTERCEPTORS, useClass: LoggingInterceptor, multi: true },
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
    { provide: APP_INITIALIZER, useFactory: initializeApp, deps: [ConfigService], multi: true },
    { provide: LOCALE_ID, useValue: 'en-US' },
  ],
  bootstrap: [AppComponent]
})
export class AppModule {}

// ═══════════════════════════════════════════════
// AFTER — Standalone world (app.config.ts)
// ═══════════════════════════════════════════════
export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes, withPreloading(PreloadAllModules)),
    provideAnimations(),
    provideHttpClient(
      withFetch(),
      withInterceptors([authInterceptor, loggingInterceptor])
    ),
    provideStore(reducers, { metaReducers }),
    provideEffects([AppEffects]),
    provideStoreDevtools({ maxAge: 25 }),
    provideTranslation({ loader: ... }),
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
    { provide: APP_INITIALIZER, useFactory: initializeApp, deps: [ConfigService], multi: true },
    { provide: LOCALE_ID, useValue: 'en-US' },
  ]
};
```

---

## Common Pitfalls

| Pitfall | Problem | Fix |
|---------|---------|-----|
| `inject()` in click handlers | Throws `NG0203: not in injection context` | Move to class field initialization or constructor |
| Forgetting `standalone: true` | Component not recognized as standalone, can't be imported directly | Add the flag, then add to `imports` (not `declarations`) |
| Importing a standalone component into an NgModule's `declarations` | Compilation error — standalone components go in `imports` | Move from `declarations: []` to `imports: []` |
| Using class-based interceptors with `withInterceptors()` | They're silently ignored | Either use `withInterceptorsFromDi()` or convert to functional |
| Not separating `app.config.ts` from `main.ts` | Can't import providers into test files or server config | Always extract to `app.config.ts` |
| Providing services with `providedIn: 'root'` AND in `app.config.ts` | Two instances of the service | Use one or the other, not both |
| Route-level providers without `loadChildren` | Providers on eagerly loaded routes don't create scoped injectors | Only route providers on lazy-loaded routes create environment injectors |
| Missing `CommonModule` in standalone component | `*ngIf`, `*ngFor`, `AsyncPipe` stop working | Import `CommonModule`, or import individual directives: `NgIf`, `NgFor`, `AsyncPipe` |

---

## Mental Model — What "Standalone" Changed at Each Layer

```
Layer               NgModule World              Standalone World
─────────────────   ─────────────────────────   ────────────────────────────────
App bootstrap       platformBrowserDynamic()    bootstrapApplication()
                    .bootstrapModule(AppModule) + app.config.ts

App configuration   @NgModule imports/providers  ApplicationConfig.providers
                                                 with provide*() functions

Feature config      FeatureModule with           Route-level providers array
                    forRoot()/forChild()         (environment injector)

Component deps      Declared in NgModule,        Component's own imports: []
                    inherited transitively       explicit and visible

HTTP interceptors   Class + HTTP_INTERCEPTORS    HttpInterceptorFn (function)
                    multi:true token             withInterceptors([...])

Route guards        Class implementing           CanActivateFn (function)
                    CanActivate interface        Direct function reference

Lazy loading        loadChildren → NgModule      loadChildren → Routes array
                                                 loadComponent → Component

DI in functions     Impossible without class     inject() in injection context

Testing             Import full NgModule         Import component directly
```

The overarching principle: **Standalone made the component the primary unit of Angular**, rather than the module. Everything else — configuration, DI, lazy loading, testing — reorganized around that fact.
