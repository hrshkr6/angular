# Dependency Injection (DI) in Angular (v17+)

## Core Concept
Dependency Injection (DI) is a fundamental design pattern that plays a central role in Angular's architecture. It's a way to provide (or "inject") instances of classes (dependencies) into other classes (dependents) rather than having the dependent create the dependency itself.

**Why DI?**
-   **Modularity**: Decouples classes, making them independent of how their dependencies are created.
-   **Testability**: Easier to mock and substitute dependencies during testing.
-   **Maintainability**: Easier to change dependencies without modifying the dependent class.
-   **Reusability**: Dependencies can be reused across multiple parts of the application.

In Angular, the DI system automatically creates, manages, and provides dependencies when requested.

### 1. The Core Principles of Angular DI: Injectors, Providers, and Dependencies

#### a. Injector
The **Injector** is the mechanism that creates and stores instances of dependencies. When a component or service declares a dependency, Angular's injector looks up how to create that dependency and provides an instance.
-   Angular maintains a **hierarchical tree of injectors**, allowing for different scopes of services.

#### b. Provider
A **Provider** is an instruction to the injector on *how* to create a dependency. It maps a token (usually a class type) to a recipe for creating the dependency's value. Providers are configured at different levels of the injector hierarchy.

##### Common Provider Configurations:
*   **`useClass`**: Creates and provides an instance of a specified class.
    ```typescript
    // app.module.ts (or @Component.providers)
    providers: [
      { provide: LoggerService, useClass: BetterLoggerService } // When LoggerService is requested, provide BetterLoggerService
    ]
    ```
*   **`useValue`**: Provides a static value (object, string, boolean).
    ```typescript
    import { InjectionToken } from '@angular/core';

    export const APP_CONFIG = new InjectionToken<AppConfig>('app.config');

    // app.module.ts (or @Component.providers)
    providers: [
      { provide: APP_CONFIG, useValue: { apiEndpoint: '/api', version: '1.0' } }
    ]
    ```
*   **`useFactory`**: Provides a value by calling a factory function. Useful for complex creation logic or dependencies that depend on other injected services at runtime.
    ```typescript
    export function loggerFactory(config: AppConfig) {
      return new LoggerService(config.apiEndpoint); // LoggerService might depend on config
    }

    // app.module.ts (or @Component.providers)
    providers: [
      { provide: LoggerService, useFactory: loggerFactory, deps: [APP_CONFIG] } // deps specifies other dependencies for the factory
    ]
    ```
*   **`useExisting`**: Creates an alias for an existing token. Useful when one service should be injectable via multiple tokens.
    ```typescript
    // app.module.ts (or @Component.providers)
    providers: [
      BetterLoggerService, // Provide the actual service
      { provide: LoggerService, useExisting: BetterLoggerService } // Alias: requests for LoggerService get BetterLoggerService
    ]
    ```

#### c. Dependency
A **Dependency** is a class (e.g., a Service) or a configuration value that another class needs to perform its function.

### 2. Hierarchical Injectors: Scoping Providers

Angular's DI system is hierarchical, meaning there's a tree of injectors, one for each component in the component tree. This allows you to provide services at different levels, affecting their visibility and lifetime.

#### Injector Tree Levels:

*   **`null` Injector (Platform Level)**:
    *   The highest-level injector. This is where services provided with `providedIn: 'platform'` reside. They are singletons across *all* Angular applications running on the same page.
    *   Example: `provideRouter` (from `@angular/router`) uses this level.

*   **`Root` Injector (`providedIn: 'root'`)**:
    *   The application-level singleton. Services provided here are available globally across the entire application and are tree-shakable. This is the **preferred way** to provide application-wide singletons.
    ```typescript
    @Injectable({
      providedIn: 'root' // Singleton across the entire application
    })
    export class UserService { /* ... */ }
    ```

