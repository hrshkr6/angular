/**
 * Represents a product in the store.
 * Using an interface for type safety throughout the application.
 */
export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
}
