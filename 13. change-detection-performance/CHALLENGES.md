# Machine Coding Challenges: Change Detection and Performance

## Level 1: Optimizing a Data Display with `OnPush` (Junior)
**Goal**: Implement `OnPush` change detection to improve the performance of a simple data display.
- **Task**: Create a `ParentComponent` that continuously updates a data object, and a `ChildComponent` that displays this data.
- **Requirement**:
  - `ParentComponent` (standalone) should have a button to "Update Data" and a counter that increments every second using `setInterval`.
  - `ParentComponent` passes an object `user = { name: 'Alice', age: 30 }` to `ChildComponent` as an `@Input()`.
  - `ChildComponent` (standalone) should display the user's name and age. Set its `changeDetection` strategy to `ChangeDetectionStrategy.OnPush`.
  - Add a `console.log` in `ChildComponent`'s constructor and `ngOnChanges` to observe when it is initialized and when its inputs truly change.
  - When the "Update Data" button in `ParentComponent` is clicked, it should update the `user` object by creating a **new object reference** (e.g., `this.user = { ...this.user, age: this.user.age + 1 }`).
  - Observe that `ngOnChanges` in `ChildComponent` is only triggered when `ParentComponent` explicitly creates a new `user` object reference, not when `ParentComponent`'s internal counter increments.

## Level 2: Real-time Data with `trackBy` and `runOutsideAngular` (Mid)
**Goal**: Optimize the rendering of a frequently updating list and prevent unnecessary change detection cycles.
- **Task**: Create a component that displays a real-time feed of sensor data.
- **Requirement**:
  - `SensorFeedComponent` (standalone) should display a list of sensor readings, each with an `id`, `value`, and `timestamp`.
  - Use `setInterval` to generate new sensor readings (e.g., a new reading every 50ms) and add them to the list. Keep the list size to a reasonable limit (e.g., last 50 readings).
  - Implement `*ngFor` to render the list of readings. **Crucially, use `trackBy`** with a function that tracks items by their unique `id` to optimize DOM updates.
  - To prevent excessive change detection cycles, run the `setInterval` responsible for generating sensor data **outside Angular's `NgZone`** using `ngZone.runOutsideAngular()`.
  - Display a separate counter in the `SensorFeedComponent` that *is* updated inside Angular's zone (e.g., a button click counter).
  - Use `ChangeDetectorRef.detectChanges()` or `ngZone.run(() => { ... })` to manually trigger an update for the sensor feed periodically (e.g., every 500ms or 1 second) to refresh the UI efficiently.
  - Verify that the UI for the sensor feed updates smoothly while the button click counter can still be incremented independently.

## Level 3: Custom Pure Pipe and Debounced Input (Senior/Architect)
**Goal**: Improve performance of an expensive calculation and a debounced input field using pure pipes and RxJS.
- **Task**: Create a component that performs a potentially expensive calculation on an input value and also has a debounced search input.
- **Requirement**:
  - Create a `CalculatorComponent` (standalone).
  - It should have an input field for a number (`baseValue`).
  - Implement a **custom pure pipe** called `appFactorial` (standalone) that calculates the factorial of a given number. Add a `console.log` inside the `transform` method to show when the pipe is executed.
  - Display the result of `baseValue | appFactorial`.
  - Observe that the factorial is only re-calculated when `baseValue` actually changes, not on every change detection cycle (e.g., from another button click in the same component).
  - Additionally, add a second input field for a search query.
  - Use a `FormControl` for the search query and subscribe to its `valueChanges` Observable.
  - Apply `debounceTime(400)` and `distinctUntilChanged()` to this `valueChanges` stream before logging the final search term. This prevents the `console.log` from firing too frequently.
  - Ensure the component's `changeDetection` is set to `OnPush`.
  - Demonstrate how changing the `baseValue` triggers the pipe, and how typing in the search input triggers `valueChanges` without affecting the pipe unnecessarily.
