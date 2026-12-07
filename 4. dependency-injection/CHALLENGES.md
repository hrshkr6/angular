# Machine Coding Challenges: Dependency Injection

## Level 1: Centralized Logging (Junior)
**Goal**: Create and inject a logging service across multiple components.
- **Task**: Build an Angular application where different components can log messages to a central `LoggerService`.
- **Requirement**:
  - Create a `LoggerService` with `log(message: string)` and `error(message: string)` methods. This service should be a singleton across the entire application.
  - Create `AppComponent`, `LoginComponent`, and `ProductListComponent` (all standalone).
  - Inject the `LoggerService` into each of these components.
  - `AppComponent` should log an initialization message.
  - `LoginComponent` should have a button that, when clicked, logs a "User logged in" message.
  - `ProductListComponent` should log an error message (e.g., "Failed to load products") when a button is clicked.
  - Observe the console to verify that all components use the *same instance* of the `LoggerService`.

## Level 2: Feature-Specific Configuration (Mid)
**Goal**: Provide different configurations for a service based on its usage context using Injection Tokens and hierarchical injectors.
- **Task**: Develop a feature (`AdminModule` or `AdminComponent` for standalone) that requires a specific API endpoint for an `ApiService`, while the rest of the application uses a default endpoint.
- **Requirement**:
  - Define an `InjectionToken` called `API_URL` to provide the API endpoint string.
  - Create an `ApiService` that injects this `API_URL` to construct its request URLs.
  - In your `main.ts` (or `app.config.ts`), provide a default `API_URL` for the entire application (e.g., `https://api.myapp.com/v1`).
  - Create a standalone `AdminDashboardComponent`. In its `@Component.providers` array, override the `API_URL` token to provide an `admin` specific endpoint (e.g., `https://api.myapp.com/admin/v1`).
  - Inject `ApiService` into `AppComponent` and `AdminDashboardComponent`.
  - Add buttons in both components to call a method on `ApiService` (e.g., `getProducts()`) that logs the API URL it's using.
  - Verify that `AppComponent` uses the default API URL, while `AdminDashboardComponent` uses its specific admin URL.

## Level 3: Dynamic Service Provisioning & Host Decorators (Senior/Architect)
**Goal**: Control service instance creation and lookup behavior using advanced DI techniques.
- **Task**: Implement a system where a `UserPreferencesService` can be provided either globally or locally, and a child component strictly consumes its *own* local instance.
- **Requirement**:
  - Create a `UserPreferencesService` (which could store user settings like theme, language). It should expose a `getPreference()` method.
  - Create a `ParentComponent` and a `ChildComponent` (both standalone).
  - **Scenario A: Global Service**: In `main.ts` (or `app.config.ts`), provide `UserPreferencesService` globally. Inject it into `ParentComponent` and `ChildComponent`. Both should log the same instance ID.
  - **Scenario B: Local Override**:
    *   Modify `ParentComponent` to provide `UserPreferencesService` in its `@Component.providers`. This should create a new instance for `ParentComponent` and its children.
    *   In `ChildComponent`, inject `UserPreferencesService` using the **`@Self()`** decorator.
    *   Observe: `ParentComponent` should get its own instance. `ChildComponent` should *not* get the instance from `ParentComponent`'s providers, but rather look for its own, or fail if not provided locally. (This might require providing `UserPreferencesService` within `ChildComponent`'s own `providers` array if you want it to succeed).
  - **Scenario C: Skip Self**:
    *   Now, in `ChildComponent`, inject `UserPreferencesService` using the **`@SkipSelf()`** decorator.
    *   Observe: `ChildComponent` should now successfully get the instance provided by `ParentComponent` (it skipped its own injector).
  - Add logic to the service (e.g., a `Math.random()` generated ID in the constructor) to clearly distinguish between different service instances.
  - Explain the observed behavior for each scenario in comments or a separate markdown file.
