# Standalone Angular Apps — Machine Coding Challenges

---

## Level 1 — Junior: Convert an NgModule App to Standalone

### Scenario
Your team just inherited a small Angular 14 app built with NgModules. The decision has been made to migrate it to standalone before adding new features. Your task is the full migration.

### Starting Code (create this NgModule app first)

```typescript
// app.module.ts
@NgModule({
  declarations: [AppComponent, HeaderComponent, ProductListComponent, HighlightDirective],
  imports: [BrowserModule, HttpClientModule, RouterModule.forRoot(routes), ReactiveFormsModule],
  providers: [
    ProductService,
    { provide: HTTP_INTERCEPTORS, useClass: LoggingInterceptor, multi: true }
  ],
  bootstrap: [AppComponent]
})
export class AppModule {}

// header.component.ts
@Component({ selector: 'app-header', template: `<nav>My Shop</nav>` })
export class HeaderComponent {}

// highlight.directive.ts
@Directive({ selector: '[appHighlight]' })
export class HighlightDirective {
  @HostBinding('style.background') bg = 'yellow';
}

// product-list.component.ts
@Component({
  selector: 'app-product-list',
  template: `
    <div *ngFor="let p of products" appHighlight>{{ p.name }}</div>
    <input [formControl]="searchControl" placeholder="Search...">
  `
})
export class ProductListComponent {
  products = [{ name: 'Angular Book' }, { name: 'RxJS Guide' }];
  searchControl = new FormControl('');
}

// logging.interceptor.ts (class-based)
@Injectable()
export class LoggingInterceptor implements HttpInterceptor {
  intercept(req: HttpRequest<any>, next: HttpHandler) {
    console.log('Request:', req.url);
    return next.handle(req);
  }
}
```

### Requirements

1. **Convert every component and directive to standalone** — add `standalone: true` and move all imports into each component's own `imports: []`
2. **Remove `AppModule` entirely** — there should be no `@NgModule` in the final code
3. **Create `app.config.ts`** with `ApplicationConfig` containing:
   - `provideRouter(routes)`
   - `provideHttpClient(withInterceptors([...]))`
4. **Convert `LoggingInterceptor`** from class-based to a functional `HttpInterceptorFn`
5. **Update `main.ts`** to use `bootstrapApplication(AppComponent, appConfig)`
6. **Import individual directives** in `ProductListComponent`: use `NgFor` and `ReactiveFormsModule` explicitly instead of `CommonModule`

### Acceptance Criteria
- [ ] Zero `@NgModule` decorators in the entire codebase
- [ ] `app.module.ts` file is deleted
- [ ] `ng serve` runs without errors or warnings
- [ ] Product list renders with highlight directive applied
- [ ] Search input works (ReactiveFormsModule connected)
- [ ] Console shows "Request: ..." log from the functional interceptor on any HTTP call
- [ ] `main.ts` uses `bootstrapApplication`, not `platformBrowserDynamic().bootstrapModule()`

### What You'll Learn
- The exact mechanical steps of an NgModule → Standalone migration
- `standalone: true` + `imports: []` on components and directives
- `app.config.ts` + `ApplicationConfig` structure
- Converting class interceptors to functional interceptors
- `bootstrapApplication()` vs `bootstrapModule()`

---

## Level 2 — Mid: Feature-Scoped Providers with Lazy Routes and Functional Guards

### Scenario
You are building a content management system with two sections: a **public Blog** area and a **protected Admin** area. The admin area must:
- Be protected by an auth guard
- Have its own scoped services that are destroyed when leaving admin
- Lazy-load independently

### Requirements

#### App Configuration (`app.config.ts`)
Set up `appConfig` with:
- `provideRouter()` with `withComponentInputBinding()` enabled
- `provideHttpClient(withFetch(), withInterceptors([authInterceptor]))`
- `provideAnimations()`

#### Auth Setup
1. Create `AuthService` with `signal<boolean>(false)` for login state and `login()` / `logout()` methods
2. Create a **functional** `authGuard: CanActivateFn` that:
   - Returns `true` if logged in
   - Returns `router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } })` if not
3. Create a **functional** `authInterceptor: HttpInterceptorFn` that reads a mock token from `localStorage` and adds `Authorization: Bearer <token>` header

