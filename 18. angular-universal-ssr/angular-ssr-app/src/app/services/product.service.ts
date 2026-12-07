import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, delay } from 'rxjs';
import { Product } from '../models/product.model';

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  // Mock data for the demo
  private products: Product[] = [
    {
      id: 1,
      name: 'Modern Web Development with Angular',
      description: 'Learn how to build scalable apps with Angular SSR.',
      price: 49.99,
      imageUrl: 'https://placehold.co/600x400?text=Angular+SSR'
    },
    {
      id: 2,
      name: 'Mastering SSR and SSG',
      description: 'Deep dive into Server-Side Rendering and Static Site Generation.',
      price: 39.99,
      imageUrl: 'https://placehold.co/600x400?text=SSR+vs+SSG'
    },
    {
      id: 3,
      name: 'Angular Performance Patterns',
      description: 'Optimize your Angular applications for maximum speed.',
      price: 59.99,
      imageUrl: 'https://placehold.co/600x400?text=Performance'
    }
  ];

  /**
   * Fetches the list of products.
   * In a real app, this would be an HTTP call.
   * SSR benefit: The server will fetch this data and render the HTML before sending it to the client.
   */
  getProducts(): Observable<Product[]> {
    // Simulating network delay to show that SSR waits for the data
    return of(this.products).pipe(delay(500));
  }

  /**
   * Fetches a single product by ID.
   * Useful for dynamic routes in SSR.
   */
  getProductById(id: number): Observable<Product | undefined> {
    const product = this.products.find(p => p.id === id);
    return of(product).pipe(delay(300));
  }
}
