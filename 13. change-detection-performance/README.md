# Change Detection and Performance in Angular (v17+)

## Core Concept
Angular's **change detection** is the mechanism responsible for synchronizing your application's data model with its view (the DOM). When data changes, Angular's change detector identifies these changes and updates the UI accordingly. Optimizing this process is crucial for application performance, especially in complex, data-intensive applications.

### 1. The Change Detection Process
Angular builds a tree of change detectors, one for each component. When an event occurs that might change data (e.g., user interaction, HTTP response, timer), Angular traverses this tree from top to bottom (root component down to its children), checking each component for changes.

**Steps**:
1.  **Event Occurs**: An asynchronous event (user click, HTTP response, `setTimeout`) triggers `Zone.js`.
2.  **`Zone.js` Notifies Angular**: `Zone.js` patches browser APIs and tells Angular that something *might* have changed.
3.  **Change Detection Cycle Starts**: Angular begins traversing the component tree.
4.  **Component Check**: For each component, Angular compares the current value of its properties (bound in the template) with their previous values.
5.  **DOM Update**: If a bound property has changed, Angular updates the corresponding part of the DOM.
6.  **Cycle Completion**: The cycle finishes. A second check is performed to ensure no values have changed during the update (to prevent `ExpressionChangedAfterItHasBeenCheckedError`).

---

### 2. Change Detection Strategies

Angular offers two strategies to control how change detection runs for a component.

#### a. Default Strategy (`ChangeDetectionStrategy.Default`)
This is the default behavior. Every time an event occurs in the application that triggers `Zone.js`, Angular checks *all* components in the component tree, regardless of whether their specific data has actually changed.

*   **Mechanism**: Based on dirty checking. Angular recursively checks all bindings in the component tree.
*   **Pros**: Simple to use, works without additional configuration.
*   **Cons**: Can be a performance bottleneck in large applications with many components or frequent events, as many unnecessary checks might occur.

#### b. OnPush Strategy (`ChangeDetectionStrategy.OnPush`)
This is a performance optimization where a component's change detector is executed only when there's a strong indication that its data might have changed.

*   **Mechanism**: A component with `OnPush` strategy will run change detection only if:
    1.  An `@Input()` reference changes (i.e., a new object or primitive value is passed, not just a mutation of an existing object).
    2.  An event originates from the component itself or one of its children (e.g., a button click within the component).
    3.  An Observable that the component is subscribed to via the `async` pipe emits a new value.
    4.  Change detection is explicitly triggered (e.g., `ChangeDetectorRef.detectChanges()` or `ChangeDetectorRef.markForCheck()`).
*   **Pros**: Significantly improves performance by reducing the number of components Angular needs to check during a change detection cycle.
*   **Cons**: Requires careful handling of immutable data. If you mutate an `@Input()` object without changing its reference, the component's view might not update.

