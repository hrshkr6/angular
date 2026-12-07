import { Component, signal } from '@angular/core';
import { RouterOutlet, RouterModule } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterModule],
  template: `
    <header class="header">
      <nav>
        <a routerLink="/" class="logo">Angular SSR Store</a>
      </nav>
    </header>

    <main>
      <router-outlet></router-outlet>
    </main>

    <footer class="footer">
      <p>&copy; 2026 Angular SSR Demo</p>
    </footer>
  `,
  styles: [`
    .header { background: #3f51b5; color: white; padding: 1rem; }
    .logo { color: white; font-size: 1.5rem; text-decoration: none; font-weight: bold; }
    main { min-height: 80vh; }
    .footer { text-align: center; padding: 2rem; background: #f8f9fa; border-top: 1px solid #ddd; margin-top: 2rem; }
  `]
})
export class App {
  protected readonly title = signal('angular-ssr-app');
}
