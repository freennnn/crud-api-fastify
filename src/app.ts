import Fastify, { type FastifyInstance } from 'fastify'
import { LocalProductsRepo } from './db/localProductsRepo.js'
import { productsRoutes } from './routes/products.js'
import { ProductsService } from './services/productsService.js'

type BuildAppOpts = {
  productsService?: ProductsService
}

export function buildApp(opts: BuildAppOpts = {}): FastifyInstance {
  const app = Fastify({ logger: true })
  const productsService =
    opts.productsService ?? new ProductsService(new LocalProductsRepo())

  app.get('/api/health', async () => {
    return { ok: true }
  })

  app.get('/favicon.ico', async (_req, reply) => {
    return reply.code(204).send()
  })

  app.register(productsRoutes, {
    prefix: '/api/products',
    service: productsService,
  })

  app.setNotFoundHandler(async (_req, reply) => {
    return reply.code(404).send({ message: 'Endpoint not found' })
  })

  app.setErrorHandler(async (err, req, reply) => {
    req.log.error(err)
    if (reply.sent) return
    return reply.code(500).send({ message: 'Internal Server Error' })
  })

  return app
}
