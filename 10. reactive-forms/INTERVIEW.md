# Interview Questions: Reactive Forms

### 1. The Basics: What are Reactive Forms in Angular, and what are their three core building blocks?
**Star Answer**: Reactive Forms are a model-driven approach to handling forms in Angular. Instead of relying on directives in the template, the form's structure and behavior are defined programmatically in the component's TypeScript code. This provides greater control, predictability, and testability.

The three core building blocks are:
-   **`FormControl`**: Represents the state of a single input field, managing its value and validation status.
-   **`FormGroup`**: Manages a collection of `FormControl` instances (or other `FormGroup`s/`FormArray`s) as a single unit, aggregating their values and validity.
-   **`FormArray`**: Manages a collection of `AbstractControl` (which can be `FormControl`, `FormGroup`, or another `FormArray`) instances in an array, useful for dynamic, repeatable form sections.

### 2. The Comparison: When would you choose Reactive Forms over Template-Driven Forms, and vice versa?
**Star Answer**:
-   **Choose Reactive Forms when**:
    *   **Complexity**: Forms are moderately to highly complex, requiring dynamic fields, custom cross-field validation, or asynchronous validation.
    *   **Predictability & Scalability**: Need a clear, explicit form model in code for better predictability, testability, and easier scaling in large applications.
    *   **Reactivity**: Forms that require complex interactions, real-time validation, or responding to `valueChanges` or `statusChanges` using RxJS.
    *   **Testing**: When unit testing the form logic is a priority, as the form model is isolated from the UI.
-   **Choose Template-Driven Forms when**:
    *   **Simplicity**: Forms are very basic, simple, and relatively static (e.g., a simple contact form with minimal validation).
    *   **Quick Prototyping**: For rapidly building forms without much TypeScript code.
    *   **Familiarity**: Developers are more comfortable with HTML-centric form building.

In industry, Reactive Forms are almost always preferred for any non-trivial form due to their power and maintainability.

### 3. The Scenario: "You need to implement a unique username validation in a registration form, where the system checks the backend to see if the username is already taken. How would you do this in Reactive Forms?"
**Star Answer**: I would implement this using a **custom asynchronous validator** for the username `FormControl`.

**Steps**:
1.  **Create an Async Validator Function**: This function would return an `AsyncValidatorFn` which in turn returns an `Observable<ValidationErrors | null>` or `Promise<ValidationErrors | null>`. Inside this function, I'd simulate or make an actual API call to check username availability.
    *   The `Observable` approach is generally preferred with RxJS.
    *   I would use RxJS operators like `debounceTime` to prevent an API call on every keystroke, and `distinctUntilChanged` to avoid re-checking the same value.
    *   `switchMap` would be crucial to cancel previous pending API requests if the user types faster than the API responds, ensuring only the latest check matters.
2.  **Apply to `FormControl`**: The async validator function is passed as the third argument to the `FormControl` constructor.
3.  **Display Feedback**: In the template, I'd check the `status` of the `FormControl` for `PENDING` (to show "Checking availability...") and `INVALID` with a specific error key (e.g., `usernameTaken: true`) to display an error message.

```typescript
// Example async validator
export function uniqueUsernameValidator(userService: UserService): AsyncValidatorFn {
  return (control: AbstractControl): Observable<ValidationErrors | null> => {
    if (!control.value) { return of(null); } // No value, no async validation
    return timer(500).pipe( // Debounce for 500ms
      switchMap(() => userService.checkUsernameExists(control.value)),
      map(exists => (exists ? { usernameTaken: true } : null)),
      first() // Complete the observable after first emission
    );
  };
}

// In component:
this.registrationForm = this.fb.group({
  username: ['',
    [Validators.required], // Sync validators
    [uniqueUsernameValidator(this.userService)] // Async validators
  ],
  // ... other controls
});

// In template:
// <div *ngIf="usernameControl.pending">Checking availability...</div>
// <div *ngIf="usernameControl.errors?.['usernameTaken']">Username is already taken.</div>
```

