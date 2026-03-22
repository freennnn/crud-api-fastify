import type { Product, ProductCreateInput } from '../domain/product.js'
import type { ProductsRepo } from '../db/productsRepo.js'

export class ProductsService {
  constructor(private readonly repo: ProductsRepo) {}

  async list(): Promise<Product[]> {
    return this.repo.list()
  }

  async getById(id: string): Promise<Product | undefined> {
    return this.repo.getById(id)
  }

  async create(input: ProductCreateInput): Promise<Product> {
    return this.repo.create(input)
  }

  async updateById(
    id: string,
    input: ProductCreateInput,
  ): Promise<Product | undefined> {
    return this.repo.updateById(id, input)
  }

  async deleteById(id: string): Promise<boolean> {
    return this.repo.deleteById(id)
  }
}
