# Interview Questions: Dependency Injection (DI)

### 1. The Basics: What is Dependency Injection (DI) in Angular, and what are its primary benefits?
**Star Answer**: Dependency Injection is a core design pattern in Angular where a class receives its dependencies from an external source rather than creating them itself. Angular's DI framework automatically creates, manages, and provides these dependencies when they are declared in a component or service's constructor.

**Primary Benefits**:
-   **Modularity & Decoupling**: Components/services don't need to know how to create their dependencies, making them independent and focused on their own responsibilities.
-   **Testability**: Easier to unit test components by swapping real service implementations with mock versions during testing.
-   **Maintainability**: Changes to a dependency (e.g., switching an API client) only require modifying the provider, not every consumer.
-   **Reusability**: Services can be easily reused across different parts of the application.

### 2. The Comparison: Explain the difference in providing a service using `providedIn: 'root'` versus declaring it in a specific `@NgModule`'s `providers` array.
**Star Answer**:
-   **`providedIn: 'root'`**:
    *   **Scope**: Makes the service a **singleton** across the entire application. There will only ever be one instance of this service.
    *   **Tree-shaking**: This is the modern and preferred way. If the service is not actually used anywhere in the application, it will be automatically removed (tree-shaken) from the final build, reducing bundle size.
    *   **Recommendation**: Use this for all application-wide singletons.
-   **`@NgModule({ providers: [MyService] })`**:
    *   **Scope**:
        *   If the `NgModule` is **eagerly loaded**, the service becomes an application-wide singleton.
        *   If the `NgModule` is **lazy-loaded**, the service becomes a singleton *within that lazy-loaded module's injector*. If the lazy module is loaded multiple times (e.g., through different routes or if it's imported by multiple lazy modules), new instances of the service can be created, leading to non-singleton behavior.
    *   **Tree-shaking**: Services provided this way in a lazy module will be bundled with that module. However, if the module is eagerly loaded and the service isn't used, it won't be tree-shaken as effectively as `providedIn: 'root'`.
    *   **Recommendation**: Avoid this for application-wide singletons. It can be used for services specifically scoped to an `NgModule` if you understand the implications of lazy loading.

### 3. The Scenario: "You need to share a global configuration object (e.g., API keys, feature flags) throughout your Angular application. How would you provide and inject this configuration using Angular's DI system?"
**Star Answer**: I would use an **`InjectionToken`** to provide and inject a global configuration object.

**Steps**:
1.  **Define Interface**: Create a TypeScript interface for the configuration object (e.g., `AppConfig`).
2.  **Create `InjectionToken`**: Instantiate `new InjectionToken<AppConfig>('APP_CONFIG')` to create a unique token.
3.  **Provide Value**: In the root of the application (e.g., `main.ts` for standalone, or `AppModule`'s `providers`), use the `InjectionToken` with `useValue` to provide the actual configuration object.
    ```typescript
    // app.config.ts
    import { InjectionToken } from '@angular/core';
    export interface AppConfig { apiUrl: string; debugMode: boolean; }
    export const APP_CONFIG = new InjectionToken<AppConfig>('app.config');
    ```
    ```typescript
    // main.ts (or app.module.ts)
    import { APP_CONFIG } from './app.config';
    // ...
    providers: [
      // ... other providers
      { provide: APP_CONFIG, useValue: { apiUrl: 'https://api.myapp.com', debugMode: true } }
    ]
    ```
4.  **Inject**: In any component or service, inject the configuration using the `@Inject()` decorator with the `InjectionToken`.
    ```typescript
    import { Component, Inject } from '@angular/core';
    import { APP_CONFIG, AppConfig } from './app.config';

    @Component({ /* ... */ })
    export class MyComponent {
      constructor(@Inject(APP_CONFIG) private config: AppConfig) {
        console.log('API URL:', this.config.apiUrl);
      }
    }
    ```
This approach is robust because `InjectionToken` is type-safe, prevents naming collisions, and allows non-class values to be injected.

### 4. The Senior/Architect: Explain the concept of "hierarchical injectors" in Angular. How do decorators like `@Self()`, `@Host()`, `@SkipSelf()`, and `@Optional()` allow you to control the dependency lookup behavior?
**Star Answer**: Angular's DI system is hierarchical, meaning every component has its own injector, forming a tree that mirrors the component tree. When a component requests a dependency, Angular starts looking for a provider in its *own* injector, then its parent's injector, and so on, up to the root injector. The first provider found is used.

**Host Decorators** allow fine-grained control over this lookup behavior:
-   **`@Self()`**: Constrains the lookup to the *current component's own injector*. If the provider is not found at this level, an error is thrown. Use when you absolutely need an instance unique to this component.
-   **`@Host()`**: Limits the lookup to the *current component's injector and up to its host component's injector*, but not above the host. The host component is the one that *owns* the view where the current component is declared. Useful for communication between a component and its direct host.
-   **`@SkipSelf()`**: Instructs Angular to *skip the current component's own injector* and start searching for the provider from its parent's injector upwards. Useful when you want to ensure you get a shared instance from an ancestor, even if the current component also provides the same dependency.
-   **`@Optional()`**: If a provider for the dependency is not found anywhere in the hierarchy, Angular injects `null` instead of throwing an error. This is crucial for making dependencies optional, providing graceful fallback mechanisms.

These decorators are powerful tools for managing service lifecycles and ensuring components receive the correct instance of a service in complex scenarios.

### 5. The Senior/Architect: You have two services, `ServiceA` and `ServiceB`. `ServiceA` needs `ServiceB`, and `ServiceB` needs `ServiceA`. How do you resolve this circular dependency in Angular DI, and what are the implications?
**Star Answer**: This is a circular dependency. Angular's DI system can't resolve this directly because it gets stuck in an infinite loop trying to instantiate one before the other. The solution is to use **`forwardRef()`**.

```typescript
import { Injectable, forwardRef, Inject } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ServiceA {
  constructor(@Inject(forwardRef(() => ServiceB)) private serviceB: ServiceB) { }
  doA(): void { console.log('Service A calls B:', this.serviceB.doB()); }
}

@Injectable({ providedIn: 'root' })
export class ServiceB {
  constructor(@Inject(forwardRef(() => ServiceA)) private serviceA: ServiceA) { }
  doB(): void { console.log('Service B calls A:', this.serviceA.doA()); }
}
```
**`forwardRef()`** allows you to refer to classes that are not yet defined. It provides a way to create a reference to a dependency that Angular can resolve later, once all classes are fully defined.

**Implications**: While `forwardRef()` solves the technical problem, a circular dependency often indicates a **design smell**. It suggests that the two services might be too tightly coupled or that their responsibilities are not clearly separated.
-   **Maintainability**: Makes the code harder to reason about and modify.
-   **Testability**: Can complicate unit testing as both services need to be mocked for each other.
-   **Debugging**: Can be harder to trace execution flow.
Ideally, you should refactor to remove the circular dependency by:
-   Introducing a third service that orchestrates communication.
-   Re-evaluating responsibilities to reduce coupling.
-   Using Observables to communicate between services without direct synchronous references.
While `forwardRef()` is a tool to *fix* the technical issue, it's a flag that the underlying design might benefit from reconsideration.
