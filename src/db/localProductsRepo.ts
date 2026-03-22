import { randomUUID } from 'node:crypto';
import type { Product, ProductCreateInput } from '../domain/product.js';
import type { ProductsRepo } from './productsRepo.js';

export class LocalProductsRepo implements ProductsRepo {
  private readonly products = new Map<string, Product>();

  async list(): Promise<Product[]> {
    return [...this.products.values()];
  }

  async getById(id: string): Promise<Product | undefined> {
    return this.products.get(id);
  }

  async create(input: ProductCreateInput): Promise<Product> {
    const product: Product = { id: randomUUID(), ...input };
    this.products.set(product.id, product);
    return product;
  }

  async updateById(id: string, input: ProductCreateInput): Promise<Product | undefined> {
    const existing = this.products.get(id);
    if (!existing) return undefined;

    const updated: Product = { id, ...input };
    this.products.set(id, updated);
    return updated;
  }

  async deleteById(id: string): Promise<boolean> {
    return this.products.delete(id);
  }
}

