# Angular Fundamentals and Architecture (v17+)

## Core Concept
Angular is a powerful, open-source framework developed by Google for building single-page applications (SPAs) and complex web applications. It provides a structured approach to development, leveraging a component-based architecture and TypeScript, to create maintainable and scalable applications.

### 1. What is Angular? History, Versions, and AngularJS Differences

#### Angular's Identity
Angular is a **component-based framework** for building scalable web applications. It provides a robust structure, leverages TypeScript for type safety, and offers a rich set of tools and features out-of-the-box (e.g., routing, state management with RxJS, dependency injection).

#### Brief History & Versions
-   **AngularJS (1.x)**: The original framework released in 2010. It was controller-based, used JavaScript, and implemented two-way data binding with "scopes." It revolutionized front-end development but faced challenges with performance and complexity in large applications.
-   **Angular 2+ (Simply "Angular")**: A complete rewrite of AngularJS, released in 2016. It moved to a component-based architecture, embraced TypeScript, adopted a modern CLI, and was designed for performance and scalability. All versions since then (e.g., Angular 10, 15, 17) are simply "Angular," indicating continuous evolution rather than another complete rewrite.

#### Key Differences from AngularJS:
| Feature             | AngularJS (1.x)                            | Angular (2+)                                    |
| :------------------ | :----------------------------------------- | :---------------------------------------------- |
| **Architecture**    | MVC (Model-View-Controller), Controller-based | Component-based                                 |
| **Language**        | JavaScript                                 | TypeScript (Superset of JavaScript)             |
| **Data Binding**    | Two-way data binding via `$scope`          | One-way data flow primarily, two-way opt-in     |
| **Dependency Inj.** | String-based                               | Hierarchical, token-based (better tree-shaking) |
| **Directives**      | Used for almost everything                 | Components are specialized directives, others exist |
| **Performance**     | Slower change detection (dirty checking)   | Faster change detection (unidirectional, Zones/Signals) |
| **CLI**             | No official CLI                            | Official and robust Angular CLI                 |
| **Mobile Focus**    | Not primarily mobile-focused               | Designed with mobile development in mind        |

---

### 2. Key Building Blocks & Concepts

#### a. Components
Components are the fundamental building blocks of an Angular application. They have the logic, data, and UI for a specific part of the screen. A component is essentially a class decorated with `@Component()`.

