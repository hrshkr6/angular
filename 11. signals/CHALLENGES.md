# Machine Coding Challenges: Angular Signals

## Level 1: Reactive Todo List (Junior)
**Goal**: Create a simple Todo list where state is managed entirely using writable and computed signals.
- **Task**: Build a `TodoListComponent` that allows users to add new todo items, mark them as complete, and filter them.
- **Requirement**:
  - Create a writable signal `todos = signal<Todo[]>([]);` where `Todo` is an interface `{ id: number; text: string; completed: boolean; }`.
  - Implement a method `addTodo(text: string)` that adds a new todo to the `todos` signal.
  - Implement a method `toggleTodo(id: number)` that flips the `completed` status of a specific todo.
  - Create a writable signal `filter = signal<'all' | 'active' | 'completed'>('all');`.
  - Create a **computed signal** `filteredTodos` that filters the `todos` based on the current `filter` signal's value.
  - Display the `filteredTodos` in the template.
  - Display the count of `active` todos using another **computed signal**.
  - Provide buttons to switch the `filter` signal's value ('all', 'active', 'completed').

## Level 2: User Profile Editor with Auto-Save Effect (Mid)
**Goal**: Implement a user profile editor using signals, with a side effect for auto-saving changes.
- **Task**: Create a `UserProfileEditorComponent` that allows editing a user's name and email, and automatically "saves" changes after a delay.
- **Requirement**:
  - Create writable signals for `userName` and `userEmail` (e.g., `userName = signal('Alice');`).
  - Bind these signals to input fields in the template (using `[(ngModel)]` or direct `(input)` binding).
  - Create a **computed signal** `isProfileDirty` that returns `true` if any signal (`userName`, `userEmail`) differs from an initial `originalProfile` signal/object.
  - Implement an **`effect()`** that:
    *   Runs when `userName` or `userEmail` changes.
    *   If `isProfileDirty()` is true, logs a message like "Simulating auto-save for user: X" after a `debounceTime` (simulated with `setTimeout`) of 1 second.
    *   The effect should include a cleanup function to clear the `setTimeout` if the signals change again before the save triggers.
  - Display a "Saving..." message when the auto-save is pending and "Saved!" when it completes.

## Level 3: Dynamic Search with RxJS Interop and Signal Inputs (Senior/Architect)
**Goal**: Build a dynamic search component that leverages both RxJS and Signals, including signal inputs.
- **Task**: Create a `SearchPageComponent` that performs a search based on user input and displays results, potentially filtering by a category passed from a parent.
- **Requirement**:
  - Create a `SearchInputComponent` (standalone) with a text input. This component should have a **signal input** `placeholderText = input('Search...');`.
  - Inside `SearchInputComponent`, create a writable signal `searchTerm = signal('');` bound to its input field.
  - Convert `searchTerm` signal into an RxJS Observable using `toObservable()`.
  - Pipe this Observable through `debounceTime(400)` and `distinctUntilChanged()` operators.
  - Use `switchMap` to simulate an API call (`of([])` or `timer(300)`).
  - Emit the final debounced search term as an `@Output()` event.
  - Create a `SearchPageComponent` (standalone) that:
    *   Accepts a **signal input** `category = input('all');`.
    *   Uses `SearchInputComponent`.
    *   Subscribes to the `SearchInputComponent`'s output event.
    *   Combines the `category` signal and the search term output to display a message like "Searching 'TERM' in 'CATEGORY'..." using a **computed signal**.
  - In `AppComponent`, display `SearchPageComponent` and pass different `category` values as signal inputs.
