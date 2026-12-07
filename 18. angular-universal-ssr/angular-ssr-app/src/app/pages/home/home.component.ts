import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ProductService } from '../../services/product.service';
import { Product } from '../../models/product.model';
import { Observable } from 'rxjs';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="container">
      <h1>Welcome to Angular SSR Demo</h1>
      <p>This page is rendered on the server, which is great for SEO and initial load speed.</p>
      
      @if (products$ | async; as products) {
        <div class="product-grid">
          @for (product of products; track product.id) {
            <div class="product-card">
              <img [src]="product.imageUrl" [alt]="product.name">
              <h3>{{ product.name }}</h3>
              <p>{{ product.description }}</p>
              <p class="price">{{ product.price | currency }}</p>
              <a [routerLink]="['/product', product.id]" class="btn">View Details</a>
            </div>
          }
        </div>
      } @else {
        <p>Loading products...</p>
      }
    </div>
  `,
  styles: [`
    .container { padding: 20px; max-width: 1200px; margin: 0 auto; }
    .product-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 20px; margin-top: 20px; }
    .product-card { border: 1px solid #ddd; padding: 15px; border-radius: 8px; text-align: center; }
    .product-card img { max-width: 100%; border-radius: 4px; }
    .price { font-weight: bold; color: #2c3e50; font-size: 1.2rem; }
    .btn { display: inline-block; background: #3f51b5; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px; }
  `]
})
export class HomeComponent implements OnInit {
  private productService = inject(ProductService);
  products$!: Observable<Product[]>;

  ngOnInit(): void {
    /**
     * When using SSR, this call happens on the server.
     * The generated HTML will already contain the product list.
     */
    this.products$ = this.productService.getProducts();
  }
}
