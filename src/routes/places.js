import { reserveSearch } from '../utils/placesLimit.js'

// Il client chiede il via libera prima di ogni ricerca di negozi su Google Places (il conteggio è sul server).
export default async function placesRoutes(app) {
  // POST /api/places/search — 200 { ok, remainingToday, remainingMonth } oppure 429 { error, scope }
  app.post('/search', { preHandler: [app.authenticate], config: { rateLimit: { max: 30, timeWindow: '1 minute' } } }, async (req, reply) => {
    const r = await reserveSearch(req.user.sub)
    if (r.ok) return r
    return reply.status(429).send({
      error: r.scope === 'user'
        ? `Hai raggiunto il limite di ${r.perUserDaily} ricerche al giorno. Riprova domani.`
        : 'Le ricerche di negozi sono temporaneamente sospese perché è stato raggiunto il limite mensile. Riprova il mese prossimo.',
      scope: r.scope
    })
  })
}
