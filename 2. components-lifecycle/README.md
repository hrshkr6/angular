# Components and Lifecycle in Angular (v17+)

## Core Concept
Components are the fundamental building blocks of an Angular application, responsible for defining a part of the UI. Each component has a lifecycle, a series of events that Angular manages from its creation to its destruction. Understanding this lifecycle and how components communicate is crucial for building robust and reactive Angular applications.

### 1. Components: The Building Blocks Revisited
A component is essentially a TypeScript class associated with an HTML template and CSS styles, defined using the `@Component()` decorator.

```typescript
// example.component.ts
import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common'; // Needed for *ngIf, *ngFor etc.

@Component({
  selector: 'app-example', // How to use this component in parent templates
  standalone: true,        // Marks this as a standalone component
  imports: [CommonModule], // Dependencies for this standalone component
  templateUrl: './example.component.html', // Path to the HTML template
  styleUrls: ['./example.component.css']   // Paths to the CSS style files
})
export class ExampleComponent {
  @Input() title: string = 'Default Title'; // Data passed from parent
  @Output() buttonClick = new EventEmitter<string>(); // Event emitted to parent

  onClick(): void {
    this.buttonClick.emit('Button was clicked!');
  }
}
```
```html
<!-- example.component.html -->
<div>
  <h2>{{ title }}</h2>
  <button (click)="onClick()">Click Me</button>
</div>
```

---

### 2. Component Lifecycle Hooks
Angular calls specific lifecycle hook methods on a component or directive instance at predictable points in its life. Implementing these interfaces (e.g., `OnInit`) allows you to tap into these moments to perform actions.

*   **`ngOnChanges(changes: SimpleChanges)`**:
    *   **When**: Called first, before `ngOnInit`, and then whenever one or more data-bound input properties (`@Input()`) of the component change. It receives a `SimpleChanges` object mapping changed property names to their current and previous values.
    *   **Use Case**: Reacting to changes in input properties, performing calculations based on new input values.

*   **`ngOnInit()`**:
    *   **When**: Called once, after the first `ngOnChanges` (if inputs are present) and after Angular has initialized all data-bound properties.
    *   **Use Case**: Perform initialization logic, fetch data from a service, set up subscriptions. It's the safe place for initial setup after component construction.

*   **`ngDoCheck()`**:
    *   **When**: Called during every change detection run, immediately after `ngOnChanges` and `ngOnInit`.
    *   **Use Case**: Custom change detection logic, especially when you need to detect changes that Angular's default or `OnPush` strategy might miss (e.g., mutable object properties). **Use with caution** as it runs very frequently and can impact performance significantly if not optimized.

*   **`ngAfterContentInit()`**:
    *   **When**: Called once after Angular projects external content (`<ng-content>`) into the component's view.
    *   **Use Case**: Initialize content that has been projected into the component. Access projected children using `@ContentChild` or `@ContentChildren`.

*   **`ngAfterContentChecked()`**:
    *   **When**: Called after `ngAfterContentInit` and after every subsequent `ngDoCheck`.
    *   **Use Case**: Perform actions after the projected content has been checked by Angular's change detection mechanism.

*   **`ngAfterViewInit()`**:
    *   **When**: Called once after Angular initializes the component's view and its child views (components/directives).
    *   **Use Case**: Perform initializations that require direct access to the component's template elements or child components using `@ViewChild` or `@ViewChildren`.

*   **`ngAfterViewChecked()`**:
    *   **When**: Called after `ngAfterViewInit` and after every subsequent `ngDoCheck`.
    *   **Use Case**: Perform actions after the component's view and its children's views have been checked by Angular's change detection mechanism.

*   **`ngOnDestroy()`**:
    *   **When**: Called once, just before Angular destroys the component/directive.
    *   **Use Case**: Cleanup tasks. **Crucial** for unsubscribing from Observables, detaching event handlers, clearing timers (`setTimeout`, `setInterval`), and releasing any resources allocated by the component to prevent memory leaks.

