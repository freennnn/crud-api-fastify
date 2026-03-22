import { buildApp } from './app.js'
import { IpcProductsRepo } from './db/ipcProductsRepo.js'
import { ProductsService } from './services/productsService.js'

const port = Number(process.env.PORT ?? 4000)
const host = process.env.HOST ?? '127.0.0.1'

if (!Number.isFinite(port) || port <= 0) {
  throw new Error('Invalid PORT. Provide a positive number in env')
}

//instead of local ProductsRepo
const repo = new IpcProductsRepo(process)

const service = new ProductsService(repo)
const app = buildApp({ productsService: service })

await app.listen({ port, host })
