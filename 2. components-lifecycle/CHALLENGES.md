# Machine Coding Challenges: Components and Lifecycle

## Level 1: Interactive Product List (Junior)
**Goal**: Create a list of interactive product cards with parent-child communication.
- **Task**: Build an application that displays a list of products. Each product should be represented by a `ProductCardComponent`.
- **Requirement**:
  - Create a `ProductListComponent` (standalone) that holds an array of product data (e.g., `id`, `name`, `price`).
  - Create a `ProductCardComponent` (standalone) that:
    *   Accepts a `product` object as an `@Input()`.
    *   Displays the product's name and price.
    *   Has an "Add to Cart" button. When clicked, it should emit an `@Output()` event (`addToCart`) with the product's ID to its parent.
  - In `ProductListComponent`, use `*ngFor` to render multiple `ProductCardComponent`s.
  - `ProductListComponent` should listen for the `addToCart` event from each child card and log the ID of the product that was added.
  - Implement `ngOnInit` and `ngOnDestroy` in `ProductCardComponent` to log when each card is initialized and destroyed, respectively (e.g., when you conditionally render them using `*ngIf`).

## Level 2: Customizable User Widget with Content Projection (Mid)
**Goal**: Design a flexible and reusable user display widget using content projection and `ViewChild`.
- **Task**: Create a `UserWidgetComponent` that can display user information in a customizable layout.
- **Requirement**:
  - Create a `UserWidgetComponent` (standalone) that provides a basic card structure with clearly defined slots for a header, avatar, and footer.
  - Use **multi-slot content projection** (`<ng-content select="...">`) to allow a parent component to project:
    *   A custom title/header into the `header` slot.
    *   An avatar image or initials into the `avatar` slot.
    *   Additional contact information or actions into the `footer` slot.
  - The `UserWidgetComponent` should also have an `@Input()` for a `User` object (e.g., `{ name: string, email: string }`), which it displays in its default content area.
  - Create a `ParentComponent` that uses two instances of `UserWidgetComponent`:
    *   One instance projecting a simple header, a circular avatar image, and an email in the footer.
    *   Another instance projecting a more complex header with a button, initials instead of an avatar, and social media links in the footer.
  - Inside `UserWidgetComponent`, use `@ContentChild()` to potentially access a specific projected element (e.g., if you project a `UserStatusComponent`, use `@ContentChild(UserStatusComponent)` and log when it's available in `ngAfterContentInit`).

## Level 3: Dynamic Alert System with Host Bindings/Listeners (Senior/Architect)
**Goal**: Implement a dynamic alert system where alert components can be programmatically added and respond to host interactions, with proper lifecycle management.
- **Task**: Create an `AlertManagerComponent` that dynamically adds `AlertComponent` instances to the DOM.
- **Requirement**:
  - Create an `AlertComponent` (standalone) that:
    *   Accepts an `@Input()` `message: string` and `type: 'success' | 'error' | 'warning'`.
    *   Displays the message with styling based on `type`.
    *   Has a "Dismiss" button that, when clicked, emits an `@Output()` event (`dismissed`) to notify its parent.
    *   Uses `@HostBinding('class')` to apply CSS classes (e.g., `alert-success`, `alert-error`) based on its `type` input.
    *   Uses `@HostListener('click')` to log that the alert itself was clicked (not just the dismiss button).
    *   Includes `ngOnDestroy` to log when it's removed.
  - Create an `AlertManagerComponent` (standalone) that:
    *   Has a `<div #alertContainer>` in its template.
    *   Uses `@ViewChild('alertContainer', { read: ViewContainerRef })` to get a reference to the container.
    *   Has buttons to "Add Success Alert", "Add Error Alert", "Add Warning Alert".
    *   When a button is clicked, it should **dynamically create** an `AlertComponent` using `ViewContainerRef.createComponent()`.
    *   Pass the appropriate `message` and `type` to the dynamically created component's `@Input()`.
    *   Listen for the `dismissed` `@Output()` event from the dynamically created `AlertComponent` and remove that specific alert from the `alertContainer` using `componentRef.destroy()`.
    *   Ensure all dynamically created components are properly destroyed to prevent memory leaks.
