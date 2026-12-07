import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  /**
   * For the home page, we use Prerender (SSG).
   * This generates a static HTML file at build time.
   */
  {
    path: '',
    renderMode: RenderMode.Prerender
  },
  /**
   * For dynamic product pages, we have two main options:
   * 1. RenderMode.Server: Traditional SSR. The page is rendered on every request.
   * 2. RenderMode.Prerender with getPrerenderParams: SSG for dynamic routes.
   * 
   * We'll use RenderMode.Server here to demonstrate SSR for dynamic content.
   */
  {
    path: 'product/:id',
    renderMode: RenderMode.Server
  },
  /**
   * Fallback for all other routes.
   */
  {
    path: '**',
    renderMode: RenderMode.Prerender
  }
];
