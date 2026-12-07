# Interview Questions: Change Detection and Performance

### 1. The Basics: What is Angular's change detection mechanism, and what is the key difference between `ChangeDetectionStrategy.Default` and `ChangeDetectionStrategy.OnPush`?
**Star Answer**: Angular's change detection is the process of synchronizing the application's data model with the UI (DOM). When data bound to the view changes, Angular detects this and updates the HTML.

The key difference between strategies is:
-   **`ChangeDetectionStrategy.Default`**: This is the default. Angular checks *all* components in the component tree from top to bottom every time an asynchronous event (user interaction, HTTP response, timer) occurs in the application. This is easy to use but can be inefficient in large applications.
-   **`ChangeDetectionStrategy.OnPush`**: This is an optimization. An `OnPush` component's change detector only runs if:
    1.  An `@Input()` property's **reference** changes (a new object/primitive, not just a mutation).
    2.  An event originates from the component itself or one of its children.
    3.  An Observable that the component is subscribed to via the `async` pipe emits a new value.
    4.  Change detection is explicitly triggered via `ChangeDetectorRef` methods.

### 2. The Comparison: Explain `Zone.js`'s role in Angular's change detection and when you would use `NgZone.runOutsideAngular()` for optimization.
**Star Answer**:
-   **`Zone.js` Role**: `Zone.js` is a library that patches almost all asynchronous browser APIs (e.g., `setTimeout`, `addEventListener`, `Promise`, XHR). It creates an execution context (a "zone") that persists across asynchronous tasks. Whenever an asynchronous operation within Angular's zone completes, `Zone.js` notifies Angular, prompting it to run a change detection cycle. This makes Angular "magically" update the UI without developers needing to manually trigger checks for most common async events.
-   **`NgZone.runOutsideAngular()`**: You would use `NgZone.runOutsideAngular()` when you have high-frequency or long-running asynchronous operations that do not directly affect Angular's data model and therefore do not require a change detection cycle.
    *   **Use Case**: For events like `mousemove`, `scroll`, WebSocket streams that constantly push data, or integrating with third-party libraries that have their own event loops.
    *   **Optimization**: By running such code outside Angular's zone, you prevent `Zone.js` from triggering unnecessary change detection cycles on every event, significantly improving performance. You can then use `ngZone.run()` or `ChangeDetectorRef.detectChanges()` to explicitly re-enter the zone and trigger a check only when a relevant change occurs.

### 3. The Scenario: "Your Angular application has a list of 1000 items rendered with `*ngFor`. When you add a new item to the list, the entire list flickers, and performance drops. How would you diagnose and fix this issue?"
**Star Answer**:
-   **Diagnosis**: The flickering and performance drop strongly suggest that Angular is re-rendering the entire list from scratch every time an item is added or the list is updated. This often happens because, by default, `*ngFor` tracks items by object identity. If you create a new array or modify the existing one such that item references change, `*ngFor` will tear down and re-create all DOM elements.
-   **Fix**: The primary solution is to use the **`trackBy`** function with `*ngFor`.
    1.  **Implement `trackBy` function**: Create a function in the component (e.g., `trackById(index: number, item: any): any`) that returns a unique identifier for each item (e.g., `item.id`).
    2.  **Apply `trackBy`**: Add `trackBy: trackById` to the `*ngFor` directive in the template.
    ```html
    <li *ngFor="let item of items; trackBy: trackById">
      <!-- ... -->
    </li>
    ```
    ```typescript
    // In component.ts
    trackById(index: number, item: any): any {
      return item.id; // Assuming each item has a unique 'id' property
    }
    ```
    This tells Angular how to uniquely identify each item. When the list changes, Angular will only add, remove, or reorder the DOM elements corresponding to the actual changes, rather than re-rendering the entire list. This preserves element state, improves performance, and eliminates flickering.

