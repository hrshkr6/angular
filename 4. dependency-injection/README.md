# Dependency Injection

Examples use NgModule-based Angular 16/17, built around one small order screen. The last section
shows the latest Angular. Tokens have their own chapter: [Tokens](../5.%20tokens/README.md).

## The chapter on one screen

> A class **asks** with a token. A **provider** says how to make the value. An **injector** makes it
> once and keeps it.
>
> Four recipes: `useClass`, `useExisting`, `useValue`, `useFactory`.
>
> Which instance? Look **upward** from the component: elements first, then modules. One instance
> **per injector**.

**In this chapter**

**Part A. Why and how it works**
1. Why dependency injection: classes shouldn't build their own dependencies
2. Token, provider, injector: the key, the recipe, the creator
3. `@Injectable`: a class Angular can create for you

**Part B. Providers: four ways**

4. `useClass`: swap the implementation
5. `useExisting`: two names, one object
6. `useValue`: hand over a ready value
7. `useFactory`: decide at creation time

**Part C. Which instance do I get?**

8. Injection scopes: root, lazy module, component
9. Hierarchical injectors: the nearest provider wins
10. Resolution modifiers: `@Optional`, `@Self`, `@SkipSelf`, `@Host`
11. `viewProviders`: hide a service from projected content

**Part D. Timing and traps**

12. Injection context: where `inject()` works
13. `APP_INITIALIZER`: load config before the app starts
14. Circular dependencies: redesign, `forwardRef` won't help

**Part E. Remember**

15. Common DI errors: cause and fix
16. The same in latest Angular

---

# Part A. Why and how it works

## 1. Why dependency injection: classes shouldn't build their own dependencies

A **dependency** is anything a class needs to do its work. The order screen needs something that
fetches orders, and that needs something that logs. The question is who creates them. The simplest
answer is that the class does:

```typescript
// logger.service.ts
export class LoggerService {
  log(message: string): void {
    console.log(`[console] ${message}`);
  }
}
```

```typescript
// order.service.ts
import { LoggerService } from './logger.service';

export class OrderService {
  constructor(private logger: LoggerService) {}

  getOrders(): string[] {
    this.logger.log('Loading orders');
    return ['Keyboard', 'Monitor'];
  }
}
```

```typescript
// orders.component.ts
import { Component } from '@angular/core';
import { LoggerService } from './logger.service';
import { OrderService } from './order.service';

@Component({
  selector: 'app-orders',
  template: `<p>{{ orders.join(', ') }}</p>`,
})
export class OrdersComponent {
  // the component has to know how to build everything
  private logger = new LoggerService();
  private orderService = new OrderService(this.logger);

  orders = this.orderService.getOrders();
}
```

```text
[console] Loading orders

On screen: Keyboard, Monitor
```

It works, and then it hurts. The component must know how to build `OrderService` and everything
that service needs. If a constructor changes, every class that calls `new` changes too. Each screen
gets its own copies, so nothing is shared. A test cannot swap in a fake.

**Dependency injection** turns this around: a class states what it needs, and something outside
supplies it.

## 2. Token, provider, injector: the key, the recipe, the creator

- A **token** is the key used to ask. In `constructor(orderService: OrderService)` the class
  `OrderService` is the token.
- A **provider** is the instruction for a key: how to produce the value.
- An **injector** holds providers, creates values from them and remembers what it created.

```text
class asks for a token  ->  injector finds the provider  ->  creates once  ->  returns the same one
```

So "singleton" in Angular means **one object per injector**, not one in the whole program. An app
has several injectors, and most DI puzzles come down to: *which injector answered?*

When there is no class to act as the key, such as for a configuration object, you create one with
`InjectionToken`. See the [Tokens](../5.%20tokens/README.md) chapter.

## 3. `@Injectable`: a class Angular can create for you

Here is the same screen with DI. The logger and the order service are marked injectable, and nobody
calls `new`.

```typescript
// logger.service.ts
import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class LoggerService {
  log(message: string): void {
    console.log(`[console] ${message}`);
  }
}
```

