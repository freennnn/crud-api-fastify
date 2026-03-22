import http, { type IncomingMessage, type ServerResponse } from 'node:http'

export type LoadBalancerOpts = {
  listenPort: number
  targetPorts: number[]
  host?: string
}

export function startLoadBalancer(opts: LoadBalancerOpts) {
  const host = opts.host ?? '127.0.0.1'
  const targets = opts.targetPorts
  let idx = 0

  if (targets.length === 0) {
    throw new Error('No worker target ports provided')
  }

  // not a fastify, just node http server
  const server = http.createServer(
    (req: IncomingMessage, res: ServerResponse) => {
      // on EVERY request to lb
      const url = req.url ?? '/'
      if (!url.startsWith('/api')) {
        res.statusCode = 404
        res.setHeader('content-type', 'application/json')
        res.end(JSON.stringify({ message: 'Endpoint not found' }))
        return
      }

      const targetPort = targets[idx]
      idx = (idx + 1) % targets.length

      const proxyReq = http.request(
        {
          host,
          port: targetPort,
          method: req.method,
          path: url,
          headers: req.headers,
        },
        (proxyRes) => {
          res.statusCode = proxyRes.statusCode ?? 502
          for (const [k, v] of Object.entries(proxyRes.headers)) {
            if (typeof v !== 'undefined') res.setHeader(k, v as any)
          }
          proxyRes.pipe(res)
        },
      )

      proxyReq.on('error', () => {
        res.statusCode = 502
        res.setHeader('content-type', 'application/json')
        res.end(JSON.stringify({ message: 'Bad gateway' }))
      })

      req.pipe(proxyReq)
    },
  )

  return new Promise<{ close: () => Promise<void> }>((resolve, reject) => {
    server.once('error', reject)
    server.listen(opts.listenPort, host, () => {
      resolve({
        close: async () =>
          new Promise<void>((r) => {
            server.close(() => r())
          }),
      })
    })
  })
}