```typescript
// parent-on-push.component.ts
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ChildOnPushComponent } from './child-on-push.component';

@Component({
  selector: 'app-parent-on-push',
  standalone: true,
  imports: [CommonModule, ChildOnPushComponent],
  template: `
    <h2>Parent Component (Default CD)</h2>
    <p>Parent Counter: {{ parentCounter }}</p>
    <button (click)="incrementParentCounter()">Increment Parent</button>
    <button (click)="updateChildObjectValue()">Update Child Object Value (Mutate)</button>
    <button (click)="replaceChildObjectReference()">Replace Child Object (New Ref)</button>

    <app-child-on-push [data]="childObject"></app-child-on-push>
  `
})
export class ParentOnPushComponent {
  parentCounter = 0;
  childObject = { value: 'Initial Child Data' }; // An object input

  incrementParentCounter(): void {
    this.parentCounter++;
    console.log('Parent Counter:', this.parentCounter);
  }

  updateChildObjectValue(): void {
    // Mutating the object. Will NOT trigger ngOnChanges or CD in OnPush child.
    this.childObject.value = `Mutated: ${Math.random().toFixed(2)}`;
    console.log('Child Object Mutated:', this.childObject);
  }

  replaceChildObjectReference(): void {
    // Creating a new object reference. WILL trigger ngOnChanges and CD in OnPush child.
    this.childObject = { value: `New Reference: ${Math.random().toFixed(2)}` };
    console.log('Child Object Replaced:', this.childObject);
  }
}
```
```typescript
// child-on-push.component.ts
import { Component, Input, OnInit, OnChanges, SimpleChanges, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-child-on-push',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="on-push-box">
      <h3>Child Component (OnPush CD)</h3>
      <p>Data from Parent: <strong>{{ data.value }}</strong></p>
      <p>Internal Counter: {{ internalCounter }}</p>
      <button (click)="incrementInternalCounter()">Increment Internal</button>
    </div>
  `,
  styles: [`
    .on-push-box { border: 2px solid green; padding: 10px; margin: 10px; background-color: #f0fff0; }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush // Explicitly set OnPush
})
export class ChildOnPushComponent implements OnInit, OnChanges {
  @Input() data!: { value: string }; // Input is an object
  internalCounter = 0;

  ngOnInit(): void {
    console.log('Child (OnPush): ngOnInit - data:', this.data.value);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['data']) {
      console.log('Child (OnPush): ngOnChanges - data input REFERENCE changed to', changes['data'].currentValue.value);
    }
  }

  incrementInternalCounter(): void {
    this.internalCounter++;
    console.log('Child (OnPush): Internal Counter:', this.internalCounter);
    // UI will NOT update for internalCounter unless ChangeDetectorRef is used,
    // or parent triggers it with a new input reference or an event originating from this component.
  }
}
```

---

### 3. `NgZone` and `Zone.js`

#### a. `Zone.js`
`Zone.js` is a library that provides an execution context that persists across asynchronous tasks. It patches almost all asynchronous APIs in the browser (like `setTimeout`, `setInterval`, `addEventListener`, `Promise.then`, XHR requests). When any patched async operation completes, `Zone.js` notifies Angular, prompting a change detection cycle.

*   **Mechanism**: Wraps asynchronous operations, creating a "zone." When an operation within Angular's zone completes, a "turn" is completed, and Angular is notified.
*   **Pros**: Simplifies asynchronous programming; developers don't manually trigger change detection for most scenarios.
*   **Cons**: Can sometimes trigger too many change detection cycles, leading to performance issues if not managed.

#### b. `NgZone`
Angular's wrapper around `Zone.js`. It provides a way to explicitly run code *inside* or *outside* Angular's zone.

*   **`run(fn: Function)`**: Executes `fn` inside Angular's zone. By default, most Angular code runs here.
*   **`runOutsideAngular(fn: Function)`**: Executes `fn` outside Angular's zone. Changes made within this function will *not* automatically trigger Angular's change detection.

```typescript
// run-outside-angular.component.ts
import { Component, NgZone } from '@angular/core';

@Component({
  selector: 'app-run-outside-angular',
  standalone: true,
  template: `
    <h2>Run Outside Angular Example</h2>
    <p>Angular-tracked counter: {{ angularCounter }}</p>
    <p>Non-Angular-tracked counter: {{ nonAngularCounter }}</p>
    <button (click)="startAngularCounter()">Start Angular Counter</button>
    <button (click)="startNonAngularCounter()">Start Non-Angular Counter</button>
    <button (click)="forceUpdate()">Force Update (if needed)</button>
  `
})
export class RunOutsideAngularComponent {
  angularCounter = 0;
  nonAngularCounter = 0;

  constructor(private ngZone: NgZone) {}

  startAngularCounter(): void {
    setInterval(() => {
      this.angularCounter++; // Runs inside Angular's zone, UI updates
    }, 100);
  }

  startNonAngularCounter(): void {
    this.ngZone.runOutsideAngular(() => {
      setInterval(() => {
        this.nonAngularCounter++; // Runs outside Angular's zone, UI will NOT update automatically
      }, 100);
    });
  }

  forceUpdate(): void {
    // Manually re-enter Angular's zone to trigger a CD cycle and update UI
    this.ngZone.run(() => {
      console.log('Forcing update into Angular zone');
    });
    // Or, if using OnPush, you might use ChangeDetectorRef.detectChanges()
  }
}
```

---

### 4. Optimizing Performance with Angular Features

#### a. `trackBy` with `*ngFor`
When iterating over collections with `*ngFor`, if the collection changes (items are added, removed, or reordered), Angular by default re-renders the entire DOM for the affected list. `trackBy` provides a way for Angular to identify which items have changed.

*   **Problem**: Without `trackBy`, Angular re-creates all DOM elements when the order changes, losing component state and performance.
*   **Solution**: Provide a `trackBy` function to `*ngFor` that returns a unique identifier for each item. Angular then only re-renders or moves DOM elements corresponding to changed items.

```typescript
// product-list-trackby.component.ts
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

interface Product {
  id: number;
  name: string;
  price: number;
}

@Component({
  selector: 'app-product-list-trackby',
  standalone: true,
  imports: [CommonModule],
  template: `
    <h2>Product List (TrackBy)</h2>
    <button (click)="refreshProducts()">Refresh Products</button>
    <button (click)="addProduct()">Add Product</button>
    <button (click)="changeOrder()">Change Order</button>

    <ul>
      <li *ngFor="let product of products; trackBy: trackByProductId">
        {{ product.id }}: {{ product.name }} - \${{ product.price }}
      </li>
    </ul>
  `
})
export class ProductListTrackbyComponent {
  products: Product[] = [
    { id: 1, name: 'Laptop', price: 1200 },
    { id: 2, name: 'Mouse', price: 25 },
    { id: 3, name: 'Keyboard', price: 75 },
  ];
  private nextId = 4;

  refreshProducts(): void {
    // Simulates new data, if trackBy isn't used, all LIs re-render
    this.products = this.products.map(p => ({ ...p }));
  }

  addProduct(): void {
    this.products = [...this.products, { id: this.nextId++, name: `New Item ${this.nextId}`, price: Math.random() * 100 }];
  }

  changeOrder(): void {
    // Reverses the array, if trackBy is used, only DOM element positions change
    this.products = [...this.products.reverse()];
  }

  trackByProductId(index: number, product: Product): number {
    return product.id; // Tell Angular to track products by their unique 'id'
  }
}
```

#### b. Pure Pipes
Pipes are functions that transform data in templates. Angular differentiates between pure and impure pipes.

*   **Pure Pipe**: (Default behavior) A pure pipe is executed *only if* its input value changes (primitive values) or its input *reference* changes (object/array).
    *   **Performance Benefit**: Prevents recalculations if input hasn't changed, reducing change detection overhead.
    *   **Example**: `DatePipe`, `CurrencyPipe`, `JsonPipe`.
*   **Impure Pipe**: An impure pipe is executed during *every* change detection cycle, regardless of whether its inputs have changed.
    *   **Use with caution**: Can severely impact performance.
    *   **Example**: `AsyncPipe` (impure by necessity, but handles subscriptions).

```typescript
// expensive-calculation.pipe.ts (Pure by default)
import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'expensiveCalc',
  standalone: true,
  pure: true // Default, but explicitly stating
})
export class ExpensiveCalculationPipe implements PipeTransform {
  transform(value: number, factor: number): number {
    console.log('ExpensiveCalculationPipe executed for:', value); // Log to see executions
    // Simulate an expensive calculation
    let result = value;
    for (let i = 0; i < 100000; i++) {
      result += Math.sqrt(result * factor) / 2;
    }
    return result;
  }
}
```
```html
<!-- Usage in template -->
<p>Calculated Value: {{ someNumber | expensiveCalc:5 }}</p>
<!-- The pipe only re-executes if someNumber or 5 changes reference/value. -->
```

#### c. `async` Pipe
The `async` pipe subscribes to an Observable or Promise and returns its latest value. It's crucial for `OnPush` components.

*   **Mechanism**: Automatically subscribes when the component initializes and **unsubscribes when the component is destroyed**, preventing memory leaks.
*   **Performance Benefit**: When used with `OnPush` components, the component will only be checked when the Observable emits a new value, optimizing change detection.

```html
<!-- usage with OnPush component -->
<p>User Name: {{ (user$ | async)?.name }}</p>
```

#### d. Immutability
The practice of creating new objects/arrays whenever a change occurs, instead of modifying existing ones.

*   **Importance for `OnPush`**: For `OnPush` components, Angular only checks if the *reference* of an `@Input()` has changed. If you mutate an object without changing its reference, `OnPush` will not detect the change.
*   **Techniques**: Use spread operators (`...`), `Object.assign()`, or immutable data libraries.
    ```typescript
    // Mutating (bad for OnPush inputs)
    this.myObject.property = newValue;

    // Immutable update (good for OnPush inputs)
    this.myObject = { ...this.myObject, property: newValue };
    this.myArray = [...this.myArray, newItem]; // Adding to array
    this.myArray = this.myArray.filter(item => item.id !== id); // Removing from array
    ```

---

### 5. Debugging and Manual Change Detection

#### a. `ChangeDetectorRef`
A service that provides methods to explicitly control a component's change detection.

*   **`detectChanges()`**: Forces a complete change detection cycle for the component and its descendants. Useful for components with `OnPush` that receive mutable inputs, or when running code outside Angular's zone.
*   **`markForCheck()`**: Marks the component for check. It does not trigger a change detection cycle immediately, but ensures the component (and its ancestors) will be checked during the *next* cycle. Useful with `OnPush` components when an input hasn't changed reference, but an internal state has, and you want to ensure the view eventually updates.
*   **`detach()`**: Detaches the component's view from the change detection tree. Angular will no longer check this component or its children until `reattach()` is called.
*   **`reattach()`**: Reattaches the component's view to the change detection tree.

```typescript
// manual-cd.component.ts
import { Component, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';

@Component({
  selector: 'app-manual-cd',
  standalone: true,
  template: `
    <h2>Manual CD Control</h2>
    <p>Counter: {{ counter }}</p>
    <button (click)="incrementCounter()">Increment (No CD)</button>
    <button (click)="triggerMarkForCheck()">Mark for Check</button>
    <button (click)="triggerDetectChanges()">Detect Changes</button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush // OnPush for explicit control
})
export class ManualCdComponent {
  counter = 0;

