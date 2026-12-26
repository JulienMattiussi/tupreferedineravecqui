import type { IncomingMessage } from 'node:http'
import type { Plugin } from 'vite'

/**
 * Serves api/*.ts under /api in `vite` dev, as Vercel does in production,
 * so the global stats work locally (against the in-memory store).
 */
export function devApi(): Plugin {
  return {
    name: 'dev-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const route = /^\/api\/(\w+)$/.exec(req.url?.split('?')[0] ?? '')?.[1]
        if (!route) return next()
        try {
          const handlers = await server.ssrLoadModule(`/api/${route}.ts`)
          const handler = handlers[req.method ?? 'GET'] as
            ((request: Request) => Promise<Response>) | undefined
          if (!handler) {
            res.statusCode = 405
            return res.end()
          }
          const body = req.method === 'POST' ? await readBody(req) : undefined
          const response = await handler(
            new Request(`http://localhost${req.url}`, { method: req.method, body }),
          )
          res.statusCode = response.status
          response.headers.forEach((value, key) => res.setHeader(key, value))
          res.end(Buffer.from(await response.arrayBuffer()))
        } catch (error) {
          next(error)
        }
      })
    },
  }
}

async function readBody(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = []
  for await (const chunk of req) chunks.push(chunk as Buffer)
  return Buffer.concat(chunks).toString()
}