*   **`NgModule` Injectors (`@NgModule.providers`)**:
    *   Historically, services could be provided in an `NgModule`'s `providers` array. These services become singletons for that module's injector. If the module is eagerly loaded, the service is a singleton for the app. If the module is lazy-loaded, the service is a singleton *for that lazy module's injector*.
    *   **Caution**: Providing a service in a lazy-loaded `NgModule`'s `providers` can lead to multiple instances if the module is loaded multiple times (e.g., via different routes or `loadChildren` in a pre-standalone app). For true singletons, `providedIn: 'root'` is safer.
    ```typescript
    @NgModule({
      providers: [LoggerService] // LoggerService instance created when AppModule is loaded
    })
    export class AppModule { /* ... */ }
    ```

*   **`Component` Injectors (`@Component.providers`)**:
    *   Services provided here are local to that component instance and its children. A new instance of the service is created for each new instance of the component.
    *   **Use Case**: When you need a fresh, isolated instance of a service for each component (e.g., a form state service that should not be shared).
    ```typescript
    @Component({
      selector: 'app-isolated-counter',
      template: `...`,
      providers: [CounterService] // New instance of CounterService per IsolatedCounterComponent
    })
    export class IsolatedCounterComponent { /* ... */ }
    ```

### 3. Services: Creating and Injecting

#### a. Creating a Service (`@Injectable()`)
A service is a plain TypeScript class that typically contains business logic, data fetching, or shared utility functions. The `@Injectable()` decorator makes a class eligible for injection and indicates that it *might* have its own dependencies.

```typescript
// logger.service.ts
import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root' // This service will be a singleton available globally
})
export class LoggerService {
  log(message: string): void {
    console.log(`[LOG] ${message}`);
  }

  error(message: string): void {
    console.error(`[ERROR] ${message}`);
  }
}
```

#### b. Injecting a Service (Constructor Injection)
The most common way to get a service instance is by declaring it as a parameter in the constructor of the class that needs it. Angular's DI system automatically resolves and provides the instance.

```typescript
// app.component.ts
import { Component } from '@angular/core';
import { LoggerService } from './logger.service';

@Component({
  selector: 'app-root',
  standalone: true,
  template: `
    <h1>Dependency Injection Example</h1>
    <button (click)="logMessage()">Log a Message</button>
  `
})
export class AppComponent {
  constructor(private logger: LoggerService) { // LoggerService is injected here
    this.logger.log('AppComponent initialized.');
  }

  logMessage(): void {
    this.logger.log('Button clicked from AppComponent!');
  }
}
```

### 4. Use Cases for Dependency Injection

*   **Sharing Data**: A service can hold data that needs to be shared and synchronized across multiple components.
    ```typescript
    // data.service.ts
    import { Injectable } from '@angular/core';
    import { BehaviorSubject, Observable } from 'rxjs';

    @Injectable({ providedIn: 'root' })
    export class DataService {
      private _currentMessage = new BehaviorSubject<string>('Initial Message');
      readonly currentMessage$: Observable<string> = this._currentMessage.asObservable();

      updateMessage(newMessage: string): void {
        this._currentMessage.next(newMessage);
      }
    }
    ```
    ```typescript
    // component-a.ts
    constructor(private dataService: DataService) {
      this.dataService.currentMessage$.subscribe(msg => console.log('Comp A:', msg));
    }
    update(): void { this.dataService.updateMessage('Message from A'); }
    ```
*   **HTTP Requests**: Encapsulating API communication logic in a service.
    ```typescript
    // user.service.ts
    import { Injectable } from '@angular/core';
    import { HttpClient } from '@angular/common/http';
    import { Observable } from 'rxjs';

    interface User { id: number; name: string; }

    @Injectable({ providedIn: 'root' })
    export class UserService {
      private apiUrl = 'https://api.example.com/users';

      constructor(private http: HttpClient) { } // HttpClient is injected

      getUsers(): Observable<User[]> {
        return this.http.get<User[]>(this.apiUrl);
      }
    }
    ```
*   **Logging**: Centralizing logging logic in a service, allowing easy switching of logging implementations.
    *(See `LoggerService` example above)*

