# Angular Signals (v16+, Stable in v17)

## Core Concept
Angular Signals are a new reactivity primitive introduced in Angular to enable **fine-grained, push-based change detection**. They provide a way to define reactive values that automatically notify interested consumers when they change. This forms the foundation for a more performant, zone-less future for Angular applications, simplifying the mental model of reactivity.

### Key Characteristics:
-   **Always have a value**: Signals always hold a value and can be read synchronously.
-   **Notify consumers**: When a signal's value changes, it automatically notifies all parts of the application that depend on it.
-   **Efficient updates**: Only the specific parts of the template or computations that depend on a changed signal are re-evaluated.

---

### 1. Writable Signals (`signal()`)

Writable Signals are the most basic type. They hold a value that can be directly modified.

#### a. Creating a Writable Signal
Use the `signal()` function, providing an initial value.

```typescript
import { signal } from '@angular/core';

// Creates a signal holding a number with initial value 0
const count = signal(0);

// Creates a signal holding a string
const name = signal('Alice');

// Creates a signal holding an object
const user = signal({ id: 1, name: 'Bob' });
```

#### b. Reading a Signal
To read a signal's value, you call it like a function.

```typescript
console.log('Current count:', count()); // Output: Current count: 0
console.log('User name:', user().name); // Output: User name: Bob
```
When a signal is read inside a `computed()` or `effect()`, it automatically registers itself as a dependency.

#### c. Updating a Writable Signal

*   **`set(newValue: T)`**: Overwrites the signal's current value with `newValue`.
    ```typescript
    count.set(5);       // count() is now 5
    name.set('Charlie'); // name() is now 'Charlie'
    user.set({ id: 2, name: 'David' }); // user() is now { id: 2, name: 'David' } (replaces the whole object)
    ```

*   **`update(updaterFn: (value: T) => T)`**: Updates a signal's value based on its current value. This is useful for incremental updates.
    ```typescript
    count.update(currentCount => currentCount + 1); // count() is now 6
    user.update(currentUser => ({ ...currentUser, name: 'Eve' })); // user() is now { id: 2, name: 'Eve' }
    ```

*   **`mutate(mutatorFn: (value: T) => void)`**: Allows direct mutation of an object or array held by the signal. Use with caution, as it can be less predictable than `set` or `update` with immutable patterns.
    ```typescript
    const items = signal(['apple', 'banana']);
    items.mutate(currentItems => currentItems.push('cherry')); // items() is now ['apple', 'banana', 'cherry']
    // Note: Mutate does not return a new value.
    ```
    **Caution**: `mutate` can lead to issues with `OnPush` change detection strategy if not used carefully, as the *reference* of the object/array might not change.

```typescript
// signal-counter.component.ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-signal-counter',
  standalone: true,
  template: `
    <h2>Signal Counter</h2>
    <p>Count: {{ count() }}</p>
    <button (click)="increment()">Increment</button>
    <button (click)="reset()">Reset</button>
  `
})
export class SignalCounterComponent {
  count = signal(0); // Writable signal

  increment(): void {
    this.count.update(value => value + 1);
  }

  reset(): void {
    this.count.set(0);
  }
}
```

---

### 2. Computed Signals (`computed()`)

Computed signals are read-only signals whose value is derived from other signals. They are **memoized**, meaning they only recalculate their value when their dependencies (the signals they read) change.

#### a. Creating a Computed Signal
Use the `computed()` function, providing a computation function that reads other signals.

```typescript
import { signal, computed } from '@angular/core';

const firstName = signal('John');
const lastName = signal('Doe');

const fullName = computed(() => `${firstName()} ${lastName()}`); // Reads firstName and lastName

console.log('Full Name:', fullName()); // Output: Full Name: John Doe

firstName.set('Jane'); // Changes firstName, which invalidates fullName
console.log('Full Name after change:', fullName()); // Output: Full Name: Jane Doe (recalculated)
```

#### b. Properties of Computed Signals
*   **Read-only**: Cannot be directly `set()`, `update()`, or `mutate()`.
*   **Lazy Evaluation**: Their value is only calculated when they are read.
*   **Memoized**: If dependencies haven't changed, they return the last computed value without re-running the computation function.