#### Blog Routes (eager, public)
- `/blog` → `BlogListComponent` — fetches from `https://jsonplaceholder.typicode.com/posts?_limit=5`
- `/blog/:id` → `BlogPostComponent` — receives `:id` **as an `@Input()`** (no `ActivatedRoute` injection) and fetches the post

#### Admin Routes (lazy, protected)
Create `admin/admin.routes.ts` with route-level providers:
```typescript
{
  path: 'admin',
  canActivate: [authGuard],
  providers: [
    AdminDataService,       // ← scoped to /admin, destroyed on leave
    provideState(adminFeature) // (mock — just provide a service, no real NgRx needed)
  ],
  loadChildren: () => import('./admin/admin.routes').then(m => m.ADMIN_ROUTES)
}
```

The `AdminDataService` must:
- Log "AdminDataService created" in constructor
- Log "AdminDataService destroyed" in `ngOnDestroy`
- Expose a `counter` signal starting at 0 with an `increment()` method

Create an `AdminDashboardComponent` that uses `AdminDataService` and has a button to increment the counter.

#### Prove Scope Isolation
Create a test route `/admin-leaked` that tries to inject `AdminDataService` directly (not via the admin route):
```typescript
{ path: 'admin-leaked', component: LeakTestComponent }
// LeakTestComponent: constructor(@Optional() private svc: AdminDataService | null) {}
// Should show: "AdminDataService is null here (correctly scoped)"
```

### Acceptance Criteria
- [ ] Navigating to `/admin` without being logged in redirects to `/login?returnUrl=%2Fadmin`
- [ ] `BlogPostComponent` reads `:id` from `@Input() id!: string` — no `ActivatedRoute` in the component
- [ ] Console logs "AdminDataService created" when entering `/admin`
- [ ] Console logs "AdminDataService destroyed" when navigating AWAY from `/admin`
- [ ] Counter in admin dashboard increments correctly
- [ ] `/admin-leaked` shows null service (proves scope — `AdminDataService` not available outside the route)
- [ ] `ng build` produces separate lazy chunks for admin routes

### What You'll Learn
- `withComponentInputBinding()` — route params as `@Input()`
- Route-level providers and environment injectors
- Provider scoping and lifecycle (created on enter, destroyed on leave)
- `@Optional()` to prove injection boundaries
- Functional guards with redirect + `returnUrl` pattern

---

## Level 3 — Senior/Architect: Composition Functions, `inject()` Patterns, and Dynamic Component Loading

### Scenario
You are building a dashboard platform that dynamically loads widget components based on a configuration object. You must implement Angular's modern DI and composition patterns throughout.

### Requirements

#### Part A — Reusable Composition Functions
Create three composition functions (like hooks) that can be mixed into any component:

**`useQueryParams()`** — reactive query param binding:
```typescript
// Usage in any component:
// private { search, page, setParam } = useQueryParams();
// <input [value]="search()" (input)="setParam('search', $event.target.value)">
export function useQueryParams() {
  const route = inject(ActivatedRoute);
  const router = inject(Router);

  const params = toSignal(route.queryParams, { initialValue: {} });
  const search = computed(() => params()['search'] ?? '');
  const page = computed(() => Number(params()['page'] ?? 1));

  function setParam(key: string, value: string) {
    router.navigate([], {
      queryParams: { [key]: value || null },
      queryParamsHandling: 'merge',
      replaceUrl: true
    });
  }

  return { search, page, params, setParam };
}
```

**`useDebounce<T>(source: Signal<T>, ms: number)`** — debounces a signal value:
```typescript
// Usage: private debouncedSearch = useDebounce(this.rawSearch, 400);
export function useDebounce<T>(source: Signal<T>, ms: number): Signal<T> {
  // Implement using toObservable() + debounceTime() + toSignal()
}
```

**`usePaginatedData<T>(fetchFn: (page: number, search: string) => Observable<T[]>)`**:
```typescript
// Combines useQueryParams + useDebounce + actual data fetching
// Automatically refetches when page or search changes
export function usePaginatedData<T>(fetchFn: (page: number, search: string) => Observable<T[]>) {
  const { page, search } = useQueryParams();
  const debouncedSearch = useDebounce(search, 400);

  // Returns { data: Signal<T[]>, loading: Signal<boolean>, error: Signal<string | null> }
}
```