### 5. Advanced DI Patterns

#### a. Injection Tokens (`InjectionToken`)
Used to provide dependencies that are not classes. This is common for configuration objects, strings, numbers, or functions.

```typescript
// app.config.ts
import { InjectionToken } from '@angular/core';

export interface AppConfig {
  apiUrl: string;
  debugMode: boolean;
}

export const APP_CONFIG = new InjectionToken<AppConfig>('app.config'); // Create the token
```
```typescript
// main.ts (bootstrap for standalone app) or app.module.ts
import { bootstrapApplication } from '@angular/platform-browser';
import { provideHttpClient } from '@angular/common/http';
import { AppComponent } from './app.component';
import { APP_CONFIG } from './app.config';

bootstrapApplication(AppComponent, {
  providers: [
    provideHttpClient(),
    {
      provide: APP_CONFIG, // Provide the token
      useValue: { apiUrl: 'https://api.myapp.com', debugMode: true } // Provide its value
    }
  ]
}).catch(err => console.error(err));
```
```typescript
// data.service.ts
import { Injectable, Inject } from '@angular/core';
import { APP_CONFIG, AppConfig } from './app.config';

@Injectable({ providedIn: 'root' })
export class DataService {
  constructor(@Inject(APP_CONFIG) private config: AppConfig) { // Inject using the token
    console.log('API URL:', this.config.apiUrl);
  }
}
```

#### b. `forwardRef()`
Used to resolve circular dependencies that can occur when two classes (or a class and its provider) refer to each other. Angular needs `forwardRef()` to obtain the reference to the class after it has been defined.

```typescript
import { Injectable, forwardRef, Inject } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ServiceA {
  constructor(@Inject(forwardRef(() => ServiceB))) { // Resolves circular dependency
    // this.serviceB.doSomething();
  }
  doSomethingA() { console.log('Service A doing something'); }
}

@Injectable({ providedIn: 'root' })
export class ServiceB {
  constructor(@Inject(forwardRef(() => ServiceA))) {
    // this.serviceA.doSomethingA();
  }
  doSomethingB() { console.log('Service B doing something'); }
}
```

#### c. `@Optional()`
Marks a dependency as optional. If the injector cannot find a provider for the dependency, it will inject `null` instead of throwing an error.

```typescript
import { Injectable, Optional } from '@angular/core';

export abstract class AnalyticsService {
  abstract trackEvent(eventName: string, eventData: any): void;
}

@Injectable({ providedIn: 'root' })
export class AppService {
  constructor(@Optional() private analytics: AnalyticsService) { // AnalyticsService is optional
    if (this.analytics) {
      this.analytics.trackEvent('AppInitialized', { time: Date.now() });
    } else {
      console.warn('AnalyticsService not provided.');
    }
  }
}
```

#### d. Host Decorators (`@Self`, `@Host`, `@SkipSelf`)
These decorators modify the injector lookup strategy when used with `@Inject()`. They allow fine-grained control over which injector in the hierarchy Angular should use to resolve a dependency.

*   **`@Self()`**: Instructs Angular to look for the provider only in the *current component's own injector*. If not found there, it won't look further up the hierarchy.
    ```typescript
    // my-component.ts
    @Component({
      providers: [MyService] // Provides MyService at this component level
    })
    export class MyComponent {
      constructor(@Self() private myService: MyService) { /* ... */ } // Injects *this* component's MyService
    }

    // child-component.ts (will fail to find MyService if not provided at its level or above with @Self)
    export class ChildComponent {
      constructor(@Self() private myService: MyService) { /* ... */ } // Will only look in ChildComponent's own injector
    }
    ```
*   **`@Host()`**: Instructs Angular to look for the provider in the *current component's injector and up to its host component's injector*, but not beyond the host. The host is the component that *owns* the view where the current component is declared.
    ```typescript
    // my-host-component.ts
    @Component({
      providers: [MyService] // Provides MyService at host level
    })
    export class MyHostComponent { /* ... */ }

    // my-child-component.ts
    export class MyChildComponent {
      constructor(@Host() private myService: MyService) { /* ... */ } // Finds MyService in MyHostComponent's injector
    }
    ```
