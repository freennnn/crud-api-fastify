import type { ProductCreateInput } from '../domain/product.js'

export const dbOps = [
  'list',
  'getById',
  'create',
  'updateById',
  'deleteById',
] as const
export type DbOp = (typeof dbOps)[number]

export type DbReq =
  | { type: 'db:req'; requestId: string; op: 'list' }
  | { type: 'db:req'; requestId: string; op: 'getById'; id: string }
  | {
      type: 'db:req'
      requestId: string
      op: 'create'
      input: ProductCreateInput
    }
  | {
      type: 'db:req'
      requestId: string
      op: 'updateById'
      id: string
      input: ProductCreateInput
    }
  | { type: 'db:req'; requestId: string; op: 'deleteById'; id: string }

export type DbRes =
  | { type: 'db:res'; requestId: string; ok: true; data: unknown }
  | { type: 'db:res'; requestId: string; ok: false; message: string }

export function isDbReq(msg: unknown): msg is DbReq {
  const m = msg as any
  return Boolean(
    m &&
    m.type === 'db:req' &&
    typeof m.requestId === 'string' &&
    typeof m.op === 'string' &&
    (dbOps as readonly string[]).includes(m.op),
  )
}

export function isDbRes(msg: unknown): msg is DbRes {
  const m = msg as any
  return Boolean(
    m &&
    m.type === 'db:res' &&
    typeof m.requestId === 'string' &&
    typeof m.ok === 'boolean',
  )
}