```typescript
// computed-example.component.ts
import { Component, signal, computed } from '@angular/core';

@Component({
  selector: 'app-computed-example',
  standalone: true,
  template: `
    <h2>Computed Signals</h2>
    <input type="text" [(ngModel)]="firstName" placeholder="First Name">
    <input type="text" [(ngModel)]="lastName" placeholder="Last Name">
    <p>Full Name: {{ fullName() }}</p>
    <p>Greeting: {{ greeting() }}</p>
  `
})
export class ComputedExampleComponent {
  firstName = signal('');
  lastName = signal('');

  // Computed signal that depends on firstName and lastName
  fullName = computed(() => {
    console.log('Recalculating fullName'); // See when it re-runs
    return `${this.firstName()} ${this.lastName()}`;
  });

  // Another computed signal that depends on fullName
  greeting = computed(() => {
    console.log('Recalculating greeting'); // See when it re-runs
    return `Hello, ${this.fullName()}!`;
  });
}
```

---

### 3. Effects (`effect()`)

Effects are operations that run in response to signal changes but do not produce a new value for other signals. They are typically used for side effects, such as:
-   Logging data.
-   Synchronizing with the DOM (e.g., updating a third-party library).
-   Making HTTP requests (though often better handled with RxJS).

#### a. Creating an Effect
Use the `effect()` function within an injection context (e.g., component constructor, `inject()` function). It takes an `effectFn` callback that reads signals.

```typescript
import { effect, signal, Injector, inject } from '@angular/core';

const userId = signal(1);

// Inside a component's constructor
export class MyComponent {
  constructor() {
    effect(() => {
      console.log('User ID changed:', userId()); // This effect re-runs when userId changes
    });
  }
}

// Or using inject() outside a constructor (Angular v17+)
// const injector = inject(Injector);
// effect(() => {
//   console.log('User ID from outside:', userId());
// }, { injector }); // Explicitly provide injector
```

#### b. Effect Cleanup
Effects automatically clean up when the component or service they are created in is destroyed. For effects that need custom cleanup (e.g., detaching an event listener), the `onCleanup` function can be used.

```typescript
import { effect, signal, ElementRef, inject } from '@angular/core';

export class MyDomComponent {
  private elementRef = inject(ElementRef);
  private clicks = signal(0);

  constructor() {
    effect((onCleanup) => {
      const el = this.elementRef.nativeElement;
      const listener = () => this.clicks.update(c => c + 1);
      el.addEventListener('click', listener);

      onCleanup(() => { // This function runs when the effect is destroyed or re-runs
        el.removeEventListener('click', listener);
        console.log('Click listener cleaned up.');
      });
    }, {
      allowSignalWrites: false // Disallow signal writes inside this effect (default)
    });
  }
}
```

#### c. `allowSignalWrites: true`
By default, effects cannot write to other signals to prevent infinite loops. If you absolutely need an effect to write to a signal (e.g., synchronizing with a third-party state), you must explicitly set `allowSignalWrites: true`. This should be used very sparingly.

---

### 4. Signal Inputs (`input()`)

Angular 17 introduced `input()` for defining component inputs based on signals, simplifying parent-child data flow and making `OnPush` components even easier to work with.

```typescript
// child-signal.component.ts
import { Component, input } from '@angular/core';

@Component({
  selector: 'app-child-signal',
  standalone: true,
  template: `
    <h3>Child with Signal Input</h3>
    <p>User Name: {{ userName() }}</p>
    <p>User Age: {{ userAge() }}</p>
  `
})
export class ChildSignalComponent {
  userName = input<string>('Guest'); // Optional input with default value
  userAge = input.required<number>(); // Required input
}

// parent-signal.component.ts
import { Component, signal } from '@angular/core';
import { ChildSignalComponent } from './child-signal.component';

@Component({
  selector: 'app-parent-signal',
  standalone: true,
  imports: [ChildSignalComponent],
  template: `
    <h2>Parent with Signal Inputs</h2>
    <input type="text" [(ngModel)]="parentName" placeholder="Enter name">
    <input type="number" [(ngModel)]="parentAge" placeholder="Enter age">

    <app-child-signal [userName]="parentName()" [userAge]="parentAge()"></app-child-signal>
  `
})
export class ParentSignalComponent {
  parentName = signal('Alice');
  parentAge = signal(30);
}
```

---

### 5. Signal-based Components and Change Detection

Signals provide a fine-grained reactivity model that can work efficiently with or without `Zone.js`. For components using signals, setting `changeDetection: ChangeDetectionStrategy.OnPush` is highly recommended, as signals naturally align with `OnPush`'s input reference checking. In a future "zone-less" Angular, signals will be the primary mechanism for triggering component updates.

---

### 6. Interoperability with RxJS

Signals and RxJS Observables are both powerful reactive primitives, and Angular provides utilities to convert between them.