*   **`@SkipSelf()`**: Instructs Angular to *skip the current component's own injector* and start looking for the provider from its parent up the hierarchy. Useful for ensuring a component receives a shared instance from an ancestor rather than providing its own.
    ```typescript
    // my-component.ts
    @Component({
      providers: [{ provide: SomeService, useValue: 'Local Instance' }]
    })
    export class MyComponent {
      constructor(
        private someService: SomeService, // Gets 'Local Instance'
        @SkipSelf() private parentService: SomeService // Gets instance from parent or further up
      ) { /* ... */ }
    }
    ```

#### e. `EnvironmentProviders` (Angular 17+)
A type of provider that can be used directly in the `providers` array of `bootstrapApplication` or `provideRouter` to configure global services or features, often bundling multiple related providers.

```typescript
// app.config.ts
import { ApplicationConfig, importProvidersFrom } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { provideHttpClient } from '@angular/common/http';
import { APP_CONFIG } from './app.config.token'; // Your InjectionToken
import { LoggerService } from './logger.service';

const appConfig: AppConfig = {
  apiUrl: 'https://api.example.com',
  debugMode: true,
};

export const appProviders: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideHttpClient(), // Example EnvironmentProvider
    LoggerService,       // Simple injectable service
    { provide: APP_CONFIG, useValue: appConfig }, // Using InjectionToken
    // Other EnvironmentProviders from modules can be imported
    // importProvidersFrom(SomeModule)
  ]
};
```
*(Used in `bootstrapApplication(AppComponent, appProviders)`)*

---

## The "Industry" Way
-   **`providedIn: 'root'` is the Default**: For most services that need to be singletons across the application, use `providedIn: 'root'`. This makes them tree-shakable.
-   **Local Scope for State**: Use `@Component.providers` when a component (and its children) needs its own isolated instance of a service (e.g., for form state, or a temporary session).
-   **Injection Tokens for Configuration**: Prefer `InjectionToken` for configuration values (API URLs, feature flags) or non-class dependencies, making them easily swappable.
-   **Use CLI for Generation**: Let `ng generate service` handle the boilerplate, it typically defaults to `providedIn: 'root'`.
-   **`@Optional()` for Flexibility**: Use `@Optional()` when a service might not always be available (e.g., analytics in different environments).
-   **Hierarchical Injectors for Overriding**: Leverage the hierarchy to provide different implementations of a service in specific sub-trees (e.g., a mock API service for a specific test component).
-   **Environment Providers for App Setup**: Use `EnvironmentProviders` (via `provide...` functions) in `bootstrapApplication` for global setup, ensuring clear configuration.

---

## Common Pitfalls
-   **Multiple Service Instances**: Providing a service in a lazy-loaded `NgModule`'s `providers` array can lead to multiple instances if the module is loaded multiple times. `providedIn: 'root'` or providing at the component level are safer.
-   **Circular Dependencies**: If Service A depends on B, and B depends on A, it can cause runtime errors. `forwardRef()` is the solution, but often indicates a design smell.
-   **Not Unsubscribing from Subscriptions in Services**: While services don't have lifecycle hooks like `ngOnDestroy`, long-lived services with subscriptions need manual cleanup or `takeUntilDestroyed` (Angular 16+ in injectable services using `DestroyRef`).
-   **Over-use of `useValue`**: While convenient for simple config, complex objects might be better handled by `useFactory` for testability or `useClass` if they have dependencies.
-   **Ignoring `@Optional()`**: If a dependency isn't guaranteed to be present and you don't use `@Optional()`, the application will crash if the provider is missing.
-   **Misunderstanding Injector Lookup**: Incorrect use of `@Self`, `@Host`, `@SkipSelf` can lead to unexpected service instances or runtime errors.