```typescript
// app.component.ts (Example of a root component)
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common'; // Needed for *ngIf, *ngFor in standalone components
import { CustomButtonComponent } from './custom-button.component'; // Import standalone child component

@Component({
  selector: 'app-root', // CSS selector to use this component in HTML
  standalone: true,     // Marks this as a standalone component (Angular 17+)
  imports: [CommonModule, CustomButtonComponent], // Dependencies for standalone component
  template: `            <!-- Inline HTML template -->
    <h1>{{ title }}</h1>
    <p>Welcome to Angular fundamentals!</p>
    
    <button (click)="greet()">Say Hello</button>
    <app-custom-button [buttonText]="'Click Me'" (buttonClicked)="handleButtonClick()"></app-custom-button>

    <div *ngIf="showDetails">
      <p>Here are some details.</p>
    </div>

    <ul>
      <li *ngFor="let item of items">{{ item }}</li>
    </ul>
  `,
  styles: [`             /* Inline CSS styles */
    h1 { color: #3f51b5; }
    p { font-family: sans-serif; }
  `]
})
export class AppComponent {
  title = 'Angular Fundamentals';
  showDetails = true;
  items = ['Item 1', 'Item 2', 'Item 3'];

  greet(): void {
    alert('Hello from Angular!');
  }

  handleButtonClick(): void {
    console.log('Custom button clicked!');
  }
}
```
```typescript
// custom-button.component.ts (Example of a child standalone component)
import { Component, Input, Output, EventEmitter } from '@angular/core';

@Component({
  selector: 'app-custom-button',
  standalone: true,
  template: `
    <button (click)="onClick()">{{ buttonText }}</button>
  `,
  styles: [`
    button {
      background-color: #4CAF50; /* Green */
      border: none;
      color: white;
      padding: 15px 32px;
      text-align: center;
      text-decoration: none;
      display: inline-block;
      font-size: 16px;
      margin: 4px 2px;
      cursor: pointer;
    }
  `]
})
export class CustomButtonComponent {
  @Input() buttonText: string = 'Default Button';
  @Output() buttonClicked = new EventEmitter<void>();

  onClick(): void {
    this.buttonClicked.emit();
  }
}
```

#### b. Templates
Templates are the HTML views that define a component's UI. Angular extends standard HTML with template syntax to enable data binding, directives, and more.

*   **Template Syntax**:
    *   **Interpolation `{{ ... }}`**: Displays component property values in the view.
    *   **Property Binding `[property]="expression"`**: Passes data from the component class to the HTML element's property or another component's `@Input`.
    *   **Event Binding `(event)="handler()"`**: Responds to events from the HTML element or another component's `@Output`.
    *   **Two-Way Binding `[(ngModel)]="property"`**: A syntactic sugar for combining property and event binding, commonly used with form elements. Requires `FormsModule` or `ReactiveFormsModule`.
    *   **`*` for Structural Directives**: Special syntax for directives that change the DOM layout (e.g., `*ngIf`, `*ngFor`).
    *   **`#` Template Reference Variables**: A way to get a direct reference to a DOM element or an Angular component/directive instance within the template.

#### c. Directives
Directives are classes that add extra behavior to elements in your Angular applications. Components are a special kind of directive.

##### i. Structural Directives
These directives change the DOM layout by adding, removing, or manipulating elements and their sub-trees. They are prefixed with an asterisk `*`.

*   **`*ngIf`**: Conditionally adds or removes an element from the DOM.
    ```html
    <div *ngIf="isLoggedIn; else loggedOut">
      Welcome, User!
    </div>
    <ng-template #loggedOut>
      <div>Please log in.</div>
    </ng-template>
    ```
*   **`*ngFor`**: Repeats a section of HTML for each item in a collection.
    ```html
    <ul>
      <li *ngFor="let product of products; let i = index; first as isFirst; last as isLast; odd as isOdd; even as isEven;">
        <span *ngIf="isFirst">First:</span>
        <span *ngIf="isLast">Last:</span>
        {{ i + 1 }}. {{ product.name }} <span *ngIf="isOdd">(Odd row)</span>
      </li>
    </ul>
    ```
    ```typescript
    // In component.ts
    products = [{ name: 'Laptop' }, { name: 'Keyboard' }, { name: 'Mouse' }];
    ```
*   **`[ngSwitch]` / `*ngSwitchCase` / `*ngSwitchDefault`**: Similar to a switch statement, conditionally renders elements based on a match.
    ```html
    <div [ngSwitch]="userRole">
      <div *ngSwitchCase="'admin'">Admin Panel</div>
      <div *ngSwitchCase="'editor'">Editor Tools</div>
      <div *ngSwitchDefault>Guest View</div>
    </div>
    ```

##### ii. Attribute Directives
These directives change the appearance or behavior of a DOM element, component, or another directive. They are applied as attributes to an element.

*   **`[ngClass]`**: Dynamically adds and removes CSS classes.
    ```html
    <!-- Via object: key is class name, value is boolean expression -->
    <div [ngClass]="{ 'active': isActive, 'highlight': hasHighlight }">Item</div>

    <!-- Via array: list of class names -->
    <div [ngClass]="['status-{{status}}', 'large-font']">Item</div>
    ```
    ```typescript
    // In component.ts
    isActive = true;
    hasHighlight = false;
    status = 'pending';
    ```
*   **`[ngStyle]`**: Dynamically adds and removes inline CSS styles.
    ```html
    <!-- Via object: key is style property, value is style value -->
    <div [ngStyle]="{'background-color': bgColor, 'font-size.px': fontSize}">Styled Text</div>
    ```
    ```typescript
    // In component.ts
    bgColor = 'lightblue';
    fontSize = 24;
    ```

##### iii. Custom Attribute Directives
You can create your own directives to encapsulate reusable DOM behavior.

```typescript
// highlight.directive.ts
import { Directive, ElementRef, HostListener, Input } from '@angular/core';

@Directive({
  selector: '[appHighlight]', // CSS selector to apply this directive
  standalone: true            // Standalone directive (Angular 17+)
})
export class HighlightDirective {
  @Input('appHighlight') highlightColor: string = 'yellow'; // Input property for directive

  constructor(private el: ElementRef) { }

  @HostListener('mouseenter') onMouseEnter() {
    this.highlight(this.highlightColor);
  }

  @HostListener('mouseleave') onMouseLeave() {
    this.highlight('');
  }

  private highlight(color: string) {
    this.el.nativeElement.style.backgroundColor = color;
  }
}
```
```html
<!-- Usage in a component's template -->
<p appHighlight="cyan">This text will be highlighted on hover with cyan.</p>
<p appHighlight>This text will be highlighted on hover with default yellow.</p>

<!-- To use this in a standalone component, import it: -->
<!-- @Component({ standalone: true, imports: [HighlightDirective], ... }) -->
```

#### d. Pipes
Pipes are used to transform data before displaying it in the template. They are declared with the `|` symbol.

##### i. Built-in Pipes
Angular provides several common pipes.

*   **`date`**: Formats a date value according to locale rules.
    ```html
    <p>{{ todayDate | date:'short' }}</p>       <!-- Output: 2/20/26, 12:00 AM -->
    <p>{{ todayDate | date:'fullDate' }}</p>    <!-- Output: Thursday, February 20, 2026 -->
    ```
    ```typescript
    // In component.ts
    todayDate = new Date(2026, 1, 20); // Feb 20, 2026
    ```
*   **`currency`**: Formats a number as a currency value.
    ```html
    <p>{{ price | currency:'USD':'symbol':'1.2-2' }}</p> <!-- Output: $1,234.57 -->
    ```
    ```typescript
    // In component.ts
    price = 1234.567;
    ```
*   **`uppercase` / `lowercase`**: Transforms text to upper or lower case.
    ```html
    <p>{{ 'hello world' | uppercase }}</p> <!-- Output: HELLO WORLD -->
    ```
*   **`json`**: Converts a JavaScript object to a JSON string.
    ```html
    <pre>{{ user | json }}</pre>
    ```
    ```typescript
    // In component.ts
    user = { id: 1, name: 'Alice', email: 'alice@example.com' };
    ```
*   **Chaining Pipes**: You can chain multiple pipes together.
    ```html
    <p>{{ 'Angular rocks' | uppercase | slice:0:7 }}</p> <!-- Output: ANGULAR -->
    ```

##### ii. Custom Pipes
You can create your own pipes for custom data transformations.

```typescript
// reverse-string.pipe.ts
import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'reverseString',
  standalone: true // Standalone pipe (Angular 17+)
})
export class ReverseStringPipe implements PipeTransform {
  transform(value: string): string {
    if (!value) return '';
    return value.split('').reverse().join('');
  }
}
```
```html
<!-- Usage in a component's template -->
<p>{{ 'hello' | reverseString }}</p> <!-- Output: olleh -->

<!-- To use this in a standalone component, import it: -->
<!-- @Component({ standalone: true, imports: [ReverseStringPipe], ... }) -->
```

#### e. Services
Services are singleton classes that encapsulate business logic, data access, or any functionality that isn't directly related to the UI. They are designed to be injected into components and other services.

```typescript
// logger.service.ts
import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root' // Makes the service a singleton available throughout the app
})
export class LoggerService {
  log(message: string): void {
    const timestamp = new Date().toLocaleString();
    console.log(`[${timestamp}] ${message}`);
  }

  error(message: string): void {
    const timestamp = new Date().toLocaleString();
    console.error(`[${timestamp}] ERROR: ${message}`);
  }
}
```

#### f. Dependency Injection (DI)
DI is a design pattern used to increase modularity and testability. Angular has its own DI system that supplies components with the services they need.

*   **How it works**: Angular's injector creates an instance of the service and injects it into the component's constructor when the component is created.
*   **`@Injectable()`**: Marks a class as an injectable service. `providedIn: 'root'` is the modern way to provide a service, making it a singleton across the application.
*   **Constructor Injection**: The most common way to inject dependencies.
    ```typescript
    // In a component or another service
    import { Component } from '@angular/core';
    import { LoggerService } from './logger.service';

    @Component({ /* ... */ })
    export class MyComponent {
      constructor(private logger: LoggerService) { // Angular injects LoggerService here
        this.logger.log('MyComponent initialized.');
      }
    }
    ```

#### g. Standalone Components, Directives, and Pipes (Angular 14+)
This is a significant architectural shift in modern Angular. Standalone components, directives, and pipes can be used directly without being declared in an `NgModule`. This reduces boilerplate, improves tree-shaking, and simplifies the mental model of application structure.

*   **Declaration**: Simply add `standalone: true` to the `@Component`, `@Directive`, or `@Pipe` decorator.
*   **Dependencies**: Explicitly import any standalone dependencies (other standalone components, directives, pipes, or NgModules) directly into the `imports` array of the standalone component.

```typescript
// main.ts (Bootstrap a standalone application)
import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app.component';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes'; // Assuming app.routes.ts defines routes

bootstrapApplication(AppComponent, {
  providers: [
    provideRouter(routes) // Provide routing for standalone app
  ]
}).catch(err => console.error(err));
```
*(See `app.component.ts` and `custom-button.component.ts` examples above for standalone component declaration and imports.)*

#### h. Modules (`NgModule`) - Traditional Approach
Before standalone components, `NgModules` were mandatory for organizing Angular applications. While still supported, standalone components are often preferred for new development.

*   **`@NgModule()`**: A decorator that defines an Angular module. It takes a metadata object describing the module.
    *   `declarations`: Components, directives, and pipes that belong to this module.
    *   `imports`: Other `NgModules` whose exported classes are needed by components in *this* module.
    *   `providers`: Services that the injector should know about for this module.
    *   `bootstrap`: The root component(s) that Angular should bootstrap when this module is bootstrapped.
*   **Feature Modules**: Used to organize functionality by feature, typically lazy-loaded.

```typescript
// app.module.ts (Traditional root module - for context if not using standalone)
import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { AppComponent } from './app.component';
import { HighlightDirective } from './highlight.directive'; // Declare if not standalone
import { ReverseStringPipe } from './reverse-string.pipe'; // Declare if not standalone
import { FormsModule } from '@angular/forms'; // Required for ngModel

@NgModule({
  declarations: [ // Components, Directives, Pipes belonging to this module
    AppComponent,
    // HighlightDirective, // If not standalone
    // ReverseStringPipe, // If not standalone
  ],
  imports: [      // Other modules whose exported components/directives/pipes are needed
    BrowserModule,
    FormsModule   // For two-way data binding [(ngModel)]
  ],
  providers: [],  // Services
  bootstrap: [AppComponent] // Root component to start the application
})
export class AppModule { }
```

#### i. Metadata/Decorators
Decorators (`@Component`, `@Directive`, `@Injectable`, `@NgModule`, etc.) are TypeScript features that attach metadata to classes, properties, or methods. Angular uses this metadata to configure how a class should be processed and used by the framework.

*   **`@Component`**: Defines a class as an Angular component.
*   **`@Directive`**: Defines a class as an Angular directive.
*   **`@Pipe`**: Defines a class as an Angular pipe.
*   **`@Injectable`**: Defines a class as an Angular service that can be injected.
*   **`@Input` / `@Output`**: Define properties for data flow between components.

---

### 3. Data Binding
Data binding is the communication between your component's business logic (TypeScript class) and its view (HTML template).

#### a. Interpolation `{{ expression }}`
Displays a component property value in the template. Unidirectional (component to view).
```html
<p>Current count: {{ counter }}</p>
```
```typescript
// In component.ts
counter = 0;
```

#### b. Property Binding `[property]="expression"`
Binds a component property to a DOM element property or an `@Input` of another component. Unidirectional (component to view).
```html
<img [src]="imageUrl" [alt]="imageAltText">
<app-child-component [dataFromParent]="parentMessage"></app-child-component>
```
```typescript
// In component.ts
imageUrl = 'assets/logo.png';
imageAltText = 'Angular Logo';
parentMessage = 'Hello from Parent!';
```

#### c. Event Binding `(event)="handler()"`
Responds to events raised by HTML elements or `@Output`s of child components. Unidirectional (view to component).
```html
<button (click)="saveData()">Save</button>
<input (input)="onInputChanged($event)">
<app-child-component (dataOutput)="handleChildData($event)"></app-child-component>
```
```typescript
// In component.ts
saveData(): void { /* ... */ }
onInputChanged(event: Event): void {
  console.log((event.target as HTMLInputElement).value);
}
handleChildData(data: any): void {
  console.log('Received from child:', data);
}
```

#### d. Two-Way Binding `[(ngModel)]="property"`
A convenient syntax for combining property binding and event binding, primarily used with form elements. Requires `FormsModule` (for `ngModel`).
```html
<input [(ngModel)]="userName">
<p>Hello, {{ userName }}!</p>
```
```typescript
// In component.ts
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms'; // Don't forget to import FormsModule in standalone imports or NgModule imports

@Component({
  selector: 'app-two-way-binding',
  standalone: true,
  imports: [FormsModule],
  template: `
    <input [(ngModel)]="userName" placeholder="Enter your name">
    <p>Hello, {{ userName }}!</p>
  `,
})
export class TwoWayBindingComponent {
  userName = 'Guest';
}
```

---

### 4. Angular CLI
The Angular CLI (Command Line Interface) is a powerful tool for developing Angular applications. It automates tasks like project creation, component/service generation, building, and serving.

#### Common Commands:
*   **`ng new <project-name>`**: Creates a new Angular workspace and application.
    ```bash
    ng new my-new-app --standalone --routing --style=scss
    ```
*   **`ng generate <schematic> [name] [options]` (or `ng g`)**: Generates and/or modifies files based on a schematic.
    *   `ng g c my-component`: Generates a component.
    *   `ng g s my-service`: Generates a service.
    *   `ng g d my-directive`: Generates a directive.
    *   `ng g p my-pipe`: Generates a pipe.
    *   `ng g route <name> --module=app`: Generates a route configuration.
    ```bash
    ng g c user-profile --standalone --skip-tests
    ng g s auth --skip-tests --providedIn=root
    ```
*   **`ng serve`**: Builds and serves the application locally, watching for changes.
    ```bash
    ng serve --open # Opens the browser to http://localhost:4200
    ```
*   **`ng build`**: Compiles an Angular application into an output directory, ready for deployment.
    ```bash
    ng build --configuration=production --output-path dist/my-app
    ```
*   **`ng test`**: Runs unit tests.
*   **`ng lint`**: Runs linting tools (e.g., ESLint) on Angular app code.

---

### 5. TypeScript Basics in Angular
TypeScript is a typed superset of JavaScript that compiles to plain JavaScript. Angular is built with TypeScript, and using it brings significant benefits for large-scale applications.

#### Angular's Leverage of TypeScript:
*   **Static Typing**: Catches errors during development (compile-time) rather than at runtime.
    ```typescript
    interface User {
      id: number;
      name: string;
      email?: string; // Optional property
    }

    let newUser: User = { id: 1, name: 'Alice' };
    // newUser.age = 30; // Error: Property 'age' does not exist on type 'User'
    ```
*   **Interfaces**: Define the shape of objects, ensuring consistency.
*   **Classes**: Used for components, services, directives, etc., providing object-oriented structure.
*   **Decorators**: As seen with `@Component`, `@Injectable`, etc., decorators provide a way to add metadata to classes and their members, configuring Angular's runtime behavior.
*   **Enums**: Define a set of named constants.
    ```typescript
    enum UserRole {
      Admin = 'admin',
      Editor = 'editor',
      Viewer = 'viewer'
    }

    let currentRole: UserRole = UserRole.Admin;
    ```
*   **Generics**: Allow writing type-safe reusable components.
    ```typescript
    function identity<T>(arg: T): T {
      return arg;
    }
    let output = identity<string>("myString"); // Type of output is string
    ```

---

### 6. Component Lifecycle Hooks
Angular provides lifecycle hooks, which are methods that Angular calls at specific stages of a component's or directive's life cycle.

*   **`ngOnChanges(changes: SimpleChanges)`**: Called after a component's (or directive's) data-bound input properties change. Receives a `SimpleChanges` object mapping changed property names to their current and previous values.
*   **`ngOnInit()`**: Called once, after the first `ngOnChanges`. Used for initialization logic that doesn't depend on input properties, or when input properties are already set.
*   **`ngDoCheck()`**: Called during every change detection run, immediately after `ngOnChanges` and `ngOnInit`. Use with caution as it can impact performance.
*   **`ngAfterContentInit()`**: Called once after Angular projects external content into the component's view.
*   **`ngAfterContentChecked()`**: Called after `ngAfterContentInit` and after every subsequent `ngDoCheck`.
*   **`ngAfterViewInit()`**: Called once after Angular initializes the component's views and child views. Access child components/elements using `@ViewChild` here.
*   **`ngAfterViewChecked()`**: Called after `ngAfterViewInit` and after every subsequent `ngDoCheck`.
*   **`ngOnDestroy()`**: Called once, just before Angular destroys the component/directive. Used for cleanup (e.g., unsubscribing from Observables, detaching event handlers).

