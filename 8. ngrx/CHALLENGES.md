# Machine Coding Challenges: NgRx

## Level 1: Basic Product List (Junior)
**Goal**: Display a list of products and allow adding new ones, using NgRx for state management.
- **Task**: Create a simple `ProductListComponent` that displays a static list of products (name, price) and an `AddProductComponent` form.
- **Requirement**:
  - Define an NgRx `ProductState` interface.
  - Create `ProductActions` for `loadProducts`, `addProduct`.
  - Implement a `ProductReducer` to handle these actions and manage the product list in the store.
  - Use `ProductSelectors` to retrieve the product list for display in `ProductListComponent`.
  - `AddProductComponent` should dispatch the `addProduct` action, and the `ProductListComponent` should reactively update to show the new product.
  - Ensure immutability in the reducer.

## Level 2: Async User Management (Mid)
**Goal**: Implement asynchronous user management (fetch, add, delete) with NgRx Effects, including loading and error states.
- **Task**: Develop a `UserListComponent` that fetches users from a simulated API and allows adding/deleting users.
- **Requirement**:
  - Extend your NgRx setup with `UserActions` for `loadUsers`, `loadUsersSuccess`, `loadUsersFailure`, `addUser`, `addUserSuccess`, `addUserFailure`, `deleteUser`, `deleteUserSuccess`, `deleteUserFailure`.
  - Create a `UserReducer` to manage `users`, `loading` status, and `error` messages.
  - Implement `UserEffects` to handle the simulated API calls for fetching, adding, and deleting users. Use `switchMap` for `loadUsers` to cancel previous requests.
  - `UserListComponent` should display a loading indicator when data is being fetched and an error message if an API call fails.
  - After a user is added or deleted, the list should reflect the change.

## Level 3: Advanced Todo App with Optimistic Updates & Feature State (Senior/Architect)
**Goal**: Build a sophisticated Todo application with optimistic updates and proper feature state separation.
- **Task**: Create a `TodoApp` with a list of todos and the ability to mark them as complete, add new todos, and delete them.
- **Requirement**:
  - Implement NgRx with a **feature state** for todos (e.g., `feature-todo` module).
  - Use `ngrx-entity` to manage the collection of todos for optimized performance and simpler reducer logic.
  - For marking a todo as complete and deleting a todo, implement **optimistic updates**:
    1.  Immediately update the UI to reflect the change.
    2.  Dispatch an action to trigger an API call.
    3.  If the API call succeeds, no further UI action is needed (as it's already updated).
    4.  If the API call *fails*, revert the UI change and display an error message.
  - Ensure all API interactions are handled by `Effects`.
  - Use **memoized selectors** to efficiently query and filter todos (e.g., `getAllTodos`, `getCompletedTodos`, `getActiveTodos`).
  - Demonstrate proper separation of concerns between actions, reducers, effects, and selectors within the feature module.
