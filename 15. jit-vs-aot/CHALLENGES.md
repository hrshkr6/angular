# Machine Coding Challenges: JIT vs AOT Compilation

## Level 1: Discovering AOT Build Errors (Junior)
**Goal**: Understand and fix common errors that only appear during AOT compilation.
- **Task**: Create a simple Angular component that deliberately introduces common AOT-unfriendly code.
- **Requirement**:
  - Create a `BrokenComponent` (standalone).
  - In its component class, declare a `private` property (e.g., `private secretMessage: string = 'Top Secret';`).
  - In the `BrokenComponent`'s template, try to display this `secretMessage` using interpolation (e.g., `<p>{{ secretMessage }}</p>`).
  - Also, try to call a `private` method from the template.
  - Run `ng serve` (which defaults to AOT in modern Angular) and observe any build errors.
  - Fix the errors by making the properties and methods `public` if they need to be accessed from the template.
  - Explain why these errors occur in AOT but might not cause immediate issues in some older JIT development setups (conceptually).

## Level 2: Optimizing with `strictTemplates` (Mid)
**Goal**: Leverage `strictTemplates` to catch more template-related type errors during compilation.
- **Task**: Create a component with an `@Input` that could potentially be `null` or `undefined`, and handle it gracefully.
- **Requirement**:
  - In your `angular.json` or `tsconfig.app.json`, ensure `strictTemplates` is set to `true` (if not already).
  - Create a `UserDisplayComponent` (standalone) that accepts an `@Input()` `user?: { name: string; email: string }`. Make the `user` input optional (`user?`).
  - In the `UserDisplayComponent`'s template, try to display `user.name` and `user.email` directly using `{{ user.name }}` without any null-checking.
  - Observe the AOT build errors (e.g., "Object is possibly 'undefined'").
  - Fix the template errors by using Angular's safe navigation operator (`?.`) (e.g., `{{ user?.name }}`) or `*ngIf` to ensure `user` is not `null` or `undefined` before accessing its properties.
  - Add a button in a parent component to toggle passing `null` vs. a valid user object to `UserDisplayComponent`.

## Level 3: Simulating JIT vs. AOT Bundle Size (Senior/Architect)
**Goal**: Understand the impact of JIT vs. AOT on bundle size and performance (conceptually, as JIT is no longer common in Angular CLI).
- **Task**: This challenge is primarily conceptual and exploratory due to modern Angular's default AOT. It aims to understand the "why" rather than direct implementation.
- **Requirement**:
  - (No direct coding for this part, as forcing JIT in modern Angular for a full app is non-trivial and often not recommended).
  - **Research**: Investigate the typical bundle size difference (or lack thereof) between a modern Angular `ng build` (AOT) and a theoretical JIT build (e.g., by finding older articles/documentation or understanding what part of the compiler was removed).
  - **Identify**: Explain *what* part of the Angular framework makes up the bulk of the "JIT compiler" code that is removed in AOT builds.
  - **Discuss**: In a short markdown file (`hands-on/bundle-size-report.md`), discuss how AOT compilation enables better tree-shaking and what types of unused code it helps eliminate, leading to smaller bundles.
  - **Bonus**: If you can find a minimal, older Angular setup that still clearly distinguishes JIT from AOT builds (e.g., Angular 5-8), set it up and compare the `main.js` bundle sizes for JIT vs. AOT. (This is advanced and might require significant effort in finding and configuring an old environment).