```typescript
// lifecycle.component.ts
import {
  Component, Input, OnChanges, OnInit, DoCheck, AfterContentInit,
  AfterContentChecked, AfterViewInit, AfterViewChecked, OnDestroy, SimpleChanges
} from '@angular/core';
import { CommonModule } from '@angular/common'; // For *ngIf

@Component({
  selector: 'app-lifecycle',
  standalone: true,
  imports: [CommonModule],
  template: `
    <h3>Lifecycle Hooks Component</h3>
    <p>Input Value: {{ data }}</p>
    <div *ngIf="showContent">
      <ng-content></ng-content> <!-- Content projected here -->
    </div>
  `,
  styles: ['div { border: 1px solid blue; padding: 10px; margin-top: 10px; }']
})
export class LifecycleComponent implements OnChanges, OnInit, DoCheck, AfterContentInit,
  AfterContentChecked, AfterViewInit, AfterViewChecked, OnDestroy {

  @Input() data: string = '';
  showContent = false;

  constructor() { console.log('1. constructor called'); }

  ngOnChanges(changes: SimpleChanges): void {
    console.log('2. ngOnChanges called', changes);
    if (changes['data'] && changes['data'].currentValue === 'show') {
      this.showContent = true;
    } else if (changes['data'] && changes['data'].currentValue === 'hide') {
      this.showContent = false;
    }
  }

  ngOnInit(): void {
    console.log('3. ngOnInit called (component initialized)');
    // Often used for initial data fetching
  }

  ngDoCheck(): void {
    // console.log('4. ngDoCheck called (every change detection cycle)');
    // Custom change detection logic (use with extreme care)
  }

  ngAfterContentInit(): void {
    console.log('5. ngAfterContentInit called (projected content initialized)');
  }

  ngAfterContentChecked(): void {
    // console.log('6. ngAfterContentChecked called (projected content checked)');
  }

  ngAfterViewInit(): void {
    console.log('7. ngAfterViewInit called (component view and child views initialized)');
  }

  ngAfterViewChecked(): void {
    // console.log('8. ngAfterViewChecked called (component view and child views checked)');
  }

  ngOnDestroy(): void {
    console.log('9. ngOnDestroy called (component destroyed - cleanup here!)');
    // Unsubscribe from observables, detach event listeners etc.
  }
}
```
```html
<!-- Usage of LifecycleComponent in app.component.ts template -->
<!-- app.component.ts would need: imports: [LifecycleComponent], -->
<!-- In app.component.ts -->
<!-- <app-lifecycle [data]="messageForLifecycle">
  <p>This is projected content.</p>
</app-lifecycle>
<button (click)="changeLifecycleInput()">Change Lifecycle Input</button>
<button (click)="toggleLifecycleComponent()">Toggle Lifecycle Component</button> -->

<!-- In app.component.ts class -->
<!-- messageForLifecycle = 'initial';
showLifecycle = true;
changeLifecycleInput(): void {
  this.messageForLifecycle = this.messageForLifecycle === 'initial' ? 'changed' : 'initial';
}
toggleLifecycleComponent(): void {
  this.showLifecycle = !this.showLifecycle;
} -->
```

