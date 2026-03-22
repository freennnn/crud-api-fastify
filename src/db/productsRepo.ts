import type { Product, ProductCreateInput } from '../domain/product.js'

export interface ProductsRepo {
  list(): Promise<Product[]>
  getById(id: string): Promise<Product | undefined>
  create(input: ProductCreateInput): Promise<Product>
  updateById(
    id: string,
    input: ProductCreateInput,
  ): Promise<Product | undefined>
  deleteById(id: string): Promise<boolean>
}
