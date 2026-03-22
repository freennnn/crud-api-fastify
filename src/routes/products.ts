import type { FastifyInstance } from 'fastify';
import { productCreateSchema, productIdSchema } from '../domain/product.js';
import type { ProductsService } from '../services/productsService.js';

type ProductsRoutesOpts = {
  service: ProductsService;
};

export async function productsRoutes(app: FastifyInstance, opts: ProductsRoutesOpts) {
  const { service } = opts;

  app.get('/', async (_req, reply) => {
    const products = await service.list();
    return reply.code(200).send(products);
  });

  app.get('/:productId', async (req, reply) => {
    const params = req.params as { productId?: unknown };
    const parsedId = productIdSchema.safeParse(params.productId);
    if (!parsedId.success) return reply.code(400).send({ message: 'productId must be a valid UUID' });

    const product = await service.getById(parsedId.data);
    if (!product) return reply.code(404).send({ message: 'Product not found' });
    return reply.code(200).send(product);
  });

  app.post('/', async (req, reply) => {
    const parsedBody = productCreateSchema.safeParse(req.body);
    if (!parsedBody.success) return reply.code(400).send({ message: 'Invalid request body' });

    const created = await service.create(parsedBody.data);
    return reply.code(201).send(created);
  });

  app.put('/:productId', async (req, reply) => {
    const params = req.params as { productId?: unknown };
    const parsedId = productIdSchema.safeParse(params.productId);
    if (!parsedId.success) return reply.code(400).send({ message: 'productId must be a valid UUID' });

    const parsedBody = productCreateSchema.safeParse(req.body);
    if (!parsedBody.success) return reply.code(400).send({ message: 'Invalid request body' });

    const updated = await service.updateById(parsedId.data, parsedBody.data);
    if (!updated) return reply.code(404).send({ message: 'Product not found' });
    return reply.code(200).send(updated);
  });

  app.delete('/:productId', async (req, reply) => {
    const params = req.params as { productId?: unknown };
    const parsedId = productIdSchema.safeParse(params.productId);
    if (!parsedId.success) return reply.code(400).send({ message: 'productId must be a valid UUID' });

    const deleted = await service.deleteById(parsedId.data);
    if (!deleted) return reply.code(404).send({ message: 'Product not found' });
    return reply.code(204).send();
  });
}

