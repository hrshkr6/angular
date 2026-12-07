# NgRx: Reactive State Management for Angular

## Core Concept
NgRx is a framework for building reactive applications in Angular. It is inspired by the Redux pattern and leverages RxJS to provide a predictable state container. NgRx helps manage application state by enforcing a unidirectional data flow, making state changes explicit and traceable. This approach makes applications easier to debug, test, and scale.

The core principles of NgRx are:
1.  **Single Source of Truth**: The entire application state is stored in a single, immutable JavaScript object within the Store.
2.  **State is Read-Only**: The only way to change the state is by dispatching an Action.
3.  **Changes are Pure**: Reducers are pure functions that take the current state and an action, and return a new state.

### NgRx Architecture:

#### 1. Store
The NgRx Store is a centralized service that holds the application's state. It provides an `Observable` for selecting parts of the state and a `dispatch` method for sending actions.

#### 2. Actions
Actions are plain objects that describe unique events that happen in the application. They are dispatched from components, services, or effects to signal an intent to change the state or to trigger a side effect.
```typescript
// user.actions.ts
import { createAction, props } from '@ngrx/store';

export const loadUsers = createAction('[User Page] Load Users');
export const loadUsersSuccess = createAction(
  '[User API] Load Users Success',
  props<{ users: any[] }>()
);
export const loadUsersFailure = createAction(
  '[User API] Load Users Failure',
  props<{ error: any }>()
);
export const addUser = createAction(
  '[User Page] Add User',
  props<{ user: any }>()
);
```

#### 3. Reducers
Reducers are pure functions that specify how the application's state changes in response to actions. They take the current state and an action as arguments, and return a *new* state object. Reducers must be pure; they should not mutate the original state or perform any side effects.
```typescript
// user.reducer.ts
import { createReducer, on } from '@ngrx/store';
import * as UserActions from './user.actions';

export interface UserState {
  users: any[];
  loading: boolean;
  error: any;
}

export const initialState: UserState = {
  users: [],
  loading: false,
  error: null,
};

export const userReducer = createReducer(
  initialState,
  on(UserActions.loadUsers, (state) => ({ ...state, loading: true, error: null })),
  on(UserActions.loadUsersSuccess, (state, { users }) => ({ ...state, users, loading: false })),
  on(UserActions.loadUsersFailure, (state, { error }) => ({ ...state, error, loading: false })),
  on(UserActions.addUser, (state, { user }) => ({ ...state, users: [...state.users, user] }))
);
```

#### 4. Selectors
Selectors are pure functions used to query (select) specific slices of state from the NgRx Store. They are highly performant because they are memoized – they only re-evaluate when their input state changes, preventing unnecessary re-renders in components.
```typescript
// user.selectors.ts
import { createFeatureSelector, createSelector } from '@ngrx/store';
import { UserState } from './user.reducer';

export const selectUserState = createFeatureSelector<UserState>('users'); // 'users' is the key in the root reducer map

export const selectAllUsers = createSelector(
  selectUserState,
  (state: UserState) => state.users
);

export const selectUsersLoading = createSelector(
  selectUserState,
  (state: UserState) => state.loading
);

export const selectUserById = (id: number) => createSelector(
  selectAllUsers,
  (users: any[]) => users.find(user => user.id === id)
);
```

#### 5. Effects
Effects are dedicated to handling side effects (e.g., data fetching, authentication, logging, interacting with local storage). They listen for dispatched actions and then perform asynchronous operations. Once the side effect is complete, an effect typically dispatches a new action (e.g., success or failure) to update the state via a reducer.
```typescript
// user.effects.ts
import { Injectable } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import * as UserActions from './user.actions';
import { UserService } from '../user.service'; // Assume this service makes actual HTTP calls

@Injectable()
export class UserEffects {
  loadUsers$ = createEffect(() =>
    this.actions$.pipe(
      ofType(UserActions.loadUsers),
      switchMap(() =>
        this.userService.getAllUsers().pipe( // Simulate API call
          map(users => UserActions.loadUsersSuccess({ users })),
          catchError(error => of(UserActions.loadUsersFailure({ error })))
        )
      )
    )
  );

  constructor(
    private actions$: Actions,
    private userService: UserService
  ) {}
}
```

---

## Advanced Patterns: Feature State with NgRx Entity (CRUD Example)
This example demonstrates managing a collection of `Product` entities within a dedicated feature slice of the NgRx store, leveraging `@ngrx/entity` for efficient CRUD operations.