```typescript
// lifecycle-logger.component.ts
import {
  Component, Input, OnChanges, OnInit, DoCheck, AfterContentInit,
  AfterContentChecked, AfterViewInit, AfterViewChecked, OnDestroy, SimpleChanges
} from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-lifecycle-logger',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="lifecycle-box">
      <h3>Lifecycle Logger</h3>
      <p>Input Message: {{ message }}</p>
      <ng-content></ng-content> <!-- For projected content -->
    </div>
  `,
  styles: [`
    .lifecycle-box { border: 1px solid #007bff; padding: 10px; margin-bottom: 10px; background-color: #e6f2ff; }
  `]
})
export class LifecycleLoggerComponent implements OnChanges, OnInit, DoCheck,
  AfterContentInit, AfterContentChecked, AfterViewInit, AfterViewChecked, OnDestroy {

  @Input() message: string = '';
  private timer: any;

  constructor() {
    console.log('--- LifecycleLoggerComponent: constructor');
    // Don't do heavy work here, inputs are not yet available
  }

  ngOnChanges(changes: SimpleChanges): void {
    console.log('--- LifecycleLoggerComponent: ngOnChanges', changes);
    if (changes['message']) {
      console.log(`  Message changed from "${changes['message'].previousValue}" to "${changes['message'].currentValue}"`);
    }
  }

  ngOnInit(): void {
    console.log('--- LifecycleLoggerComponent: ngOnInit');
    this.timer = setInterval(() => console.log('  LifecycleLoggerComponent: Interval tick'), 5000);
  }

  ngDoCheck(): void {
    // console.log('--- LifecycleLoggerComponent: ngDoCheck'); // Uncomment to see how often this fires
  }

  ngAfterContentInit(): void {
    console.log('--- LifecycleLoggerComponent: ngAfterContentInit');
  }

  ngAfterContentChecked(): void {
    // console.log('--- LifecycleLoggerComponent: ngAfterContentChecked');
  }

  ngAfterViewInit(): void {
    console.log('--- LifecycleLoggerComponent: ngAfterViewInit');
  }

  ngAfterViewChecked(): void {
    // console.log('--- LifecycleLoggerComponent: ngAfterViewChecked');
  }

  ngOnDestroy(): void {
    console.log('--- LifecycleLoggerComponent: ngOnDestroy');
    clearInterval(this.timer); // Crucial cleanup
    // Unsubscribe from Observables, etc.
  }
}
```
```html
<!-- Parent component usage of LifecycleLoggerComponent -->
<!--
<app-lifecycle-logger [message]="parentMessage">
  <p>This is projected content from parent.</p>
</app-lifecycle-logger>
<button (click)="changeParentMessage()">Change Parent Message</button>
-->
```

---

### 3. Component Communication Patterns
Components often need to interact. Angular provides several patterns for this.

#### a. Parent to Child: `@Input()`
The most common way to pass data from a parent component to a child component.

```typescript
// parent.component.ts
import { Component } from '@angular/core';
import { ChildComponent } from './child.component'; // Child is standalone

@Component({
  selector: 'app-parent',
  standalone: true,
  imports: [ChildComponent],
  template: `
    <h2>Parent Component</h2>
    <input [(ngModel)]="parentData" placeholder="Enter data for child">
    <app-child [dataFromParent]="parentData" [counter]="clickCounter"></app-child>
  `
})
export class ParentComponent {
  parentData: string = 'Initial message';
  clickCounter: number = 0;
  // (ngModel requires FormsModule import in standalone)
}
```
```typescript
// child.component.ts
import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';

@Component({
  selector: 'app-child',
  standalone: true,
  template: `
    <div>
      <h3>Child Component</h3>
      <p>Received from parent: <strong>{{ dataFromParent }}</strong></p>
      <p>Parent Counter: {{ counter }}</p>
    </div>
  `
})
export class ChildComponent implements OnChanges {
  @Input() dataFromParent: string = '';
  @Input() counter: number = 0;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['dataFromParent']) {
      console.log('Child: dataFromParent changed to', changes['dataFromParent'].currentValue);
    }
    if (changes['counter']) {
      console.log('Child: counter changed to', changes['counter'].currentValue);
    }
  }
}
```

#### b. Child to Parent: `@Output()` with `EventEmitter`
The standard way for a child component to send data or notify an event to its parent.

```typescript
// child.component.ts (revisited)
import { Component, Output, EventEmitter } from '@angular/core';

@Component({
  selector: 'app-child',
  standalone: true,
  template: `
    <div>
      <h3>Child Component</h3>
      <button (click)="notifyParent()">Notify Parent</button>
    </div>
  `
})
export class ChildComponent {
  @Output() childEvent = new EventEmitter<string>(); // Emits a string payload