---

### 7. Change Detection
Angular's change detection mechanism is how it determines when to re-render the UI to reflect changes in the application state.

*   **Zone.js**: By default, Angular uses Zone.js to monkey-patch asynchronous browser APIs (like `setTimeout`, `addEventListener`, `Promise.then`). Whenever one of these async operations completes, Zone.js notifies Angular, which then runs its change detection cycle to update the view.
*   **Unidirectional Data Flow**: Angular enforces a unidirectional data flow from parent to child components. This means changes flow downwards, making the change detection process more predictable and efficient.
*   **`ChangeDetectionStrategy.Default`**: (Synchronous, Zone.js-driven) Angular checks all components from top to bottom every time an asynchronous event occurs.
*   **`ChangeDetectionStrategy.OnPush`**: A performance optimization. With `OnPush`, a component's view is only checked if:
    1.  An `@Input` reference changes.
    2.  An event originates from the component or one of its children.
    3.  An Observable that the component is subscribed to (via `async` pipe) emits a new value.
    4.  Change detection is explicitly triggered (e.g., `ChangeDetectorRef.detectChanges()`).

```typescript
// on-push-example.component.ts
import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-on-push-example',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="on-push-box">
      <h4>OnPush Component</h4>
      <p>Data from parent: {{ data.value }}</p>
      <p>Internal Counter: {{ internalCounter }}</p>
      <button (click)="incrementInternal()">Increment Internal</button>
    </div>
  `,
  styles: [`
    .on-push-box { border: 2px solid green; padding: 10px; margin: 10px; }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush // Crucial for OnPush strategy
})
export class OnPushExampleComponent {
  @Input() data: { value: string } = { value: 'initial' }; // Input is an object reference
  internalCounter = 0;

  incrementInternal(): void {
    this.internalCounter++;
    // If not using detectChanges(), this internal change won't update UI in OnPush
    // this.cdr.detectChanges(); // Uncomment to force update
  }
}
```
```html
<!-- Usage of OnPushExampleComponent in app.component.ts template -->
<!-- app.component.ts would need: imports: [OnPushExampleComponent], -->
 <app-on-push-example [data]="parentObject"></app-on-push-example>
<button (click)="updateParentObject()">Update Parent Object Value</button>
<button (click)="mutateParentObject()">Mutate Parent Object Value (Won't trigger OnPush without new reference)</button>

<!-- In app.component.ts class -->
<!-- parentObject = { value: 'Parent Initial' };
updateParentObject(): void {
  // Create a new object reference to trigger OnPush
  this.parentObject = { value: `Parent Updated ${Math.random().toFixed(2)}` };
}
mutateParentObject(): void {
  // Mutating the object won't trigger OnPush unless a new reference is passed
  this.parentObject.value = `Parent Mutated ${Math.random().toFixed(2)}`;
  // To make this work with OnPush, you'd need to create a new object or trigger detectChanges()
  // this.parentObject = { ...this.parentObject }; // Create new reference
} -->
```

---

## The "Industry" Way
-   **Standalone Components First**: For Angular 17+, prioritize standalone components, directives, and pipes to reduce `NgModule` boilerplate and improve tree-shaking.
-   **Strict TypeScript**: Leverage TypeScript's type safety to catch errors early. Use interfaces for complex data structures.
-   **Small, Focused Components**: Components should have a single responsibility. Break down complex UIs into smaller, reusable components.
-   **Dependency Injection for Modularity**: Use DI extensively for services, promoting testability and reusability. Avoid creating service instances directly.
-   **`OnPush` Change Detection**: Adopt `ChangeDetectionStrategy.OnPush` by default for performance optimization. Be mindful of how inputs are handled (prefer immutable data).
-   **Angular CLI**: Use the CLI for scaffolding, testing, building, and serving. It enforces best practices and saves development time.
-   **Embrace Reactive Programming**: Utilize RxJS (`Observable`s, `async` pipe, `takeUntilDestroyed()`) for handling asynchronous operations and event streams.

---

## Common Pitfalls
-   **Direct DOM Manipulation**: Avoid directly manipulating the DOM using `document` or `nativeElement` outside of directives or specific use cases. Let Angular manage the DOM.
-   **Not Unsubscribing from Observables**: Leads to memory leaks. Always manage subscriptions (via `async` pipe, `takeUntilDestroyed()`, or manual `unsubscribe` in `ngOnDestroy`).
-   **Over-reliance on `ngDoCheck`**: This lifecycle hook runs very frequently and can cause significant performance issues if not used carefully.
-   **Mutating `@Input` Properties**: Never directly modify an `@Input` property from within a child component. This breaks the unidirectional data flow and can lead to unexpected behavior. Emit an `@Output` event instead.
-   **Bloated Components**: Components becoming too large and handling too many responsibilities. Refactor logic into services or smaller components.
-   **Ignoring TypeScript Errors**: Treating TypeScript errors as warnings can lead to runtime bugs that would have been caught early.
-   **Missing `imports` in Standalone Components**: Forgetting to import `CommonModule` or other necessary modules/components/directives/pipes can lead to template errors.
