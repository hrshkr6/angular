# Machine Coding Challenges: Reactive Forms

## Level 1: User Registration Form (Junior)
**Goal**: Create a basic user registration form with common validation rules.
- **Task**: Build a `RegistrationFormComponent` that collects user details and validates them.
- **Requirement**:
  - Use a `FormGroup` to manage the form.
  - Include `FormControl`s for: `username`, `email`, `password`, `confirmPassword`.
  - Apply the following built-in validators:
    *   `username`: Required, Minimum length of 3.
    *   `email`: Required, Valid email format.
    *   `password`: Required, Minimum length of 6.
    *   `confirmPassword`: Required.
  - Implement **cross-field validation** to ensure `password` and `confirmPassword` match.
  - Display validation error messages dynamically beneath each input field when the field is invalid and touched/dirty.
  - Disable the submit button until the entire form is valid.
  - Log the form's value to the console upon successful submission.

## Level 2: Dynamic Contact Form (Mid)
**Goal**: Create a contact form that allows users to dynamically add multiple phone numbers or email addresses.
- **Task**: Develop a `ContactFormComponent` where a user can enter their name, a primary email, and then dynamically add/remove secondary contact details (phone numbers or additional emails).
- **Requirement**:
  - Use a `FormGroup` for the main form (`name`, `primaryEmail`).
  - Use a `FormArray` for the dynamic secondary contact details. Each item in the `FormArray` should be a `FormGroup` with a `type` (e.g., 'email' or 'phone') and a `value` field.
  - Provide buttons to "Add Phone" and "Add Email".
  - Each dynamically added control should have appropriate validation (e.g., `Validators.email` for email type, `Validators.pattern` for phone numbers).
  - Provide a "Remove" button next to each dynamic field.
  - Implement a `valueChanges` subscription for the entire form (or a specific `FormGroup` within it) to log the form's value every time it changes.
  - The submit button should only be enabled when the entire form is valid.

## Level 3: Asynchronous Username Validation & Custom Error Handling (Senior/Architect)
**Goal**: Implement an advanced registration form with asynchronous validation and a custom, reusable error display component.
- **Task**: Enhance a user registration form to include an asynchronously validated username and a centralized way to show errors.
- **Requirement**:
  - Start with a `RegistrationFormComponent` similar to Level 1, but include `username`, `email`, `password`.
  - Implement a **custom asynchronous validator** for the `username` field that simulates an API call (e.g., `timer(500)`) and checks if the username is already taken (e.g., 'testuser' and 'admin' are taken). The validator should set a `usernameTaken: true` error.
  - Apply `debounceTime` to the username's `valueChanges` to prevent too many async calls.
  - Create a reusable `FormErrorDisplayComponent` (standalone) that:
    *   Accepts a `FormControl` or `FormGroup` as an `@Input()`.
    *   Accepts a dictionary of custom error messages (e.g., `{ required: 'This field is mandatory', usernameTaken: 'Username is not available' }`).
    *   Displays the first relevant error message for the given control when it's `invalid` and `touched/dirty`.
  - Integrate `FormErrorDisplayComponent` for all fields in your `RegistrationFormComponent`.
  - The form should display a "Checking availability..." message next to the username input while the async validator is pending.
  - Disable the submit button until the form is `VALID` and `PRISTINE` (or until it's `VALID` and `SUBMITTED` depending on exact requirements).