### 1. Product Model
```typescript
// product.model.ts
export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
}
```

### 2. Product Actions (`createActionGroup`)
Using `createActionGroup` for a cleaner, type-safe action definition.
```typescript
// product.actions.ts
import { createActionGroup, emptyProps, props } from '@ngrx/store';
import { Product } from './product.model';

export const ProductApiActions = createActionGroup({
  source: 'Products API',
  events: {
    'Load Products': emptyProps(),
    'Load Products Success': props<{ products: Product[] }>(),
    'Load Products Failure': props<{ error: string }>(),

    'Add Product': props<{ product: Product }>(),
    'Add Product Success': props<{ product: Product }>(),
    'Add Product Failure': props<{ error: string }>(),

    'Update Product': props<{ update: { id: string, changes: Partial<Product> } }>(),
    'Update Product Success': props<{ product: Product }>(),
    'Update Product Failure': props<{ error: string }>(),

    'Delete Product': props<{ productId: string }>(),
    'Delete Product Success': props<{ productId: string }>(),
    'Delete Product Failure': props<{ error: string }>(),
  },
});

export const ProductPageActions = createActionGroup({
  source: 'Products Page',
  events: {
    'Select Product': props<{ productId: string }>(),
    'Clear Selected Product': emptyProps(),
  },
});
```

### 3. Product Reducer with NgRx Entity
The `EntityAdapter` provides pre-built reducer functions for common collection operations (add, update, remove).
```typescript
// product.reducer.ts
import { createReducer, on } from '@ngrx/store';
import { createEntityAdapter, EntityAdapter, EntityState } from '@ngrx/entity';
import { Product } from './product.model';
import { ProductApiActions, ProductPageActions } from './product.actions';

// 1. Define the EntityState interface
export interface ProductState extends EntityState<Product> {
  selectedProductId: string | null;
  loading: boolean;
  error: string | null;
}

// 2. Create an EntityAdapter
export const adapter: EntityAdapter<Product> = createEntityAdapter<Product>();

// 3. Define the initial state using the adapter's getInitialState
export const initialState: ProductState = adapter.getInitialState({
  selectedProductId: null,
  loading: false,
  error: null,
});

// 4. Create the reducer
export const productReducer = createReducer(
  initialState,

  // Load Products
  on(ProductApiActions.loadProducts, (state) => ({ ...state, loading: true, error: null })),
  on(ProductApiActions.loadProductsSuccess, (state, { products }) =>
    adapter.setAll(products, { ...state, loading: false, error: null })
  ),
  on(ProductApiActions.loadProductsFailure, (state, { error }) => ({ ...state, loading: false, error })),

  // Add Product
  on(ProductApiActions.addProduct, (state) => ({ ...state, loading: true, error: null })),
  on(ProductApiActions.addProductSuccess, (state, { product }) =>
    adapter.addOne(product, { ...state, loading: false, error: null })
  ),
  on(ProductApiActions.addProductFailure, (state, { error }) => ({ ...state, loading: false, error })),

  // Update Product
  on(ProductApiActions.updateProduct, (state) => ({ ...state, loading: true, error: null })),
  on(ProductApiActions.updateProductSuccess, (state, { product }) =>
    adapter.updateOne({ id: product.id, changes: product }, { ...state, loading: false, error: null })
  ),
  on(ProductApiActions.updateProductFailure, (state, { error }) => ({ ...state, loading: false, error })),

  // Delete Product
  on(ProductApiActions.deleteProduct, (state) => ({ ...state, loading: true, error: null })),
  on(ProductApiActions.deleteProductSuccess, (state, { productId }) =>
    adapter.removeOne(productId, { ...state, loading: false, error: null })
  ),
  on(ProductApiActions.deleteProductFailure, (state, { error }) => ({ ...state, loading: false, error })),

  // Page Actions
  on(ProductPageActions.selectProduct, (state, { productId }) => ({ ...state, selectedProductId: productId })),
  on(ProductPageActions.clearSelectedProduct, (state) => ({ ...state, selectedProductId: null })),
);

// 5. Provide feature selector for integration into root state
// In your root reducer map (e.g., app.reducer.ts), you'd define:
// export interface AppState { products: ProductState; /* other states */ }
// export const ROOT_REDUCERS: ActionReducerMap<AppState> = { products: productReducer };
```