#### Part B — Dynamic Widget Dashboard
Create a `DashboardComponent` that renders a list of widgets from a config:

```typescript
interface WidgetConfig {
  id: string;
  type: 'chart' | 'table' | 'stat-card';
  title: string;
  dataUrl: string;
}

// widgets.config.ts
export const DASHBOARD_WIDGETS: WidgetConfig[] = [
  { id: 'w1', type: 'stat-card', title: 'Total Users',    dataUrl: '/api/stats/users' },
  { id: 'w2', type: 'table',     title: 'Recent Orders',  dataUrl: '/api/orders' },
  { id: 'w3', type: 'stat-card', title: 'Revenue',        dataUrl: '/api/stats/revenue' },
];
```

Implement `DashboardComponent` that:
1. Injects `EnvironmentInjector`
2. Has a `ViewContainerRef` to host dynamic components
3. For each widget in config, dynamically creates the correct component (`StatCardComponent`, `TableWidgetComponent`, `ChartWidgetComponent`) using `createComponent()`
4. Passes `WidgetConfig` as an input to each dynamic component
5. Each widget component uses `inject(HttpClient)` (not constructor injection) to fetch its own data from `config.dataUrl`

```typescript
// In DashboardComponent:
@ViewChild('widgetContainer', { read: ViewContainerRef }) container!: ViewContainerRef;

loadWidgets() {
  for (const config of DASHBOARD_WIDGETS) {
    const componentType = this.getComponentType(config.type);
    const ref = this.container.createComponent(componentType, {
      environmentInjector: this.envInjector
    });
    ref.setInput('config', config);  // ← setInput() for dynamic components
  }
}
```

#### Part C — `APP_INITIALIZER` with `inject()`
Create a `ConfigService` that loads remote config before the app starts:

```typescript
// config.service.ts
@Injectable({ providedIn: 'root' })
export class ConfigService {
  private config = signal<AppConfig | null>(null);
  readonly apiBaseUrl = computed(() => this.config()?.apiBaseUrl ?? '/api');

  load(): Observable<void> {
    return inject(HttpClient)
      .get<AppConfig>('/assets/app-config.json')
      .pipe(tap(config => this.config.set(config)), map(() => void 0));
  }
}

// In app.config.ts — use inject() in factory:
{
  provide: APP_INITIALIZER,
  useFactory: () => {
    const configService = inject(ConfigService);
    return () => configService.load(); // returns Observable<void> — Angular waits for it
  },
  multi: true
}
```

#### Part D — Testing a Composition Function
Write a unit test for `useDebounce` using `TestBed.runInInjectionContext()`:

```typescript
it('debounces signal updates', fakeAsync(() => {
  TestBed.runInInjectionContext(() => {
    const source = signal('initial');
    const debounced = useDebounce(source, 300);

    expect(debounced()).toBe('initial');

    source.set('a');
    source.set('b');
    source.set('c');
    tick(299);
    expect(debounced()).toBe('initial'); // not yet

    tick(1); // 300ms passed
    TestBed.flushEffects();
    expect(debounced()).toBe('c'); // only last value
  });
}));
```

### Acceptance Criteria
- [ ] `useQueryParams()` updates URL on input, and page reload preserves the state
- [ ] `useDebounce()` only triggers HTTP calls after 400ms of inactivity (verify in Network tab)
- [ ] Dashboard renders 3 widgets dynamically — no widget type is imported in the template
- [ ] Each widget independently fetches its own data (3 separate network requests)
- [ ] `ConfigService.load()` is called before any component renders (verify with console.log order)
- [ ] The `useDebounce` unit test passes using `TestBed.runInInjectionContext()`
- [ ] Zero `constructor(private x: X)` patterns — all DI uses `inject()`

### What You'll Learn
- Composition functions as a reusable DI pattern (Angular's answer to hooks)
- `toSignal()` + `toObservable()` bridge in injection context
- `createComponent()` with `EnvironmentInjector` for dynamic rendering
- `setInput()` for dynamically created components
- `APP_INITIALIZER` with `inject()` factory pattern
- `TestBed.runInInjectionContext()` for testing composition functions
- `inject()` as a first-class DI mechanism (no constructors needed)
