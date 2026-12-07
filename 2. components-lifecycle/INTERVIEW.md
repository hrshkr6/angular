# Interview Questions: Components and Lifecycle

### 1. The Basics: Explain the purpose of `ngOnInit` and `ngOnDestroy` lifecycle hooks. When are they called, and what are their typical use cases?
**Star Answer**:
-   **`ngOnInit()`**:
    *   **Purpose**: To perform initialization logic for the component.
    *   **When Called**: Once, after Angular has initialized all data-bound input properties (`@Input()`) and has set up the component's bindings. It's called after `ngOnChanges` (if inputs are present) and before `ngDoCheck`.
    *   **Use Cases**:
        *   Performing initial data fetching from a service (e.g., calling an API).
        *   Setting up component-specific configurations.
        *   Initializing complex data structures.
        *   It's generally the preferred place for most component setup logic, as inputs are guaranteed to be available.
-   **`ngOnDestroy()`**:
    *   **Purpose**: To perform cleanup logic before Angular destroys the component.
    *   **When Called**: Just before Angular destroys the component and frees up its memory.
    *   **Use Cases**:
        *   **Unsubscribing from Observables**: Crucial to prevent memory leaks, especially for long-lived subscriptions. Modern Angular offers `takeUntilDestroyed()` as a cleaner alternative.
        *   Detaching event listeners (e.g., `window.addEventListener`).
        *   Clearing timers (e.g., `clearInterval`, `clearTimeout`).
        *   Releasing any other resources allocated by the component to ensure efficient memory management.

### 2. The Comparison: Compare and contrast `@ViewChild()` and `@ContentChild()` in Angular. Provide a scenario where each would be appropriate.
**Star Answer**: Both `@ViewChild()` and `@ContentChild()` are decorators used to query for elements within a component's template, but they target different areas:

-   **`@ViewChild()`**:
    *   **Purpose**: Queries elements that are part of the component's *own view* (i.e., defined in its template or templates of its child components).
    *   **When Available**: The element becomes available in the `ngAfterViewInit()` lifecycle hook.
    *   **Scenario**: A parent component (`FormComponent`) needs to get a reference to an input element (`<input #myInput>`) declared directly in its template to set focus or read its native value. Or, a parent needs to call a method on a child component (`<app-child-editor>`) that it directly embeds in its template.

-   **`@ContentChild()`**:
    *   **Purpose**: Queries elements that are *projected* into the component's view from an external source (i.e., passed through `<ng-content>`).
    *   **When Available**: The element becomes available in the `ngAfterContentInit()` lifecycle hook.
    *   **Scenario**: A reusable `CardComponent` wants to access a specific header element (`<h1 header>My Title</h1>`) that was projected into its `<ng-content select="[header]">` slot. This allows the `CardComponent` to potentially manipulate the projected header (e.g., add a specific CSS class).

### 3. The Scenario: "A parent component needs to pass a complex data object to a child component, and the child component needs to notify the parent when a specific action occurs on that data. How would you implement this using Angular's communication patterns?"
**Star Answer**:
-   **Parent to Child (Complex Data)**: I would use **`@Input()`** to pass the complex data object from the parent to the child. The parent would bind its property to the child's input.
    ```typescript
    // parent.component.ts
    @Component({ /* ... */ })
    export class ParentComponent {
      userData = { id: 1, name: 'Alice', email: 'alice@example.com' };
    }
    // parent.component.html
    <app-child-user-profile [user]="userData"></app-child-user-profile>
    ```
    ```typescript
    // child-user-profile.component.ts
    @Component({ /* ... */ })
    export class ChildUserProfileComponent {
      @Input() user!: { id: number, name: string, email: string };
    }
    ```
-   **Child to Parent (Action Notification)**: I would use **`@Output()` with `EventEmitter`** for the child to notify the parent about an action. The child would emit an event, and the parent would subscribe to this event.
    ```typescript
    // child-user-profile.component.ts
    @Component({ /* ... */ })
    export class ChildUserProfileComponent {
      @Input() user!: { id: number, name: string, email: string };
      @Output() userUpdated = new EventEmitter<{ id: number, name: string }>();

      onSaveClick(): void {
        // Perform update logic, then emit to parent
        this.userUpdated.emit({ id: this.user.id, name: this.user.name });
      }
    }
    ```
    ```typescript
    // parent.component.html
    <app-child-user-profile [user]="userData" (userUpdated)="handleUserUpdate($event)"></app-child-user-profile>
    ```
    ```typescript
    // parent.component.ts
    @Component({ /* ... */ })
    export class ParentComponent {
      userData = { id: 1, name: 'Alice', email: 'alice@example.com' };
      handleUserUpdate(updatedUser: { id: number, name: string }): void {
        console.log('Parent received update for user:', updatedUser);
        // Parent can then update its own state or call a service
      }
    }
    ```