### 4. Product Selectors
Leveraging `EntitySelectors` for efficient access to entities.
```typescript
// product.selectors.ts
import { createFeatureSelector, createSelector } from '@ngrx/store';
import { ProductState, adapter } from './product.reducer';

// 1. Get the feature state (assuming 'products' is the key in your root state)
export const selectProductFeature = createFeatureSelector<ProductState>('products');

// 2. Use the adapter's selectors to get common selections
export const {
  selectIds,
  selectEntities,
  selectAll, // selects all products as an array
  selectTotal,
} = adapter.getSelectors(selectProductFeature);

// 3. Custom selectors
export const selectProductsLoading = createSelector(
  selectProductFeature,
  (state: ProductState) => state.loading
);

export const selectProductsError = createSelector(
  selectProductFeature,
  (state: ProductState) => state.error
);

export const selectSelectedProductId = createSelector(
  selectProductFeature,
  (state: ProductState) => state.selectedProductId
);

export const selectSelectedProduct = createSelector(
  selectEntities,
  selectSelectedProductId,
  (entities, selectedId) => selectedId ? entities[selectedId] : null
);
```

### 5. Product Effects
Handling API interactions for CRUD operations.
```typescript
// product.effects.ts
import { Injectable } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { of } from 'rxjs';
import { catchError, map, switchMap, concatMap } from 'rxjs/operators';
import { ProductApiActions, ProductPageActions } from './product.actions';
import { ProductService } from './product.service'; // Assume this service makes actual HTTP calls
import { Product } from './product.model';

@Injectable()
export class ProductEffects {
  loadProducts$ = createEffect(() =>
    this.actions$.pipe(
      ofType(ProductApiActions.loadProducts),
      switchMap(() =>
        this.productService.getAllProducts().pipe(
          map(products => ProductApiActions.loadProductsSuccess({ products })),
          catchError(error => of(ProductApiActions.loadProductsFailure({ error: error.message })))
        )
      )
    )
  );

  addProduct$ = createEffect(() =>
    this.actions$.pipe(
      ofType(ProductApiActions.addProduct),
      concatMap(({ product }) =>
        this.productService.addProduct(product).pipe(
          map(newProduct => ProductApiActions.addProductSuccess({ product: newProduct })),
          catchError(error => of(ProductApiActions.addProductFailure({ error: error.message })))
        )
      )
    )
  );

  updateProduct$ = createEffect(() =>
    this.actions$.pipe(
      ofType(ProductApiActions.updateProduct),
      concatMap(({ update }) =>
        this.productService.updateProduct(update.id, update.changes).pipe(
          map(updatedProduct => ProductApiActions.updateProductSuccess({ product: updatedProduct })),
          catchError(error => of(ProductApiActions.updateProductFailure({ error: error.message })))
        )
      )
    )
  );

  deleteProduct$ = createEffect(() =>
    this.actions$.pipe(
      ofType(ProductApiActions.deleteProduct),
      concatMap(({ productId }) =>
        this.productService.deleteProduct(productId).pipe(
          map(() => ProductApiActions.deleteProductSuccess({ productId })),
          catchError(error => of(ProductApiActions.deleteProductFailure({ error: error.message })))
        )
      )
    )
  );

  constructor(
    private actions$: Actions,
    private productService: ProductService // Mock or real HTTP service
  ) {}
}

// Example ProductService (mock)
@Injectable({ providedIn: 'root' })
export class ProductService {
  private products: Product[] = [
    { id: '1', name: 'Laptop', description: 'Powerful laptop', price: 1200 },
    { id: '2', name: 'Mouse', description: 'Wireless mouse', price: 25 },
  ];

  getAllProducts(): Observable<Product[]> {
    return of(this.products).pipe(delay(500));
  }

  addProduct(product: Product): Observable<Product> {
    const newProduct = { ...product, id: Date.now().toString() };
    this.products.push(newProduct);
    return of(newProduct).pipe(delay(500));
  }

  updateProduct(id: string, changes: Partial<Product>): Observable<Product> {
    const index = this.products.findIndex(p => p.id === id);
    if (index > -1) {
      this.products[index] = { ...this.products[index], ...changes };
      return of(this.products[index]).pipe(delay(500));
    }
    return throwError(() => new Error('Product not found'));
  }

  deleteProduct(id: string): Observable<void> {
    this.products = this.products.filter(p => p.id !== id);
    return of(undefined).pipe(delay(500));
  }
}
```

