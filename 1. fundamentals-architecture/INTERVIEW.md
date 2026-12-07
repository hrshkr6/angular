# Interview Questions: Angular Fundamentals and Architecture

### 1. The Basics: What are the key differences between AngularJS and modern Angular (2+)?
**Star Answer**: Modern Angular (2+) is a complete rewrite of AngularJS (1.x). Key differences include:
-   **Architecture**: AngularJS was MVC/MVVM (Model-View-Controller/ViewModel) with controllers and scopes; Angular is **component-based**.
-   **Language**: AngularJS primarily used JavaScript; Angular strictly uses **TypeScript**, offering static typing and better tooling.
-   **Performance**: Angular has significantly faster change detection (unidirectional data flow, Zones/Signals) compared to AngularJS's dirty-checking.
-   **CLI**: Angular has a powerful **Command Line Interface (CLI)** for scaffolding, building, and development, which AngularJS lacked.
-   **Mobile Focus**: Angular was designed with mobile-first principles, whereas AngularJS was primarily desktop-web focused.

### 2. The Comparison: Explain the different types of data binding in Angular and provide use cases for each.
**Star Answer**: Data binding facilitates communication between a component's TypeScript logic and its HTML template.
-   **Interpolation `{{ expression }}` (One-Way: Component to View)**: Displays a component property directly in the template. Use for read-only display of data (e.g., `{{ user.name }}`).
-   **Property Binding `[property]="expression"` (One-Way: Component to View)**: Binds a component property to a DOM element's property (e.g., `[src]="imageUrl"`) or to an `@Input()` of a child component (e.g., `<app-child [data]="parentData"></app-child>`). Use when setting element attributes or passing data down to child components.
-   **Event Binding `(event)="handler()"` (One-Way: View to Component)**: Responds to events emitted from the DOM (e.g., `(click)="onClick()"`) or from an `@Output()` of a child component (e.g., `<app-child (dataEvent)="onChildEvent($event)"></app-child>`). Use for user interactions or reacting to child component events.
-   **Two-Way Binding `[(ngModel)]="property"`**: A syntactic sugar that combines property binding and event binding. Changes in the component update the view, and changes in the view update the component. Primarily used with form elements (e.g., `<input [(ngModel)]="userName">`).

### 3. The Scenario: "You have a component displaying a list of items. Each item needs a hover effect, and some items should be conditionally hidden. How would you implement this using Angular's building blocks?"
**Star Answer**:
1.  **Item List**: Use `*ngFor` to iterate over an array of items in the component's template, rendering each item.
2.  **Conditional Hiding**: Use `*ngIf` on the item element to conditionally show/hide it based on a property of the item (e.g., `*ngIf="item.isVisible"`).
3.  **Hover Effect**:
    *   For a simple, global hover effect (e.g., changing background color), I'd create a **custom attribute directive** (e.g., `appHoverHighlight`). This directive would listen for `mouseenter` and `mouseleave` events using `@HostListener` and modify the host element's style using `ElementRef`. It could take an `@Input()` for the highlight color to be configurable.
    *   Alternatively, for more complex hover logic or if the styles are only relevant to that specific component, `[ngClass]` or `[ngStyle]` combined with `(mouseenter)` and `(mouseleave)` event bindings directly in the component's template could be used to toggle a CSS class or inline style. However, a custom directive is generally more reusable and separates concerns better.

### 4. The Senior/Architect: Describe the Angular component lifecycle. When and why would you use `ngOnChanges`, `ngOnInit`, and `ngOnDestroy` specifically?
**Star Answer**: The Angular component lifecycle is a sequence of events (hooks) that Angular triggers from the creation to the destruction of a component.
-   **`ngOnChanges(changes: SimpleChanges)`**:
    *   **When**: Called first, before `ngOnInit`, and then whenever one or more data-bound input properties (`@Input()`) of the component change.
    *   **Why**: To detect and react to changes in input properties. Useful for performing calculations or side effects based on changes to specific inputs. The `SimpleChanges` object provides `currentValue`, `previousValue`, and `firstChange`.
-   **`ngOnInit()`**:
    *   **When**: Called once, after the first `ngOnChanges` and after Angular has initialized all data-bound properties.
    *   **Why**: For initialization logic that doesn't depend on input properties, or when you need to perform initial data fetching from a service. It's considered the "safe" place to put initialization logic after inputs are available.
-   **`ngOnDestroy()`**:
    *   **When**: Called just before Angular destroys the component.
    *   **Why**: For cleanup tasks to prevent memory leaks. This is where you typically unsubscribe from RxJS Observables, detach event listeners, clear `setInterval`s or `setTimeout`s, and generally release any resources that were allocated by the component.

### 5. The Senior/Architect: Explain Angular's change detection mechanism, distinguishing between `Default` and `OnPush` strategies. When would you prefer `OnPush`?
**Star Answer**: Angular's change detection mechanism is responsible for synchronizing the application's state with the UI. By default, Angular uses **Zone.js** to detect asynchronous events (like HTTP responses, user events, `setTimeout`). When an async event occurs, Zone.js notifies Angular, triggering a change detection cycle.

-   **`ChangeDetectionStrategy.Default` (or `ChangeDetectionStrategy.OnPush`)**:
    *   **Mechanism**: After every asynchronous event, Angular iterates through all components in the component tree from top to bottom, checking every property to see if its value has changed.
    *   **Pros**: Simple to use, works out-of-the-box.
    *   **Cons**: Can be inefficient in large applications as it checks potentially irrelevant parts of the UI.

-   **`ChangeDetectionStrategy.OnPush`**:
    *   **Mechanism**: A component with `OnPush` strategy will only run change detection (and re-render its view) if:
        1.  Its `@Input()` properties change by **reference** (i.e., a new object/array is passed).
        2.  An event originates from the component itself or one of its children.
        3.  An Observable that the component is subscribed to (typically via the `async` pipe) emits a new value.
        4.  Change detection is explicitly triggered via `ChangeDetectorRef.detectChanges()` or `ChangeDetectorRef.markForCheck()`.
    *   **Pros**: Significantly improves performance by skipping change detection for large subtrees of components unless their relevant inputs have changed. This is crucial for large, complex applications.
    *   **Cons**: Requires careful handling of immutable data. Mutating an `@Input()` object directly will *not* trigger change detection. Developers must ensure new object/array references are passed to trigger updates.

**Preference**: I would **prefer `OnPush` by default** for all components in a large application. It promotes writing more efficient, predictable code by encouraging immutable data patterns and making state changes explicit. This leads to better performance, especially when dealing with complex UIs and frequently updated data. For components where `OnPush` is too restrictive, I'd use `Default` only when absolutely necessary, or carefully manage changes with `ChangeDetectorRef`.