```typescript
// order.service.ts
import { Injectable } from '@angular/core';
import { LoggerService } from './logger.service';

@Injectable({ providedIn: 'root' })
export class OrderService {
  constructor(private logger: LoggerService) {}

  getOrders(): string[] {
    this.logger.log('Loading orders');
    return ['Keyboard', 'Monitor'];
  }
}
```

```typescript
// orders.component.ts
import { Component } from '@angular/core';
import { OrderService } from './order.service';

@Component({
  selector: 'app-orders',
  template: `<p>{{ orders.join(', ') }}</p>`,
})
export class OrdersComponent {
  orders: string[];

  constructor(orderService: OrderService) {
    this.orders = orderService.getOrders();
  }
}
```

```typescript
// app.module.ts
import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { AppComponent } from './app.component';
import { OrdersComponent } from './orders.component';

@NgModule({
  declarations: [AppComponent, OrdersComponent],
  imports: [BrowserModule],
  bootstrap: [AppComponent],
})
export class AppModule {}
```

```text
[console] Loading orders

On screen: Keyboard, Monitor
```

Same result, but the component now knows only what it uses. `@Injectable` lets Angular work out the
constructor's dependencies, and `providedIn: 'root'` registers the class with the application's root
injector. Services are created **lazily**, when first asked for.

`app.component.ts` in this and later examples simply shows the screen being discussed, for example
`<app-orders></app-orders>`.

### Check yourself

<details>
<summary>The same service logs "created" twice in your app. What does that tell you?</summary>

Two injectors have a provider for it.

</details>

<details>
<summary>What goes wrong in a test when a component uses <code>new OrderService()</code>?</summary>

You cannot replace the real service with a fake.

</details>

---

# Part B. Providers: four ways

A provider has a token on the left and a recipe on the right. Classes depend on the token, so you
can change the recipe without touching them. For these four sections the logger is the only thing
that changes.

### The starting point

```typescript
// logger.service.ts
import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class LoggerService {
  log(message: string): void {
    console.log(`[console] ${message}`);
  }
}
```

```typescript
// orders.component.ts
import { Component, OnInit } from '@angular/core';
import { LoggerService } from './logger.service';

@Component({
  selector: 'app-orders',
  template: `<h2>Orders</h2>`,
})
export class OrdersComponent implements OnInit {
  constructor(private logger: LoggerService) {}

  ngOnInit(): void {
    this.logger.log('Order screen opened');
  }
}
```

```typescript
// app.component.ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  template: `<app-orders></app-orders>`,
})
export class AppComponent {}
```

```typescript
// app.module.ts
import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { AppComponent } from './app.component';
import { OrdersComponent } from './orders.component';

@NgModule({
  declarations: [AppComponent, OrdersComponent],
  imports: [BrowserModule],
  bootstrap: [AppComponent],
})
export class AppModule {}
```

Running it prints:

```text
[console] Order screen opened
```

There is no `providers` entry, because `providedIn: 'root'` already registered the service. If you
did register it by hand, `providers: [LoggerService]` would be shorthand for:

```typescript
providers: [{ provide: LoggerService, useClass: LoggerService }]
```

The left side, `provide`, is the token: what classes ask for. The right side is the recipe: what
they get. Because the two are separate, you can change the recipe and leave `OrdersComponent`
untouched. There are four recipes.

## 4. `useClass`: swap the implementation

Suppose messages should now go to a server. Write a second logger with the same method. It counts
what it has sent, which will help in a moment:

```typescript
// remote-logger.service.ts
import { Injectable } from '@angular/core';
import { LoggerService } from './logger.service';

@Injectable()
export class RemoteLoggerService extends LoggerService {
  private sent = 0;

  override log(message: string): void {
    this.sent++;
    console.log(`[remote #${this.sent}] ${message}`);
  }
}
```

Then change only the module:

```typescript
// app.module.ts (the rest is unchanged)
import { LoggerService } from './logger.service';
import { RemoteLoggerService } from './remote-logger.service';