#### a. `toSignal(source: Observable<T>, options?: ToSignalOptions)`
Converts an RxJS Observable into a Signal. This is useful for integrating existing Observable-based services (e.g., HTTP calls) into a signal-based component.

```typescript
import { Component, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { HttpClient } from '@angular/common/http';
import { of } from 'rxjs';
import { catchError } from 'rxjs/operators';

interface Product { id: number; name: string; }

@Component({
  selector: 'app-product-display',
  standalone: true,
  template: `
    <h2>Products (from Observable to Signal)</h2>
    <div *ngIf="products()">
      <li *ngFor="let product of products()">{{ product.name }}</li>
    </div>
    <div *ngIf="products.error">{{ products.error }}</div>
    <div *ngIf="products.pending">Loading products...</div>
  `
})
export class ProductDisplayComponent {
  // Converts an Observable from HttpClient to a Signal
  // The initialValue is crucial as signals always have a value
  products = toSignal(this.http.get<Product[]>('/api/products').pipe(
    catchError(error => {
      console.error('Error fetching products:', error);
      return of([]); // Return empty array on error
    })
  ), { initialValue: [], requireSync: false }); // requireSync: false allows async initial value

  // 'products' will be a Signal<Product[] | undefined> initially if initialValue is not provided.
  // With { initialValue: [] }, it's Signal<Product[]>.
  // toSignal also has .pending and .error properties for tracking async state.

  constructor(private http: HttpClient) {}
}
```

#### b. `toObservable(source: Signal<T>)`
Converts a Signal into an RxJS Observable. This is useful when you need to integrate a signal into an existing Observable pipeline.

```typescript
import { Component, signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { switchMap, debounceTime } from 'rxjs/operators';
import { of } from 'rxjs';

@Component({
  selector: 'app-signal-to-observable',
  standalone: true,
  template: `
    <h2>Signal to Observable</h2>
    <input type="text" [(ngModel)]="searchTerm" placeholder="Search with Signal">
    <p>Debounced Search (via Observable): {{ debouncedSearchTerm }}</p>
  `
})
export class SignalToObservableComponent {
  searchTerm = signal('');
  debouncedSearchTerm: string = '';

  constructor() {
    toObservable(this.searchTerm).pipe(
      debounceTime(500),
      switchMap(term => {
        console.log('Performing API call for:', term);
        return of(`Results for: "${term}"`); // Simulate API call
      })
    ).subscribe(result => {
      this.debouncedSearchTerm = result;
    });
  }
}
```

---

## The "Industry" Way
-   **Signals for Local/Component State**: Prefer signals for managing fine-grained, synchronous state within a component or small feature area, especially for UI state.
-   **RxJS for Complex Asynchronous Streams**: Continue to use RxJS Observables for managing complex asynchronous data flows, HTTP requests, event orchestration, and when you need the full power of RxJS operators (`switchMap`, `debounceTime`, error handling strategies, etc.).
-   **`toSignal()` for API Responses**: Use `toSignal()` to convert Observable-based API responses into signals for easier consumption in templates and `computed()` properties.
-   **Lean Effects**: Keep `effect()` functions lean and focused on side effects that do not produce new state. Avoid complex logic within effects if it can be handled by `computed()` or RxJS.
-   **`OnPush` by Default**: Signals align perfectly with `ChangeDetectionStrategy.OnPush`, as changes to signals directly inform Angular which components need to be re-rendered.

---

## Common Pitfalls
-   **Over-using `effect()`**: Effects run unconditionally when their dependencies change. Avoid putting complex business logic or state mutations inside effects if they can be done with `computed()` or RxJS operators.
-   **Forgetting `effect()` Cleanup**: If an effect creates side effects (e.g., event listeners, timers), ensure proper cleanup using the `onCleanup` function to prevent memory leaks.
-   **Mixing Mental Models**: Switching constantly between imperative signal updates and declarative RxJS streams can be confusing. Try to keep the reactivity model consistent within a given context.
-   **Mutable Objects with `signal()`**: While `mutate()` exists, generally prefer `set()` or `update()` with immutable updates (creating new objects/arrays) to maintain predictability and better align with `OnPush` components.
-   **Performance Misconceptions**: While signals are fast, they don't magically solve all performance issues. Poorly structured signal graphs or excessive effects can still lead to performance bottlenecks.
-   **Disallowing Signal Writes in Effects**: By default, an effect cannot write to other signals. If you need to, you must explicitly set `allowSignalWrites: true`, but this should be used cautiously to avoid infinite loops.
