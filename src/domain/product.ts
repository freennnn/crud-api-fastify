import { z } from 'zod';

export const productIdSchema = z.string().uuid();

export const productCreateSchema = z.object({
  name: z.string().min(1),
  description: z.string().min(1),
  price: z.number().positive(),
  category: z.string().min(1),
  inStock: z.boolean()
});

export type ProductCreateInput = z.infer<typeof productCreateSchema>;

export type Product = ProductCreateInput & {
  id: string;
};