  notifyParent(): void {
    this.childEvent.emit('Hello from child!');
  }
}
```
```typescript
// parent.component.ts (revisited)
import { Component } from '@angular/core';
import { ChildComponent } from './child.component';

@Component({
  selector: 'app-parent',
  standalone: true,
  imports: [ChildComponent],
  template: `
    <h2>Parent Component</h2>
    <app-child (childEvent)="handleChildEvent($event)"></app-child>
    <p *ngIf="messageFromChild">Message from Child: {{ messageFromChild }}</p>
  `
})
export class ParentComponent {
  messageFromChild: string = '';

  handleChildEvent(message: string): void {
    this.messageFromChild = message;
    console.log('Parent received:', message);
  }
}
```

#### c. Parent Accessing Child: `@ViewChild()` / `@ViewChildren()`
Allows a parent component to get a direct reference to a child component instance or a DOM element in its own template.

*   **`@ViewChild()`**: For a single instance.
*   **`@ViewChildren()`**: For multiple instances (returns a `QueryList`).

```typescript
// child-input.component.ts
import { Component, ElementRef, ViewChild, AfterViewInit } from '@angular/core';

@Component({
  selector: 'app-child-input',
  standalone: true,
  template: `
    <input type="text" #myInput placeholder="Type something">
    <button (click)="focusInput()">Focus</button>
  `
})
export class ChildInputComponent implements AfterViewInit {
  @ViewChild('myInput') inputElement!: ElementRef<HTMLInputElement>;

  ngAfterViewInit(): void {
    // console.log('ChildInputComponent input:', this.inputElement.nativeElement);
  }

  focusInput(): void {
    this.inputElement.nativeElement.focus();
  }

  getValue(): string {
    return this.inputElement.nativeElement.value;
  }
}
```
```typescript
// parent.component.ts (revisited)
import { Component, ViewChild, AfterViewInit } from '@angular/core';
import { ChildInputComponent } from './child-input.component';

@Component({
  selector: 'app-parent',
  standalone: true,
  imports: [ChildInputComponent],
  template: `
    <h2>Parent Component</h2>
    <app-child-input></app-child-input>
    <button (click)="accessChildInput()">Access Child Input</button>
  `
})
export class ParentComponent implements AfterViewInit {
  @ViewChild(ChildInputComponent) childInputComponent!: ChildInputComponent;

  ngAfterViewInit(): void {
    // This is the earliest point where childInputComponent will be defined
    console.log('Parent: Child input component is available.');
  }

  accessChildInput(): void {
    this.childInputComponent.focusInput();
    alert('Value from child input: ' + this.childInputComponent.getValue());
  }
}
```

#### d. Parent Accessing Projected Content: `@ContentChild()` / `@ContentChildren()`
Allows a component to get a reference to projected content (`<ng-content>`).

*   **`@ContentChild()`**: For a single instance of projected content.
*   **`@ContentChildren()`**: For multiple instances (returns a `QueryList`).

```typescript
// projectable.component.ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-projectable',
  standalone: true,
  template: `<h3>I am a projectable component.</h3>`
})
export class ProjectableComponent {}

// content-host.component.ts
import { Component, ContentChild, AfterContentInit } from '@angular/core';
import { ProjectableComponent } from './projectable.component';

@Component({
  selector: 'app-content-host',
  standalone: true,
  imports: [ProjectableComponent],
  template: `
    <div class="content-host">
      <h4>Content Host Component</h4>
      <ng-content></ng-content> <!-- Project content here -->
      <button (click)="interactWithProjected()">Interact with Projected</button>
    </div>
  `,
  styles: [`
    .content-host { border: 2px solid purple; padding: 10px; margin-top: 10px; }
  `]
})
export class ContentHostComponent implements AfterContentInit {
  @ContentChild(ProjectableComponent) projectedComponent!: ProjectableComponent;

  ngAfterContentInit(): void {
    if (this.projectedComponent) {
      console.log('ContentHost: Projected component found!', this.projectedComponent);
    }
  }

  interactWithProjected(): void {
    if (this.projectedComponent) {
      alert('Interacting with projected component from ContentHost!');
      // this.projectedComponent.someMethod(); // Can call methods if available
    } else {
      alert('No ProjectableComponent was projected!');
    }
  }
}
```
```html
<!-- parent-of-content-host.component.ts template -->
<!--
<app-content-host>
  <app-projectable></app-projectable> // This component is projected
  <p>Some plain text content.</p>
