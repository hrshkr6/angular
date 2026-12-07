# Machine Coding Challenges: Progressive Web Apps (PWA)

## Level 1: Basic Offline App (Junior)
**Goal**: Convert an existing Angular application into a basic PWA that works offline.
- **Task**: Start with a simple Angular application (e.g., displaying a list of static items or a calculator).
- **Requirement**:
  - Add PWA capabilities to the application using `ng add @angular/pwa`.
  - Configure the `ngsw-config.json` to pre-cache all essential application assets (`index.html`, `js` files, `css` files, `assets/icons`).
  - Modify the `manifest.webmanifest` to include a `short_name`, `description`, `theme_color`, and suitable icons.
  - Build the application in production mode (`ng build --configuration production`).
  - Serve the `dist/` folder using a static server (e.g., `http-server dist/your-app-name -p 8080`).
  - Verify using Chrome DevTools (Application tab -> Service Workers) that the Service Worker is registered and active.
  - Test by going offline (in DevTools) and reloading the page. The application should still load and be fully functional.

## Level 2: Offline API Data & Update Notification (Mid)
**Goal**: Enhance a PWA to cache API data for offline access and notify users about new application updates.
- **Task**: Create an application that fetches a list of products from a simulated API.
- **Requirement**:
  - Start with a PWA-enabled Angular application.
  - Create a `ProductService` that fetches an array of product objects (e.g., `{ id: number, name: string, price: number }`) from a simulated API endpoint (e.g., `assets/products.json` or a mock service that returns an `Observable` with `delay(500)`).
  - In `ngsw-config.json`, configure a `dataGroup` to cache the API responses for the product list. Use a `performance` (cache-first) strategy with a reasonable `maxSize` and `maxAge`.
  - Display the product list in a `ProductListComponent`.
  - Implement the `SwUpdate` service to detect and notify the user about new application versions. Show a banner or a toast message when a new version is available, with a button to "Update Now" that activates the new version and reloads the page.
  - Test by deploying a new version of your app (e.g., change a text label), then observing the update notification in the browser. Test offline API access.

## Level 3: Custom Install Prompt & Offline Fallback (Senior/Architect)
**Goal**: Implement a custom "Add to Home Screen" (A2HS) prompt and a custom offline fallback page.
- **Task**: Create a PWA that gives the user control over when to install the app and provides a custom experience when offline.
- **Requirement**:
  - Start with a PWA-enabled Angular application.
  - **Custom Install Prompt**:
    *   Listen for the `beforeinstallprompt` event on `window`. Prevent its default behavior.
    *   Store the event object.
    *   Display a custom UI element (e.g., a button "Install App") somewhere in your application.
    *   When the user clicks your custom "Install App" button, trigger the stored `prompt()` method of the `beforeinstallprompt` event. Log the user's choice (accepted/dismissed).
  - **Custom Offline Fallback Page**:
    *   Create a simple `OfflineComponent` (standalone) that displays a friendly message like "You are offline. Please check your internet connection."
    *   Configure `ngsw-config.json` to use `/offline` as the `navigationUrls` and `index` for the `navigationRequestStrategy` and set `start_url` in the `manifest.webmanifest` accordingly.
    *   Add a route for `/offline` that points to your `OfflineComponent`.
    *   Test by going offline (in DevTools) and trying to navigate to a page that isn't pre-cached or trying to access a non-existent route. The `OfflineComponent` should be displayed.
