import 'dotenv/config'
import cluster from 'node:cluster'
import os from 'node:os'
import { LocalProductsRepo } from './db/localProductsRepo.js'
import { startLoadBalancer } from './lb.js'
import { isDbReq } from './ipc/dbProtocol.js'

// RPC server: forks workers, attaches worker.on, revies { type:'db:req'}, runs localProductsRepo, replies workers.send({type: 'db:res'})

const basePort = Number(process.env.PORT ?? 4000)
const host = process.env.HOST ?? '127.0.0.1'

if (!Number.isFinite(basePort) || basePort <= 0) {
  throw new Error('Invalid PORT. Provide a positive number in .env')
}

async function main() {
  if (!cluster.isPrimary) {
    // cluster.fork() runs the same entrypoint in each worker process,
    // so we delegate to the worker bootstrap module here and skip all further worker and w.on setup
    await import('./worker.js')
    return
  }

  const parallelism =
    typeof os.availableParallelism === 'function'
      ? os.availableParallelism()
      : os.cpus().length
  const workersCount = Math.max(1, parallelism - 1)
  const workerPorts = Array.from(
    { length: workersCount },
    (_, i) => basePort + 1 + i,
  )

  const repo = new LocalProductsRepo()

  for (let i = 0; i < workersCount; i++) {
    const w = cluster.fork({
      ...process.env,
      PORT: String(workerPorts[i]),
      HOST: host,
    })

    w.on('message', async (msg: unknown) => {
      if (!isDbReq(msg)) return
      const requestId = msg.requestId

      try {
        switch (msg.op) {
          case 'list': {
            const data = await repo.list()
            w.send({ type: 'db:res', requestId, ok: true, data })
            return
          }
          case 'getById': {
            const data = await repo.getById(msg.id)
            w.send({ type: 'db:res', requestId, ok: true, data })
            return
          }
          case 'create': {
            const data = await repo.create(msg.input)
            w.send({ type: 'db:res', requestId, ok: true, data })
            return
          }
          case 'updateById': {
            const data = await repo.updateById(msg.id, msg.input)
            w.send({ type: 'db:res', requestId, ok: true, data })
            return
          }
          case 'deleteById': {
            const data = await repo.deleteById(msg.id)
            w.send({ type: 'db:res', requestId, ok: true, data })
            return
          }
        }
      } catch (err) {
        w.send({
          type: 'db:res',
          requestId,
          ok: false,
          message: 'DB operation failed',
        })
      }
    })
  }

  await startLoadBalancer({
    listenPort: basePort,
    targetPorts: workerPorts,
    host,
  })

  console.log(`Load balancer listening at http://${host}:${basePort}/api`)
  console.log(
    `Workers listening at ${workerPorts.map((p) => `http://${host}:${p}/api`).join(', ')}`,
  )
}

await main()