</app-content-host>
-->
```

#### e. Unrelated Components: Services
For communication between components that do not have a direct parent-child relationship (e.g., sibling components, or components in entirely different parts of the application), a shared service is the best pattern.
*(See "Dependency Injection" and "State Management" topics for detailed examples)*

---

### 4. Host Bindings and Host Listeners
These decorators allow a component or directive to interact directly with its host element (the DOM element it's attached to).

#### a. `@HostBinding('target-property')`
Binds a property of the host element to a property of the component/directive class. Useful for dynamically changing the host element's attributes, styles, or classes.

```typescript
// highlight.directive.ts (revisited)
import { Directive, HostBinding, HostListener, Input } from '@angular/core';

@Directive({
  selector: '[appHighlight]',
  standalone: true
})
export class HighlightDirective {
  @Input('appHighlight') highlightColor: string = 'yellow';
  @HostBinding('style.backgroundColor') backgroundColor: string = '';
  @HostBinding('class.highlighted') isHighlighted: boolean = false;

  @HostListener('mouseenter') onMouseEnter() {
    this.backgroundColor = this.highlightColor;
    this.isHighlighted = true;
  }

  @HostListener('mouseleave') onMouseLeave() {
    this.backgroundColor = '';
    this.isHighlighted = false;
  }
}
```

#### b. `@HostListener('event-name', ['$event'])`
Listens for events on the host element and executes a method when the event occurs.

```typescript
// host-listener.component.ts
import { Component, HostListener } from '@angular/core';

@Component({
  selector: 'app-host-listener',
  standalone: true,
  template: `
    <div class="clickable-box">
      Click me or press 'Enter'
      <p>Last event: {{ lastEvent }}</p>
    </div>
  `,
  styles: [`
    .clickable-box { border: 2px dashed red; padding: 20px; cursor: pointer; }
  `]
})
export class HostListenerComponent {
  lastEvent: string = 'None';

  @HostListener('click', ['$event'])
  onClick(event: MouseEvent): void {
    this.lastEvent = `Click at (${event.clientX}, ${event.clientY})`;
  }

  @HostListener('keydown.enter') // Listen specifically for 'Enter' key press on the host
  onEnter(): void {
    this.lastEvent = `Enter key pressed`;
  }
}
```

---

### 5. Dynamic Component Loading with `ViewContainerRef`
In modern Angular (post `ComponentFactoryResolver`), dynamic component creation is simplified using `ViewContainerRef` and the `createComponent()` method. This allows you to add components to the DOM programmatically at runtime.

```typescript
// dynamic-child.component.ts
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-dynamic-child',
  standalone: true,
  template: `
    <div class="dynamic-child-box">
      <h4>Dynamic Child Component</h4>
      <p>{{ data }}</p>
    </div>
  `,
  styles: [`
    .dynamic-child-box { border: 1px solid green; padding: 10px; margin-top: 5px; background-color: #e0ffe0; }
  `]
})
export class DynamicChildComponent {
  @Input() data: string = 'Default Dynamic Data';
}

// dynamic-loader.component.ts
import { Component, ViewChild, ViewContainerRef } from '@angular/core';
import { DynamicChildComponent } from './dynamic-child.component';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-dynamic-loader',
  standalone: true,
  imports: [CommonModule],
  template: `
    <h2>Dynamic Component Loader</h2>
    <button (click)="addDynamicComponent()">Add Dynamic Component</button>
    <button (click)="clearDynamicComponents()">Clear All</button>
    <div #container>
      <!-- Dynamic components will be inserted here -->
    </div>
  `
})
export class DynamicLoaderComponent {
  @ViewChild('container', { read: ViewContainerRef }) container!: ViewContainerRef;
  private componentCounter = 0;

  constructor() { }

  addDynamicComponent(): void {
    this.componentCounter++;
    // Create the component
    const componentRef = this.container.createComponent(DynamicChildComponent);
    // Pass data to its @Input
    componentRef.instance.data = `Dynamically loaded component #${this.componentCounter}`;
    // You can also subscribe to its @Output events here:
    // componentRef.instance.someOutput.subscribe(value => console.log(value));
  }

