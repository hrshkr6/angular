import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { ProductService } from '../../services/product.service';
import { Product } from '../../models/product.model';
import { switchMap } from 'rxjs';

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="container" *ngIf="product">
      <a routerLink="/" class="back-link">← Back to Products</a>
      <div class="product-detail">
        <img [src]="product.imageUrl" [alt]="product.name">
        <div class="info">
          <h1>{{ product.name }}</h1>
          <p class="price">{{ product.price | currency }}</p>
          <p class="description">{{ product.description }}</p>
          <button class="btn">Add to Cart</button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .container { padding: 20px; max-width: 1000px; margin: 0 auto; }
    .back-link { display: block; margin-bottom: 20px; color: #3f51b5; text-decoration: none; }
    .product-detail { display: flex; gap: 40px; align-items: start; }
    .product-detail img { max-width: 500px; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
    .info { flex: 1; }
    .price { font-size: 1.5rem; font-weight: bold; color: #2ecc71; }
    .description { font-size: 1.1rem; line-height: 1.6; color: #666; margin: 20px 0; }
    .btn { background: #2c3e50; color: white; border: none; padding: 12px 24px; border-radius: 4px; cursor: pointer; font-size: 1rem; }
  `]
})
export class ProductDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private productService = inject(ProductService);
  private title = inject(Title);
  private meta = inject(Meta);

  product?: Product;

  ngOnInit(): void {
    /**
     * Data fetching with route parameters.
     * SSR handles this by parsing the URL on the server,
     * fetching the data, and populating the meta tags for crawlers.
     */
    this.route.paramMap.pipe(
      switchMap(params => {
        const id = Number(params.get('id'));
        return this.productService.getProductById(id);
      })
    ).subscribe(product => {
      this.product = product;
      if (product) {
        // Dynamic Title and Meta Tags - Crucial for SEO in SSR
        this.title.setTitle(`${product.name} - My SSR Store`);
        this.meta.updateTag({ name: 'description', content: product.description });
        this.meta.updateTag({ property: 'og:title', content: product.name });
        this.meta.updateTag({ property: 'og:image', content: product.imageUrl });
      }
    });
  }
}