### 4. The Senior/Architect: How do you handle dynamic form fields (adding/removing inputs) in Reactive Forms, and what are the advantages of using `FormArray` for this?
**Star Answer**: Dynamic form fields are handled very efficiently in Reactive Forms using **`FormArray`**.

**How `FormArray` works**:
-   `FormArray` is a type of `AbstractControl` that manages an array of other `AbstractControl` instances (which can be `FormControl`, `FormGroup`, or even nested `FormArray`s).
-   It provides methods like `push()`, `insert()`, `removeAt()`, `clear()` to programmatically add or remove controls from the array.
-   The template uses `*ngFor` to iterate over `FormArray.controls`, dynamically rendering UI elements for each control.

**Advantages of `FormArray`**:
-   **Programmatic Control**: All changes to the form structure (adding/removing fields) are done in TypeScript code, leading to greater control and predictability.
-   **Simplified Validation**: `FormArray` aggregates the validity of all its child controls. If any child is invalid, the `FormArray` is invalid.
-   **Type Safety**: Can be combined with Typed Forms (Angular 14+) to maintain strong typing even with dynamic fields.
-   **Testability**: The dynamic logic is encapsulated in the component's class, making it easy to test in isolation.
-   **Clear Model**: The form model directly reflects the dynamic nature of the UI, avoiding complex template logic.

**Example**: Adding/removing alias fields.
```typescript
// Component TS
export class ProfileEditorComponent {
  profileForm = this.fb.group({
    name: [''],
    aliases: this.fb.array([this.fb.control('')]) // Initial alias
  });

  get aliases(): FormArray {
    return this.profileForm.get('aliases') as FormArray;
  }

  addAlias(): void {
    this.aliases.push(this.fb.control('', Validators.required));
  }

  removeAlias(index: number): void {
    this.aliases.removeAt(index);
  }
}

// Template HTML
<div formArrayName="aliases">
  <div *ngFor="let aliasControl of aliases.controls; let i = index">
    <input [formControlName]="i">
    <button (click)="removeAlias(i)">-</button>
  </div>
  <button (click)="addAlias()">+</button>
</div>
```

### 5. The Senior/Architect: How can you leverage RxJS Observables (`valueChanges`, `statusChanges`) in Reactive Forms to implement advanced features like auto-save or conditional form logic?
**Star Answer**: `valueChanges` and `statusChanges` are powerful Observables exposed by all `AbstractControl` instances (`FormControl`, `FormGroup`, `FormArray`). They emit events whenever the control's value or validation status changes, respectively. This reactive nature makes them ideal for implementing advanced features.

**Use Cases**:
-   **Auto-Save**: Subscribe to `form.valueChanges` and combine it with `debounceTime` to wait for user inactivity, then `distinctUntilChanged` to avoid saving identical data, and finally `switchMap` to call an API to save the form data. This provides a seamless auto-save experience without overwhelming the backend.
    ```typescript
    this.profileForm.valueChanges.pipe(
      debounceTime(1000), // Wait 1 second after last change
      distinctUntilChanged(), // Only if value actually changed
      switchMap(value => this.dataService.saveProfile(value)), // Call API
      takeUntilDestroyed()
    ).subscribe(response => console.log('Profile auto-saved:', response));
    ```
-   **Conditional Form Logic**: Use `valueChanges` on a specific control to enable/disable other controls, add/remove validators, or dynamically show/hide parts of the UI.
    *   **Example**: If a "Receive Newsletter" checkbox is checked, enable an "Email Frequency" dropdown.
    ```typescript
    this.newsletterControl.valueChanges.pipe(takeUntilDestroyed()).subscribe(checked => {
      if (checked) {
        this.emailFrequencyControl.enable();
        this.emailFrequencyControl.addValidators(Validators.required);
      } else {
        this.emailFrequencyControl.disable();
        this.emailFrequencyControl.removeValidators(Validators.required);
      }
      this.emailFrequencyControl.updateValueAndValidity();
    });
    ```
-   **Real-time Validation Feedback**: More granular control over when validation messages appear, e.g., only after a brief pause in typing, or after the field has been blurred.

By leveraging these Observables, Reactive Forms enable sophisticated and performant user experiences that are difficult to achieve with traditional imperative approaches.
