import type { Product, ProductCreateInput } from '../domain/product.js'
import type { ProductsRepo } from './productsRepo.js'
import type { DbReq } from '../ipc/dbProtocol.js'
import { isDbRes } from '../ipc/dbProtocol.js'

// Worker side, For persistence, workers “RPC” to the primary via IPC: process.send {type: 'db:req'}, waits for
// response { type: 'db:res} comes back and resolves the Promise in Map for specific requestID

type Sendable = { send?: (message: unknown) => boolean }
type MessageSource = Sendable & {
  on: (event: 'message', cb: (message: unknown) => void) => void
}

function randomId(): string {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export class IpcProductsRepo implements ProductsRepo {
  private readonly pending = new Map<
    string,
    { resolve: (value: unknown) => void; reject: (err: Error) => void }
  >()

  constructor(private readonly proc: MessageSource) {
    if (!proc.send)
      throw new Error('IPC transport not available (process.send is missing)')
    proc.on('message', (msg: unknown) => {
      if (!isDbRes(msg)) return
      const message = msg

      const pending = this.pending.get(message.requestId)
      if (!pending) return
      this.pending.delete(message.requestId)

      if (message.ok) pending.resolve(message.data)
      else pending.reject(new Error(message.message))
    })
  }

  private request<T>(
    op: DbReq['op'],
    payload: Omit<DbReq, 'type' | 'requestId' | 'op'> = {} as any,
  ): Promise<T> {
    const requestId = randomId()
    const msg: DbReq = {
      type: 'db:req',
      requestId,
      op,
      ...(payload as any),
    } as DbReq

    return new Promise<T>((resolve, reject) => {
      this.pending.set(requestId, {
        resolve: resolve as unknown as (value: unknown) => void,
        reject,
      })
      const ok = this.proc.send?.(msg) ?? false
      if (!ok) {
        this.pending.delete(requestId)
        reject(new Error('Failed to send IPC message'))
      }
    })
  }

  async list(): Promise<Product[]> {
    return this.request<Product[]>('list')
  }

  async getById(id: string): Promise<Product | undefined> {
    return this.request<Product | undefined>('getById', { id } as any)
  }

  async create(input: ProductCreateInput): Promise<Product> {
    return this.request<Product>('create', { input } as any)
  }

  async updateById(
    id: string,
    input: ProductCreateInput,
  ): Promise<Product | undefined> {
    return this.request<Product | undefined>('updateById', {
      id,
      input,
    } as any)
  }

  async deleteById(id: string): Promise<boolean> {
    return this.request<boolean>('deleteById', { id } as any)
  }
}