  clearDynamicComponents(): void {
    this.container.clear();
    this.componentCounter = 0;
  }
}
```

---

### 6. Content Projection (`<ng-content>`)
Content projection (or transclusion) is a powerful pattern for creating reusable components. It allows you to "project" HTML content from a parent component into a specified slot within a child component's template.

#### a. Single-Slot Content Projection
A single `<ng-content>` tag acts as a placeholder for any content passed into the component.

```typescript
// card.component.ts
import { Component } from '@angular/core';

@Component({
  selector: 'app-card',
  standalone: true,
  template: `
    <div class="card">
      <div class="card-header"><ng-content select="[header]"></ng-content></div>
      <div class="card-body"><ng-content></ng-content></div> <!-- Default slot -->
      <div class="card-footer"><ng-content select="[footer]"></ng-content></div>
    </div>
  `,
  styles: [`
    .card { border: 1px solid #ddd; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); margin: 10px; padding: 15px; }
    .card-header { font-weight: bold; margin-bottom: 10px; border-bottom: 1px solid #eee; padding-bottom: 5px; }
    .card-body { margin-bottom: 10px; }
    .card-footer { font-size: 0.9em; color: #666; border-top: 1px solid #eee; padding-top: 5px; }
  `]
})
export class CardComponent {}
```

#### b. Multi-Slot Content Projection (`select` attribute)
Using the `select` attribute on `<ng-content>`, you can create multiple named slots, allowing the parent to project specific content into specific areas. The `select` attribute takes a CSS selector.

```html
<!-- parent-using-card.component.html -->
<app-card>
  <h3 header>My Card Title</h3> <!-- This goes into <ng-content select="[header]"> -->
  <p>This is the main content of the card.</p> <!-- This goes into the default <ng-content> -->
  <small footer>Card created on {{ today | date }}</small> <!-- This goes into <ng-content select="[footer]"> -->
</app-card>
```

---

## The "Industry" Way
-   **Prefer Standalone Components**: Modern Angular favors standalone components, directives, and pipes to simplify structure and improve build optimization.
-   **Clean Lifecycle Hooks**: Use `ngOnInit` for component initialization and `ngOnDestroy` for cleanup. Avoid `ngDoCheck` unless absolutely necessary for complex custom change detection.
-   **Unidirectional Data Flow**: Stick to `@Input` for parent-to-child and `@Output` for child-to-parent communication. This makes component interactions predictable and debuggable.
-   **Services for Shared State**: For communication between unrelated components or for managing global/feature state, use services (often with RxJS `BehaviorSubject`s or NgRx).
-   **`async` Pipe & `takeUntilDestroyed()`**: Use these for managing Observable subscriptions in templates and components to prevent memory leaks.
-   **Content Projection for Reusability**: Design components with `<ng-content>` to make them more flexible and reusable across different contexts.
-   **`ViewContainerRef.createComponent` for Dynamic UI**: When you need to programmatically add or remove components at runtime, use `ViewContainerRef` rather than `ComponentFactoryResolver`.

---

## Common Pitfalls
-   **Subscription Leaks**: Not unsubscribing from Observables in `ngOnDestroy` is a classic memory leak source.
-   **`ExpressionChangedAfterItHasBeenCheckedError`**: This common error occurs when an expression's value changes *after* Angular has already checked it during a single change detection cycle. Often happens when a parent tries to update a child's input based on a value that the child itself just updated (e.g., via `@ViewChild` access in `ngAfterViewInit`). **Solution**: Run another change detection cycle (`cdr.detectChanges()`) or defer the change.
-   **Over-using `ViewChild`**: While useful, excessive `ViewChild` usage creates tight coupling between parent and child, making components less reusable. Prefer `@Input`/`@Output`.
-   **Mutating `@Input` Properties**: Never directly modify an `@Input()` property from within a child component. This breaks unidirectional data flow. Instead, emit an `@Output()` event for the parent to update its own state.
-   **Misusing `ngDoCheck`**: Firing too frequently, `ngDoCheck` can cause performance bottlenecks if logic within it is not extremely lean.
-   **Direct DOM Manipulation**: Avoid using `ElementRef.nativeElement` directly for DOM manipulation unless absolutely necessary (e.g., integrating a 3rd party library) and always prefer `Renderer2` for safer, platform-agnostic operations.
-   **Complex Templates**: Overly complex templates with too many nested directives or deep conditional logic can become hard to read and debug. Break them down into smaller components.
