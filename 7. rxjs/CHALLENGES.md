# Machine Coding Challenges: RxJS

## Level 1: Basic Stream Manipulation (Junior)
**Goal**: Create and transform simple data streams.
- **Task**: Display a list of numbers, filter out odd ones, and double the remaining even numbers.
- **Requirement**:
  - Create an `Observable` that emits numbers from 1 to 10 (e.g., using `of` or `range`).
  - Use the `filter` operator to keep only even numbers.
  - Use the `map` operator to double each even number.
  - Subscribe to the final Observable and display the results (expected output: `20, 40, 60, 80, 100`).
  - Ensure the subscription is properly handled to prevent memory leaks (e.g., using `async` pipe in a template, `take(1)` for a finite stream, or `takeUntilDestroyed()` in an Angular component).

## Level 2: Real-time User Search (Mid)
**Goal**: Implement a "search-as-you-type" feature for users, including debouncing, distinct values, and handling backend calls.
- **Task**: Create an Angular component with an input field. As the user types a username, fetch matching users from a simulated API and display them.
- **Requirement**:
  - Use `fromEvent` to create an Observable from the input field's `keyup` events.
  - Apply `debounceTime(400)` to delay emissions until typing pauses.
  - Apply `distinctUntilChanged()` to prevent identical consecutive searches.
  - Use `switchMap` to call a simulated `UserService.searchUsers(term: string)` method. This service should return an `Observable<string[]>` (e.g., `of(['Alice', 'Bob'])` for 'A'). The `switchMap` should ensure that if a new search term is entered, any pending previous search request is cancelled.
  - Display the `loading` state while fetching and `error` state if the API call fails (use `catchError` to recover and return an empty array for display).
  - The component template should display the list of matching users.

## Level 3: Advanced Dashboard Data Aggregation (Senior/Architect)
**Goal**: Build a dashboard that displays aggregated financial data from multiple sources, with dynamic updates and error resilience.
- **Task**: Create a dashboard component that displays:
    1.  A user's primary account balance.
    2.  A list of their recent transactions.
    3.  A real-time stock price (simulated).
- **Requirement**:
  - Create three simulated Observable data sources:
    *   `AccountService.getBalance(userId: string)`: `Observable<number>` (single emission, then completes).
    *   `TransactionService.getRecentTransactions(userId: string)`: `Observable<Transaction[]>` (single emission, then completes).
    *   `StockService.getStockPrice(symbol: string)`: `Observable<number>` (emits a new random price every 2 seconds indefinitely, might occasionally `throwError`).
  - Use `forkJoin` to combine `getBalance` and `getRecentTransactions`. These should load initially and be displayed.
  - Use `combineLatest` to show the real-time stock price alongside the other data. The stock price should update every 2 seconds.
  - Implement robust error handling:
    *   If `getBalance` or `getRecentTransactions` fail, display an error message for that section while allowing the others to load.
    *   If `getStockPrice` temporarily errors, `retry(3)` times, then if still failing, display an error for the stock section without crashing the entire dashboard.
  - Ensure all Observables are correctly unsubscribed when the dashboard component is destroyed (use `takeUntilDestroyed()` or a similar robust mechanism).
  - The dashboard should always display the latest combined data from all active sources.