@NgModule({
  declarations: [AppComponent, OrdersComponent],
  imports: [BrowserModule],
  providers: [{ provide: LoggerService, useClass: RemoteLoggerService }],
  bootstrap: [AppComponent],
})
export class AppModule {}
```

```text
[remote #1] Order screen opened
```

`OrdersComponent` still asks for `LoggerService` and does not know anything changed. That is the
main benefit of dependency injection. `extends LoggerService` makes TypeScript check that the
replacement offers the same methods; the provider line itself does not check this.

## 5. `useExisting`: two names, one object

Sometimes one class needs the remote logger by its own name, while the rest of the app keeps asking
for `LoggerService`. Both should reach **one** object. This screen asks for both and compares them:

```typescript
// diagnostics.component.ts
import { Component, OnInit } from '@angular/core';
import { LoggerService } from './logger.service';
import { RemoteLoggerService } from './remote-logger.service';

@Component({
  selector: 'app-diagnostics',
  template: `<p>Same object: {{ same }}</p>`,
})
export class DiagnosticsComponent implements OnInit {
  same: boolean;

  constructor(
    private logger: LoggerService,
    private remote: RemoteLoggerService,
  ) {
    this.same = logger === remote;
  }

  ngOnInit(): void {
    this.logger.log('first');
    this.remote.log('second');
  }
}
```

Declare `DiagnosticsComponent` in the module, show it with `<app-diagnostics>`, and register:

```typescript
providers: [
  RemoteLoggerService,
  { provide: LoggerService, useExisting: RemoteLoggerService },
]
```

```text
[remote #1] first
[remote #2] second

On screen: Same object: true
```

The counter went from 1 to 2, so one object handled both calls.

Now the mistake. Change `useExisting` to `useClass` and run it again:

```text
[remote #1] first
[remote #1] second

On screen: Same object: false
```

There are now two loggers, each with its own counter. Nothing throws and nothing looks wrong in the
code, which is why this bug survives review. With a cache or a logged-in user in place of a counter,
half the app would see stale data.

## 6. `useValue`: hand over a ready value

Angular creates nothing here. It returns your object as it is. This is useful for configuration and
for fakes in tests.

```typescript
// app.module.ts
const memoryLogger: LoggerService = {
  log: message => console.log(`[value] ${message}`),
};

// inside @NgModule
providers: [{ provide: LoggerService, useValue: memoryLogger }]
```

```text
[value] Order screen opened
```

## 7. `useFactory`: decide at creation time

Use a factory when choosing or building the value needs logic. Here the choice depends on a setting:

```typescript
// settings.ts
import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class AppSettings {
  readonly production = true;
}
```

```typescript
// logger.factory.ts
import { LoggerService } from './logger.service';
import { RemoteLoggerService } from './remote-logger.service';
import { AppSettings } from './settings';

export function loggerFactory(settings: AppSettings): LoggerService {
  return settings.production ? new RemoteLoggerService() : new LoggerService();
}
```

```typescript
// inside @NgModule
providers: [
  { provide: LoggerService, useFactory: loggerFactory, deps: [AppSettings] },
]
```

```text
[remote #1] Order screen opened
```

`deps` lists what Angular should inject into the function, in the same order as its parameters. Set
`production` to `false` and the message starts with `[console]` again. The factory runs once for each
injector, and the result is cached.

A factory is not awaited. If it is `async`, whoever asks for the token receives the Promise itself.
Section 13 shows how to load something before the app starts.

### Which one to use

| You want | Use |
|---|---|
| a different implementation | `useClass` |
| two names for one object | `useExisting` |
| a ready-made object or value | `useValue` |
| a decision at creation time | `useFactory` |

### Check yourself

<details>
<summary>Two parts of the app see different cached data after someone added an alias provider. Why?</summary>

The alias used <code>useClass</code>, which created a second object. It should be <code>useExisting</code>.

</details>

<details>
<summary>Your factory is <code>async</code>. What does the consumer receive?</summary>

The Promise itself.

</details>

---

# Part C. Which instance do I get?

## 8. Injection scopes: root, lazy module, component

Where you register a provider decides how many instances exist and how long they live.

### Root: one for the whole app

Two tabs share a filter store that is `providedIn: 'root'`. Only the "Open" tab sets a search term.

```typescript
// filter.store.ts
import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class FilterStore {
  term = '';
}
```

```typescript
// order-tab.component.ts
import { Component, Input, OnInit } from '@angular/core';
import { FilterStore } from './filter.store';

@Component({
  selector: 'app-order-tab',
  template: `<p>{{ name }} filter: {{ store.term || 'none' }}.</p>`,
})
export class OrderTabComponent implements OnInit {
  @Input() name = '';
  @Input() search = '';

  constructor(readonly store: FilterStore) {}

  ngOnInit(): void {
    if (this.search) this.store.term = this.search;
  }
}
```

```typescript
// app.component.ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  template: `
    <app-order-tab name="Open" search="keyboard"></app-order-tab>
    <app-order-tab name="Closed"></app-order-tab>
  `,
})
export class AppComponent {}
```

```text
On screen: Open filter: keyboard.
           Closed filter: keyboard.
```

The "Closed" tab shows the other tab's search. Root is right for shared things, such as the logged-in
user, and wrong for per-widget state.

Root providers are also **tree-shakable**: if no code imports the service, the build drops it.

### Component: one per component instance

Add one line to `OrderTabComponent`:

```typescript
providers: [FilterStore],
```

```text
On screen: Open filter: keyboard.
           Closed filter: none.
```

Each tab now has its own store, shared with its children and destroyed with the tab. A service
provided this way can use `ngOnDestroy` to clean up.

### Lazy module: one per lazy module

A lazy module gets its own injector. This is useful for feature state, and it causes a classic bug.
The app logs a user in, then opens a lazy account page whose module lists `SessionService` again:

```typescript
// session.service.ts
import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class SessionService {
  user = 'nobody';
}
```

```typescript
// account.module.ts
import { Component, NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SessionService } from './session.service';

@Component({ template: `<p>Account page sees: {{ session.user }}</p>` })
export class AccountComponent {
  constructor(readonly session: SessionService) {}
}

@NgModule({
  declarations: [AccountComponent],
  imports: [RouterModule.forChild([{ path: '', component: AccountComponent }])],
  providers: [SessionService],
})
export class AccountModule {}
```

```typescript
// app.component.ts
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { SessionService } from './session.service';

@Component({
  selector: 'app-root',
  template: `<router-outlet></router-outlet>`,
})
export class AppComponent implements OnInit {
  constructor(private router: Router, private session: SessionService) {}

  ngOnInit(): void {
    this.session.user = 'Asha';          // "log in"
    this.router.navigateByUrl('/account');
  }
}
```

```typescript
// app.module.ts
import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { RouterModule } from '@angular/router';
import { AppComponent } from './app.component';

@NgModule({
  declarations: [AppComponent],
  imports: [
    BrowserModule,
    RouterModule.forRoot([
      { path: 'account', loadChildren: () => import('./account.module').then(m => m.AccountModule) },
    ]),
  ],
  bootstrap: [AppComponent],
})
export class AppModule {}
```

```text
On screen: Account page sees: nobody
```

The account page received a second, empty `SessionService`. Delete the `providers` line in
`AccountModule`:

```text
On screen: Account page sees: Asha
```

An **eagerly** loaded module has no injector of its own. Its providers merge into root; if two
provide the same token, the one imported last wins, and `AppModule` beats both.

### `forRoot`: give the app one service, give modules the components

A library module with both components and a service offers `forRoot()`. `AppModule` imports
`ToastModule.forRoot(config)` and gets the service; other modules import `ToastModule` and get only
the components. The full tested example is under "Configuring a library" in the Tokens chapter.

## 9. Hierarchical injectors: the nearest provider wins

### Two hierarchies

Angular has two connected families of injectors. **Element injectors** follow the HTML: a component
with `providers` has one. **Module injectors** follow how the app is loaded.

```text
Element injectors            Module injectors

<app-root>                   null injector      (throws "No provider")
  <app-admin>                  platform
    <child>                      root           AppModule and providedIn: 'root'
                                   lazy module  one for each lazy module
```

A component's request is searched in its own element, then each parent element, then the module
injector it belongs to, then root and platform. The first match wins.

This is the **DI hierarchy**: injectors arranged in a tree, where a child that has no provider
asks its parent. Here the same `RowComponent` is used in two places:

```typescript
// theme.ts
import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class Theme {
  name = 'light (from root)';
}
```

```typescript
// components.ts
import { Component } from '@angular/core';
import { Theme } from './theme';

@Component({
  selector: 'app-row',
  template: `<p>Row: {{ theme.name }}.</p>`,
})
export class RowComponent {
  constructor(readonly theme: Theme) {}
}

@Component({
  selector: 'app-orders',
  template: `<app-row></app-row>`,
  providers: [{ provide: Theme, useValue: { name: 'dark (from app-orders)' } }],
})
export class OrdersComponent {}
```

```typescript
// app.component.ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  template: `
    <app-orders></app-orders>
    <app-row></app-row>
  `,
})
export class AppComponent {}
```

```typescript
// app.module.ts
import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { AppComponent } from './app.component';
import { OrdersComponent, RowComponent } from './components';

@NgModule({
  declarations: [AppComponent, OrdersComponent, RowComponent],
  imports: [BrowserModule],
  bootstrap: [AppComponent],
})
export class AppModule {}
```

```text
On screen: Row: dark (from app-orders).
           Row: light (from root).
```

The row inside `app-orders` finds a provider on its parent and stops there. The row outside finds
nothing on any element, so the search moves to the root injector. Same class, different instance,
decided only by **where it sits**.

### The search only goes upward

The search goes **only upward**. Here an admin screen overrides the API address:

```typescript
// api.ts
import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ApiConfig {
  url = '/api';
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  constructor(readonly config: ApiConfig) {}
}
```

```typescript
// admin.component.ts
import { Component } from '@angular/core';
import { ApiConfig, ApiService } from './api';

@Component({
  selector: 'app-admin',
  template: `<p>Own config: {{ config.url }}. Service uses: {{ api.config.url }}.</p>`,
  providers: [{ provide: ApiConfig, useValue: { url: '/admin' } }],
})
export class AdminComponent {
  constructor(readonly config: ApiConfig, readonly api: ApiService) {}
}
```

```typescript
// app.module.ts
import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { AppComponent } from './app.component';
import { AdminComponent } from './admin.component';

@NgModule({
  declarations: [AppComponent, AdminComponent],
  imports: [BrowserModule],
  bootstrap: [AppComponent],
})
export class AppModule {}
```

```text
On screen: Own config: /admin. Service uses: /api.
```

The component sees the override. `ApiService` does not, because it was created by the root injector,
which cannot look down into a component. Create the service at the same level:

```typescript
providers: [ApiService, { provide: ApiConfig, useValue: { url: '/admin' } }],
```

```text
On screen: Own config: /admin. Service uses: /admin.
```

## 10. Resolution modifiers: `@Optional`, `@Self`, `@SkipSelf`, `@Host`

### `@Optional`: `null` instead of an error

```typescript
// analytics.service.ts
export abstract class AnalyticsService {
  abstract track(event: string): void;
}
```

```typescript
// orders.component.ts
import { Component, Optional } from '@angular/core';
import { AnalyticsService } from './analytics.service';

@Component({
  selector: 'app-orders',
  template: `<p>Analytics: {{ analytics ? 'on' : 'off' }}</p>`,
})
export class OrdersComponent {
  constructor(@Optional() readonly analytics: AnalyticsService | null) {
    analytics?.track('orders opened');
  }
}
```

```text
On screen: Analytics: off
```

Nothing provides `AnalyticsService`. Without `@Optional()` this would be a `NullInjectorError`.

### `@Self`: only my own injector

The parent provides `RowState`; the child insists on finding it on itself.

```typescript
// row-state.ts
import { Injectable } from '@angular/core';

@Injectable()
export class RowState {}
```

```typescript
// orders.component.ts
import { Component } from '@angular/core';
import { RowState } from './row-state';

@Component({
  selector: 'app-orders',
  template: `<app-child></app-child>`,
  providers: [RowState],
})
export class OrdersComponent {}
```

```typescript
// child.component.ts
import { Component, Optional, Self } from '@angular/core';
import { RowState } from './row-state';

@Component({
  selector: 'app-child',
  template: `<p>Child: {{ state ? 'found' : 'not found' }}.</p>`,
})
export class ChildComponent {
  constructor(@Self() @Optional() readonly state: RowState | null) {}
}
```

```text
On screen: Child: not found.
```

A common real use is a directive requiring `NgControl` on its own element.

### `@SkipSelf`: start at the parent

A tree node asks for its own class. Without `@SkipSelf` it would find itself.

```typescript
// tree-node.component.ts
import { Component, Optional, SkipSelf } from '@angular/core';

@Component({
  selector: 'app-tree-node',
  template: `<p>depth {{ depth }};</p> <ng-content></ng-content>`,
})
export class TreeNodeComponent {
  readonly depth: number;

  constructor(@Optional() @SkipSelf() parent: TreeNodeComponent | null) {
    this.depth = parent ? parent.depth + 1 : 0;
  }
}
```

```typescript
// app.component.ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  template: `
    <app-tree-node>
      <app-tree-node>
        <app-tree-node></app-tree-node>
      </app-tree-node>
    </app-tree-node>
  `,
})
export class AppComponent {}
```

```text
On screen: depth 0; depth 1; depth 2;
```

### `@Host`: stop at the host of this template

Use the `@Self` example, but change the child's `@Self()` to `@Host()` (and its import):

```text
On screen: Child: not found.
```

The parent has `providers: [RowState]` and the child still does not see it. Now change the parent to
`viewProviders: [RowState]`:

```text
On screen: Child: found.
```

`@Host` is often described as "look at the parent". That is not accurate.

## 11. `viewProviders`: hide a service from projected content

A component has **view children**, written in its own template, and **content children**, passed in
by whoever uses it and shown at `<ng-content>`. `providers` are visible to both. `viewProviders` are
visible only to its own template.

```typescript
// card-state.ts
import { Injectable } from '@angular/core';

@Injectable()
export class CardState {}
```

```typescript
// card.components.ts
import { Component, Optional } from '@angular/core';
import { CardState } from './card-state';

@Component({
  selector: 'app-card',
  template: `<app-card-header></app-card-header> <ng-content></ng-content>`,
  viewProviders: [CardState],
})
export class CardComponent {}

@Component({
  selector: 'app-card-header',
  template: `<p>Header (own template): {{ state ? 'found' : 'not found' }}.</p>`,
})
export class CardHeaderComponent {
  constructor(@Optional() readonly state: CardState | null) {}
}

@Component({
  selector: 'app-from-outside',
  template: `<p>Projected content: {{ state ? 'found' : 'not found' }}.</p>`,
})
export class FromOutsideComponent {
  constructor(@Optional() readonly state: CardState | null) {}
}
```

```typescript
// app.component.ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  template: `
    <app-card>
      <app-from-outside></app-from-outside>
    </app-card>
  `,
})
export class AppComponent {}
```

```typescript
// app.module.ts
import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { AppComponent } from './app.component';
import { CardComponent, CardHeaderComponent, FromOutsideComponent } from './card.components';

@NgModule({
  declarations: [AppComponent, CardComponent, CardHeaderComponent, FromOutsideComponent],
  imports: [BrowserModule],
  bootstrap: [AppComponent],
})
export class AppModule {}
```

```text
On screen: Header (own template): found.
           Projected content: not found.
```

Change `viewProviders` to `providers` and both say `found`. Use `viewProviders` in a library so that
outside content cannot reach internal services.

### Check yourself

<details>
<summary>A component overrides a config, but a root service still uses the old value. Fix?</summary>

Add the service to the component's <code>providers</code> too.

</details>

<details>
<summary>Three tabs overwrite each other's filters. What do you change?</summary>

Provide the filter store on the tab component.

</details>

<details>
<summary>Why does a tree node need <code>@SkipSelf</code>?</summary>

It asks for its own class, so it would otherwise find itself.

</details>

---

# Part D. Timing and traps

## 12. Injection context: where `inject()` works

`inject()` (14+) asks for a dependency without a constructor parameter. It works in plain functions
such as guards, and subclasses need not pass dependencies to `super()`.

```typescript
// orders.component.ts
import { Component, OnInit, inject } from '@angular/core';
import { LoggerService } from './logger.service';

@Component({
  selector: 'app-orders',
  template: `<h2>Orders</h2>`,
})
export class OrdersComponent implements OnInit {
  private readonly logger = inject(LoggerService);   // field initializer: allowed

  ngOnInit(): void {
    this.logger.log('Order screen opened');
  }
}
```

```text
[console] Order screen opened
```

The rule is *when* you call it. This is an **injection context**: field initializers, constructors
and factory functions. `ngOnInit`, click handlers and code after `await` are not.

```typescript
// orders.component.ts
import { Component, OnInit, inject } from '@angular/core';
import { LoggerService } from './logger.service';

@Component({
  selector: 'app-orders',
  template: `<h2>Orders</h2>`,
})
export class OrdersComponent implements OnInit {
  ngOnInit(): void {
    const logger = inject(LoggerService);   // too late
    logger.log('Order screen opened');
  }
}
```

```text
NG0203: inject() must be called from an injection context ...
```

The usual fix is the first version: keep it in a field. If you truly must inject later, supply an
injector:

```typescript
// orders.component.ts
import { Component, EnvironmentInjector, OnInit, inject, runInInjectionContext } from '@angular/core';
import { LoggerService } from './logger.service';

@Component({
  selector: 'app-orders',
  template: `<h2>Orders</h2>`,
})
export class OrdersComponent implements OnInit {
  private readonly injector = inject(EnvironmentInjector);

  ngOnInit(): void {
    runInInjectionContext(this.injector, () => {
      inject(LoggerService).log('Order screen opened');
    });
  }
}
```

```text
[console] Order screen opened
```

## 13. `APP_INITIALIZER`: load config before the app starts

To use one build in every environment, read the API address from a file at startup.
`APP_INITIALIZER` is a multi token whose functions run before the app is shown, and Angular waits
for any Promise or Observable they return.

```typescript
// config.service.ts
import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { delay, tap } from 'rxjs/operators';

@Injectable({ providedIn: 'root' })
export class ConfigService {
  apiUrl = '';

  load(): Observable<{ apiUrl: string }> {
    // in a real app: this.http.get('/assets/config.json')
    return of({ apiUrl: '/api/v2' }).pipe(
      delay(100),
      tap(config => {
        this.apiUrl = config.apiUrl;
        console.log('Config loaded');
      }),
    );
  }
}
```

```typescript
// orders.component.ts
import { Component } from '@angular/core';
import { ConfigService } from './config.service';

@Component({
  selector: 'app-orders',
  template: `<p>API: {{ config.apiUrl }}</p>`,
})
export class OrdersComponent {
  constructor(readonly config: ConfigService) {
    console.log(`Order screen created with ${config.apiUrl}`);
  }
}
```

```typescript
// app.module.ts
import { APP_INITIALIZER, NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { AppComponent } from './app.component';
import { ConfigService } from './config.service';
import { OrdersComponent } from './orders.component';

@NgModule({
  declarations: [AppComponent, OrdersComponent],
  imports: [BrowserModule],
  providers: [
    {
      provide: APP_INITIALIZER,
      useFactory: (config: ConfigService) => () => config.load(),
      deps: [ConfigService],
      multi: true,
    },
  ],
  bootstrap: [AppComponent],
})
export class AppModule {}
```

```text
Config loaded
Order screen created with /api/v2
```

The order of those two lines is the point: the screen was created only after loading finished. Note
the two arrows: the factory returns a *function*, which Angular calls. The user sees nothing until
it completes, and an error stops the app from starting, so decide on a fallback with `catchError`.

## 14. Circular dependencies: redesign, `forwardRef` won't help

Two services that need each other cannot both be created first.

```typescript
// services.ts
import { Injectable, inject } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly users: UserService = inject(UserService);
  greeting(): string { return 'Hello ' + this.users.name(); }
}

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly auth: AuthService = inject(AuthService);
  name(): string { return 'Asha'; }
}
```

```typescript
// orders.component.ts
import { Component } from '@angular/core';
import { AuthService } from './services';

@Component({
  selector: 'app-orders',
  template: `<p>{{ auth.greeting() }}</p>`,
})
export class OrdersComponent {
  constructor(readonly auth: AuthService) {}
}
```

```text
NG0200: Circular dependency in DI detected for _AuthService
```

Usually both need some smaller thing. Move it out, and neither needs the other:

```typescript
// services.ts
import { Injectable, inject } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class SessionStore {
  userName = 'Asha';
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly session = inject(SessionStore);
  greeting(): string { return 'Hello ' + this.session.userName; }
}

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly session = inject(SessionStore);
  name(): string { return this.session.userName; }
}
```

```text
On screen: Hello Asha
```

`forwardRef` solves a **different** problem: naming a class before it has been defined. The common
case is a form control registering itself in its own decorator:

```typescript
providers: [
  { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => RatingComponent), multi: true },
]
```

The full control belongs to the Reactive Forms chapter.

### Check yourself

<details>
<summary>You see NG0203 after adding an <code>await</code> in a method. Why?</summary>

<code>inject()</code> was called outside an injection context.

</details>

<details>
<summary>An interviewer asks you to fix a circular dependency with <code>forwardRef</code>. Your answer?</summary>

It will not help two constructors that need each other. Extract the shared part.

</details>

---

# Part E. Remember

## 15. Common DI errors: cause and fix

| What you see | Usual cause | Fix |
|---|---|---|
| `NullInjectorError: No provider for X` | nothing on the path provides it | `providedIn: 'root'` or a provider |
| Two screens disagree about shared data | a second instance | remove the extra provider |
| Widgets overwrite each other | state shared in root | provide on the component |
| An override has no effect | the reader was created higher up | provide the reader at the same level |
| `NG0200` | two services need each other | extract the shared part |
| `NG0203` | `inject()` called too late | move it to a field |

Angular DevTools shows the injector tree and which injector provides each service.

## 16. The same in latest Angular

Everything above still works. Since 19, components are standalone by default and providers go to
`bootstrapApplication`. A **route** can create its own injector (14.2+), which replaces using a lazy
module for scoping:

```typescript
// admin.store.ts
import { Injectable } from '@angular/core';

@Injectable()
export class AdminStore {
  title = 'Admin orders';
}
```

```typescript
// admin.component.ts
import { Component, inject } from '@angular/core';
import { AdminStore } from './admin.store';

@Component({
  standalone: true,
  template: `<p>{{ store.title }}</p>`,
})
export class AdminComponent {
  readonly store = inject(AdminStore);
}
```

```typescript
// app.routes.ts
import { Routes } from '@angular/router';
import { AdminStore } from './admin.store';

export const routes: Routes = [
  {
    path: 'admin',
    providers: [AdminStore],   // an injector for this route and its children
    loadComponent: () => import('./admin.component').then(m => m.AdminComponent),
  },
];
```

```typescript
// app.component.ts
import { Component, OnInit, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  template: `<router-outlet></router-outlet>`,
})
export class AppComponent implements OnInit {
  private readonly router = inject(Router);

  ngOnInit(): void {
    this.router.navigateByUrl('/admin');
  }
}
```

```typescript
// main.ts
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { AppComponent } from './app.component';
import { routes } from './app.routes';

bootstrapApplication(AppComponent, { providers: [provideRouter(routes)] });
```

```text
On screen: Admin orders
```

The next three need newer versions than I tested with.

**`provideAppInitializer` (19)** replaces the deprecated `APP_INITIALIZER`:

```typescript
provideAppInitializer(() => inject(ConfigService).load())
```

**`@Service` (22)** is short for a root injectable, and allows only `inject()`:

```typescript
@Service()
export class OrderService {
  private readonly logger = inject(LoggerService);
}
```

**`injectAsync` (22)** loads a root service's code when first needed:

```typescript
private readonly reports = injectAsync(() =>
  import('./report.service').then(m => m.ReportService));
```

To convert constructor injection, there is `ng generate @angular/core:inject`. There is no urgency.
