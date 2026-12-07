# Angular SSR & SSG Demo Application

This project demonstrates how to use **Server-Side Rendering (SSR)** and **Static Site Generation (SSG)** with Angular (v17+).

## 🚀 Key Concepts

### 1. Server-Side Rendering (SSR)
- **What it is:** The server generates the full HTML for a page on each request.
- **Benefits:** 
  - Better SEO (crawlers see the content immediately).
  - Faster initial load (First Contentful Paint).
  - Better performance on low-end devices.
- **How it works in this app:** The `ProductService` fetches data, and the server renders the `HomeComponent` or `ProductDetailComponent` with that data before sending it to the browser.

### 2. Static Site Generation (SSG) / Prerendering
- **What it is:** The HTML is generated at **build time**. The server doesn't need to do anything at request time except serve static files.
- **Benefits:** 
  - Extremely fast (served from CDN).
  - Most secure (no server-side code execution per request).
- **How it works in Angular:** During the build process, the Angular CLI visits specified routes and saves the rendered HTML as static files.

---

## 🛠️ Step-by-Step Setup

### 1. Create a new project with SSR
If you are starting from scratch:
```bash
ng new my-app --ssr
```
This automatically sets up:
- `src/main.server.ts`
- `src/server.ts` (Express server)
- `angular.json` configuration for SSR.

### 2. Adding SSR to an existing project
If you already have an Angular app:
```bash
ng add @angular/ssr
```

---

## 🏗️ How to Build and Run

### Running in Development (SSR enabled)
To see SSR in action during development:
```bash
npm start
```
*Note: In the new Angular build system, `ng serve` automatically handles SSR.*
Open `http://localhost:4200`. If you "View Page Source", you will see the fully rendered HTML instead of just `<app-root></app-root>`.

### Building for Production (SSR)
To build the application for a server environment:
```bash
npm run build
```
This produces the output in `dist/angular-ssr-app`.
- The `browser` folder contains static assets.
- The `server` folder contains the server-side code.

To run the production SSR server:
```bash
node dist/angular-ssr-app/server/server.mjs
```

### Building for SSG (Prerendering)
By default, the build might already be configured for prerendering. You can explicitly enable it or specify routes:

```bash
ng build --prerender
```

To specify dynamic routes for prerendering (e.g., product pages):
1. Create a `routes.txt` file in your root:
```text
/
/product/1
/product/2
/product/3
```
2. Build with the routes file:
```bash
ng build --prerender --routes-file routes.txt
```
This will generate static HTML files for these routes in the `browser` folder, which can be served by any static web server (like Nginx, S3, or Netlify).

---

## 🛠️ Configuring SSR vs SSG (New in Angular)

In modern Angular (v19+), you control how each route is rendered in `src/app/app.routes.server.ts`.

### 1. Static Site Generation (SSG)
Use `RenderMode.Prerender`. The route will be turned into a static HTML file during `npm run build`.
```typescript
{
  path: '',
  renderMode: RenderMode.Prerender
}
```

### 2. Server-Side Rendering (SSR)
Use `RenderMode.Server`. The server will render this page on every request. This is ideal for dynamic data that changes often.
```typescript
{
  path: 'product/:id',
  renderMode: RenderMode.Server
}
```

### 3. Client-Side Rendering (CSR)
Use `RenderMode.Client`. The server will just send the empty shell, and the browser will render everything. Use this for private user dashboards or pages that don't need SEO.

---

## 📝 Demo App Features
- **Meaningful Comments:** Check `src/app/services/product.service.ts` and components for explanations.
- **SEO Optimization:** See `src/app/pages/product-detail/product-detail.component.ts` to see how `Title` and `Meta` services are used to update tags dynamically on the server.
- **Hydration:** The app uses Angular's new **Hydration** feature (`provideClientHydration()`), which avoids the "flicker" when the client-side app takes over from the server-rendered HTML.

---

## 🧪 Testing SSR
1. Run `npm run dev`.
2. Disable JavaScript in your browser.
3. Refresh the page.
4. You should still see the product list and details! This proves the server is doing the work.