  constructor(private cdr: ChangeDetectorRef) {}

  incrementCounter(): void {
    this.counter++;
    console.log('Counter incremented (UI will not update yet):', this.counter);
    // UI will not update because OnPush is active and no explicit CD is run
  }

  triggerMarkForCheck(): void {
    this.cdr.markForCheck(); // Mark this component for checking in the next CD cycle
    console.log('markForCheck() called');
  }

  triggerDetectChanges(): void {
    this.cdr.detectChanges(); // Force a change detection cycle now
    console.log('detectChanges() called');
  }
}
```

#### b. Angular DevTools
A browser extension that allows you to inspect component trees, profile change detection, and debug NgRx store actions. Indispensable for identifying performance bottlenecks.

#### c. Browser Performance Tools
The "Performance" tab in browser developer tools (Chrome DevTools, Firefox Developer Tools) can identify long-running scripts, layout shifts, and rendering bottlenecks.

---

## The "Industry" Way
-   **Default to `OnPush`**: In large applications, `ChangeDetectionStrategy.OnPush` should be the default for almost all components. It forces developers to write more efficient, predictable code by requiring immutable inputs.
-   **Embrace Immutability**: Use immutable data patterns for objects and arrays passed as `@Input()` to `OnPush` components.
-   **`async` Pipe Everywhere**: Use the `async` pipe in templates for all Observables to handle subscriptions automatically and integrate seamlessly with `OnPush`.
-   **`trackBy` for Lists**: Always use `trackBy` with `*ngFor` for performance-critical lists to avoid unnecessary DOM manipulations.
-   **Pure Pipes**: Leverage pure pipes for data transformations to prevent re-execution on every change detection cycle.
-   **`NgZone.runOutsideAngular()` for High-Frequency Events**: For events like `mousemove`, `scroll`, or third-party library integrations that fire very frequently, use `runOutsideAngular()` to prevent excessive change detection cycles.
-   **Profile and Optimize**: Regularly use Angular DevTools and browser performance profilers to identify and eliminate performance bottlenecks.
-   **Consider Signals**: For new projects or critical performance areas, Angular's new Signals provide even more fine-grained, zone-less reactivity, offering potentially superior performance by default.

---

## Common Pitfalls
-   **Mutating Data with `OnPush`**: The most common pitfall. Modifying an object's property without changing its reference will cause `OnPush` components not to update their view.
-   **Unnecessary `detectChanges()` Calls**: Overusing `detectChanges()` (especially without `OnPush`) defeats the purpose of optimized change detection and can reintroduce performance issues.
-   **Impure Pipes on Frequently Changing Data**: Using impure pipes on inputs that change often will trigger the pipe on every change detection cycle, leading to performance degradation.
-   **Not Understanding `Zone.js`**: A lack of understanding can lead to either too many change detection cycles or missing updates when running code outside Angular's zone.
-   **Subscription Leaks**: While covered in RxJS, unmanaged subscriptions also contribute to performance issues and memory leaks.
-   **Over-using `ngDoCheck`**: This hook runs very frequently. Any complex logic inside it will severely impact performance.
-   **Slow Selectors in NgRx**: Non-memoized or inefficient selectors can cause unnecessary re-renders in `OnPush` components.
-   **Large Component Trees with Default Strategy**: In large applications, having a deep component tree with `Default` strategy will lead to slow change detection.