### 6. Component Interaction (Simplified)
```typescript
// product-list.component.ts
import { Component, OnInit } from '@angular/core';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import { Product } from '../product.model';
import { selectAll, selectProductsLoading, selectProductsError, selectSelectedProduct } from '../product.selectors';
import { ProductApiActions, ProductPageActions } from '../product.actions';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [CommonModule],
  template: `
    <h2>Products</h2>
    <div *ngIf="loading$ | async">Loading products...</div>
    <div *ngIf="error$ | async as error" class="error">{{ error }}</div>

    <ul>
      <li *ngFor="let product of (products$ | async)">
        {{ product.name }} - \${{ product.price }}
        <button (click)="selectProduct(product.id)">View Details</button>
        <button (click)="deleteProduct(product.id)">Delete</button>
      </li>
    </ul>

    <button (click)="loadProducts()">Refresh Products</button>
    <button (click)="addProduct()">Add New Product</button>

    <div *ngIf="selectedProduct$ | async as product">
      <h3>Selected Product</h3>
      <p>ID: {{ product.id }}</p>
      <p>Name: {{ product.name }}</p>
      <p>Description: {{ product.description }}</p>
      <p>Price: \${{ product.price }}</p>
      <button (click)="clearSelectedProduct()">Clear Details</button>
      <button (click)="updateProduct(product.id)">Update Price</button>
    </div>
  `,
  styles: [`
    ul { list-style: none; padding: 0; }
    li { margin-bottom: 8px; border: 1px solid #ccc; padding: 8px; }
    button { margin-left: 8px; }
    .error { color: red; }
  `]
})
export class ProductListComponent implements OnInit {
  products$: Observable<Product[]>;
  loading$: Observable<boolean>;
  error$: Observable<string | null>;
  selectedProduct$: Observable<Product | null>;

  constructor(private store: Store) {
    this.products$ = this.store.select(selectAll);
    this.loading$ = this.store.select(selectProductsLoading);
    this.error$ = this.store.select(selectProductsError);
    this.selectedProduct$ = this.store.select(selectSelectedProduct);
  }

  ngOnInit(): void {
    this.store.dispatch(ProductApiActions.loadProducts());
  }

  loadProducts(): void {
    this.store.dispatch(ProductApiActions.loadProducts());
  }

  selectProduct(id: string): void {
    this.store.dispatch(ProductPageActions.selectProduct({ productId: id }));
  }

  clearSelectedProduct(): void {
    this.store.dispatch(ProductPageActions.clearSelectedProduct());
  }

  addProduct(): void {
    const newProduct: Product = {
      id: '', // Will be generated by service
      name: `New Product ${Math.floor(Math.random() * 100)}`,
      description: 'A newly added product',
      price: Math.floor(Math.random() * 100) + 10,
    };
    this.store.dispatch(ProductApiActions.addProduct({ product: newProduct }));
  }

  updateProduct(id: string): void {
    const changes = { price: Math.floor(Math.random() * 100) + 50 };
    this.store.dispatch(ProductApiActions.updateProduct({ update: { id, changes } }));
  }

  deleteProduct(id: string): void {
    this.store.dispatch(ProductApiActions.deleteProduct({ productId: id }));
  }
}
```

---

## The "Industry" Way
- **Feature State**: For large applications, it's common to organize NgRx state into "feature modules" (e.g., `AuthModule`, `ProductModule`). Each feature has its own slice of the root state, with dedicated actions, reducers, effects, and selectors.
- **Lazy Loading**: NgRx feature modules should be lazy-loaded alongside their corresponding routes to reduce initial bundle size.
- **Testing**: Rigorous unit testing for actions, reducers, and selectors is crucial. Effects often require marble testing for complex asynchronous flows.
- **Normalization**: For relational data, consider normalizing your state shape (e.g., using `ngrx-entity`) to prevent data duplication and simplify updates.
- **Monorepo Structure**: In large monorepos, NgRx code for a feature often resides close to the feature's components and services.

---

## Common Pitfalls
- **Over-engineering**: Using NgRx for simple local component state introduces unnecessary boilerplate and complexity.
- **Direct State Mutation**: Accidentally mutating state in reducers or effects instead of returning new immutable objects.
- **Subscription Leaks**: While NgRx components typically use `async` pipe, effects can still lead to leaks if not handled correctly (e.g., `takeUntilDestroyed` for long-lived services).
- **Too Many Actions**: Overly granular actions can lead to reducer bloat and make tracing difficult. Group related actions.
- **Performance Issues with Non-memoized Selectors**: If selectors are not memoized (or used correctly), they can cause components to re-render excessively.
- **Ignoring RxJS Best Practices**: NgRx heavily relies on RxJS; a lack of understanding can lead to complex and error-prone effects.