### 4. The Senior/Architect: Explain the importance of immutability in Angular applications, especially in the context of `ChangeDetectionStrategy.OnPush`. Provide an example.
**Star Answer**:
-   **Importance of Immutability**: Immutability means that once an object or array is created, it cannot be changed. Instead of modifying it directly, you create a new instance with the desired changes. This is crucial for two main reasons in Angular:
    1.  **Predictability**: Immutable data makes it easier to reason about the application's state, as values don't change unexpectedly.
    2.  **Performance with `OnPush`**: This is where it becomes critical. Components with `OnPush` change detection only trigger a check if an `@Input()` property's *reference* has changed. If you mutate an object or array passed as an input without creating a new reference, Angular (with `OnPush`) will not detect the change, and the component's view will not update.

-   **Example**:
    ```typescript
    // ChildComponent (OnPush)
    @Component({
      selector: 'app-child-on-push',
      changeDetection: ChangeDetectionStrategy.OnPush,
      template: `<p>User Name: {{ user.name }}</p>`
    })
    export class ChildOnPushComponent {
      @Input() user!: { name: string };
    }

    // ParentComponent
    @Component({
      selector: 'app-parent',
      template: `
        <app-child-on-push [user]="currentUser"></app-child-on-push>
        <button (click)="mutateUser()">Mutate User (Won't Update Child)</button>
        <button (click)="replaceUser()">Replace User (Will Update Child)</button>
      `
    })
    export class ParentComponent {
      currentUser = { name: 'Alice' };

      mutateUser(): void {
        this.currentUser.name = 'Bob'; // Direct mutation
        // Child's view will NOT update because currentUser reference hasn't changed
      }

      replaceUser(): void {
        this.currentUser = { ...this.currentUser, name: 'Charlie' }; // New object reference
        // Child's view WILL update because currentUser reference has changed
      }
    }
    ```
By consistently using immutable patterns (e.g., spread operator `...`, `Object.assign()`, array methods like `map`, `filter`), you ensure that `OnPush` components receive new references when data changes, allowing them to participate correctly in the change detection cycle and maintain performance benefits.

### 5. The Senior/Architect: Describe how `ChangeDetectorRef` can be used to manually control change detection, and differentiate between `detectChanges()` and `markForCheck()`.
**Star Answer**: `ChangeDetectorRef` is a service that provides granular control over Angular's change detection mechanism for a specific component. It's particularly useful when working with `OnPush` components or when running code outside Angular's `NgZone`.

-   **`detectChanges()`**:
    *   **Purpose**: Forces an immediate, full change detection cycle for the *current component and all its descendants*.
    *   **Use Case**: When you know a change has occurred (e.g., from an external library, or `runOutsideAngular`) and you want the UI to update immediately, regardless of `OnPush` strategy.
    *   **Caution**: Use sparingly, as frequent calls can negate the performance benefits of `OnPush` or `runOutsideAngular`.

-   **`markForCheck()`**:
    *   **Purpose**: Marks the component as "dirty," indicating that it *needs* to be checked during the *next* regular change detection cycle. It does *not* trigger an immediate change detection.
    *   **Use Case**: Primarily used with `OnPush` components. If a component's input reference has not changed (e.g., an internal property was mutated, or a service updated some data), `markForCheck()` tells Angular to include this component in the next change detection run, even though its `OnPush` conditions weren't met.
    *   **Benefit**: It's less aggressive than `detectChanges()`, allowing Angular to decide the optimal time for the actual check.

**Example**:
```typescript
import { Component, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';

@Component({
  selector: 'app-manual-cd',
  changeDetection: ChangeDetectionStrategy.OnPush, // Crucial for this example
  template: `<p>Counter: {{ counter }}</p> <button (click)="incrementAndMark()">Increment & Mark</button>`
})
export class ManualCdComponent {
  counter = 0;
  constructor(private cdr: ChangeDetectorRef) {}

  incrementAndMark(): void {
    this.counter++;
    // If we just do this.counter++, UI won't update due to OnPush.
    // We need to tell Angular to check it in the next cycle.
    this.cdr.markForCheck(); // Mark as dirty
    // OR, if immediate update is required, and it's a small subtree:
    // this.cdr.detectChanges();
  }
}
```
In summary, `detectChanges()` is for immediate, local updates, while `markForCheck()` schedules an update for the next global cycle, both offering granular control essential for performance tuning with `OnPush` and `NgZone`.