This pattern ensures a clear, unidirectional data flow, making the application predictable and easier to debug.

### 4. The Senior/Architect: Explain `ExpressionChangedAfterItHasBeenCheckedError`. Why does it occur, and what are common strategies to resolve it?
**Star Answer**: This error, `ExpressionChangedAfterItHasBeenCheckedError`, occurs when an Angular component's template expression (the data displayed in the view) has a different value *after* Angular has completed a change detection cycle for that component. Angular runs change detection to update the view, then it runs another check to ensure no values have changed *during* the update. If a value *has* changed, it means the view is inconsistent, and Angular throws this error to prevent unexpected behavior and infinite loops.

**Why it occurs**:
-   **Unidirectional Data Flow Violation**: Most commonly, a component updates a value that is then displayed in its own template, or a child component's input, during the same change detection cycle. Angular detects this "change after check."
-   **`@ViewChild` / `@ContentChild` in wrong lifecycle hooks**: Accessing `ViewChild` or `ContentChild` in `ngOnInit` (they are not yet available) and then causing a change. They should be accessed in `ngAfterViewInit` and `ngAfterContentInit`, respectively.
-   **Modifying parent data from child**: A child component unintentionally modifies data that is also being displayed by its parent during the same cycle.

**Common Strategies to Resolve It**:
1.  **Defer the Change**: Use `setTimeout(..., 0)` or `Promise.resolve().then(...)` to defer the change to the next JavaScript event loop turn, effectively moving it to a new change detection cycle.
    ```typescript
    // Instead of:
    // this.myValue = newValue;
    // Use:
    // setTimeout(() => { this.myValue = newValue; }, 0);
    ```
2.  **Use `ChangeDetectorRef`**:
    *   **`detectChanges()`**: Forces an immediate change detection cycle for the component and its descendants. Use after making a change that you know needs to be reflected immediately.
    *   **`markForCheck()`**: Marks the component for check. Useful for `OnPush` components when an input hasn't changed by reference, but an internal mutable property has.
3.  **Ensure Unidirectional Flow**: Strictly adhere to `@Input` (parent to child) and `@Output` (child to parent). If a child needs to affect its parent's input, it should `emit` an event, and the parent should update its *own* state.
4.  **Immutability**: For `OnPush` components, always pass new object/array references to `@Input`s instead of mutating existing ones.

### 5. The Senior/Architect: When would you use dynamic component loading (e.g., using `ViewContainerRef.createComponent()`), and what are the advantages and considerations?
**Star Answer**: Dynamic component loading is used when you need to instantiate components programmatically at runtime, rather than declaring them statically in a template. This is common for scenarios where the exact components to load are unknown at compile time or depend on user interaction/data.

**Use Cases**:
-   **Modal Dialogs/Popups**: Creating alerts, confirmations, or complex modals on demand.
-   **Dynamic Forms/Dashboards**: Building forms or dashboards where the structure is determined by configuration data fetched from a backend.
-   **Plugin Architectures**: Allowing users to load custom plugins or widgets into the application.
-   **Ad-hoc UI elements**: Generating UI elements that need to appear or disappear based on complex logic.

**Advantages**:
-   **Flexibility**: Highly dynamic UI generation based on runtime conditions.
-   **Performance**: Only load and render components when they are actually needed, reducing initial bundle size and improving startup time.
-   **Resource Management**: Components can be created and destroyed precisely when required, optimizing memory usage.

**Considerations**:
-   **Complexity**: Adds a layer of complexity compared to static components.
-   **Type Safety**: Requires careful type handling, especially when passing data (`@Input`) or listening for events (`@Output`) on dynamically created components.
-   **Change Detection**: Ensuring that dynamically created components participate correctly in Angular's change detection cycle.
-   **Lifecycle Management**: Developers are responsible for explicitly destroying dynamically created components using `componentRef.destroy()` to prevent memory leaks, as Angular won't automatically clean them up if they're not part of a static template.
-   **Dependencies**: Ensuring that all necessary providers for the dynamically created component are available in its injector context.

In modern Angular (v14+), `ViewContainerRef.createComponent()` simplifies this process compared to the older `ComponentFactoryResolver` approach.
