# Machine Coding Challenges: Angular Fundamentals and Architecture

## Level 1: Basic User Profile Card (Junior)
**Goal**: Create a simple, reusable user profile card component.
- **Task**: Build a component that displays a user's name, email, and a profile picture.
- **Requirement**:
  - Create a `UserProfileCardComponent` (standalone).
  - It should accept `name`, `email`, and `imageUrl` as `@Input()` properties.
  - Display these properties in its template using interpolation and property binding.
  - Implement an "Edit Profile" button that, when clicked, emits an `@Output()` event with the user's ID (or a placeholder if no real ID).
  - Use `ngIf` to conditionally show an "Admin" badge if an `isAdmin` boolean `@Input()` is true.
  - Integrate this `UserProfileCardComponent` into the `AppComponent` and pass some dummy data.

## Level 2: Dynamic Styling and Custom Attribute Directive (Mid)
**Goal**: Enhance UI elements with dynamic styling and custom behavior using directives.
- **Task**: Create a list of items where each item can be highlighted and styled dynamically.
- **Requirement**:
  - Start with a `ProductListComponent` that displays a list of product objects (e.g., `id`, `name`, `price`, `status: 'available' | 'out-of-stock'`).
  - Use `*ngFor` to render each product.
  - Apply `[ngClass]` to style items based on their `status` (e.g., green for 'available', red for 'out-of-stock').
  - Apply `[ngStyle]` to dynamically change the font size of a product name based on its price (e.g., larger for more expensive products).
  - Create a custom attribute directive `appHoverEffect` (standalone) that changes the background color of the host element on `mouseenter` and resets it on `mouseleave`. The highlight color should be configurable via an `@Input()` on the directive.
  - Apply `appHoverEffect` to each product item in the list, with a different highlight color for some items.

## Level 3: Lifecycle Hooks & OnPush Change Detection (Senior/Architect)
**Goal**: Optimize component rendering with `OnPush` strategy and understand lifecycle hook execution.
- **Task**: Build a parent-child component interaction where the child component uses `OnPush` change detection.
- **Requirement**:
  - Create a `ParentComponent` and a `ChildComponent` (both standalone).
  - `ParentComponent` should have a counter that increments every second using `setInterval`.
  - `ParentComponent` should pass an object `data = { message: 'Initial' }` as an `@Input()` to `ChildComponent`.
  - `ChildComponent` should implement `ChangeDetectionStrategy.OnPush`.
  - Inside `ChildComponent`, display the `data.message` and its own internal counter.
  - Implement `ngOnChanges`, `ngOnInit`, `ngDoCheck`, and `ngOnDestroy` in `ChildComponent` and log a message from each to the console.
  - Add a button in `ParentComponent` to update only a *property* of the `data` object (`data.message = 'Updated'`) without creating a new object reference. Observe the console logs and UI.
  - Add another button in `ParentComponent` to update the `data` object by creating a *new reference* (`this.data = { ...this.data, message: 'New Reference' }`). Observe the console logs and UI.
  - The `ChildComponent`'s internal counter should **not** automatically update just by `ParentComponent`'s `setInterval` or mutating `data.message`.
  - Ensure `ngOnDestroy` in `ChildComponent` logs when the component is removed from the DOM (e.g., by using `*ngIf` in `ParentComponent`).
  - Explain the observed behavior of `ngOnChanges` and `ngDoCheck` in the `OnPush` child component.
