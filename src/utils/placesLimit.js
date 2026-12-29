// Limite alle ricerche di negozi di pesca (Google Places) per restare nel livello gratuito.
// Attivabile e configurabile da Admin → Configurazione → «Ricerca negozi (Google Places)».
// Il client chiede un «via libera» prima di ogni ricerca (POST /api/places/search); il contatore è sul server e atomico.
import AppConfig from '../config.js'
import PlacesUsage from '../models/PlacesUsage.js'

const config = new AppConfig()
const mem = new Map() // senza database (sviluppo/test): contatori in memoria

export const limitSettings = () => ({
  enabled: config.get('places.searchLimitEnabled', false) === true || config.get('places.searchLimitEnabled', false) === 'true',
  monthly: Math.max(0, Math.floor(Number(config.get('places.searchMonthlyLimit', 1000)) || 0)),
  perUserDaily: Math.max(0, Math.floor(Number(config.get('places.searchPerUserDaily', 10)) || 0))
})

export const monthKey = (d = new Date()) => d.toISOString().slice(0, 7)
export const dayKey = (d = new Date()) => d.toISOString().slice(0, 10)

// Decisione pura: `after` sono i contatori già incrementati di questa richiesta. Limite 0 = nessun limite di quel tipo.
export function evaluate(settings, after) {
  if (!settings.enabled) return { ok: true }
  if (settings.monthly > 0 && after.month > settings.monthly) return { ok: false, scope: 'global' }
  if (settings.perUserDaily > 0 && after.userDay > settings.perUserDaily) return { ok: false, scope: 'user' }
  return { ok: true }
}

async function bump(key, delta, expiresAt) {
  if (!PlacesUsage.db || PlacesUsage.db.readyState !== 1) { const n = (mem.get(key) || 0) + delta; mem.set(key, n); return n }
  const doc = await PlacesUsage.findOneAndUpdate({ key }, { $inc: { count: delta }, $setOnInsert: { expiresAt } }, { upsert: true, new: true }).lean()
  return doc.count
}

const endOfMonth = (d) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 2, 1))
const endOfDayPlus = (d) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 2))

// Prenota una ricerca. Se supera un limite annulla la prenotazione e risponde ok:false con l'ambito (global | user).
export async function reserveSearch(userId, now = new Date()) {
  const s = limitSettings()
  if (!s.enabled) return { ok: true, enabled: false }
  const mKey = `places:m:${monthKey(now)}`, uKey = `places:u:${userId}:${dayKey(now)}`
  const month = await bump(mKey, 1, endOfMonth(now))
  const userDay = await bump(uKey, 1, endOfDayPlus(now))
  const r = evaluate(s, { month, userDay })
  if (!r.ok) {
    await bump(mKey, -1, endOfMonth(now)); await bump(uKey, -1, endOfDayPlus(now))
    return { ...r, enabled: true, monthly: s.monthly, perUserDaily: s.perUserDaily }
  }
  return {
    ok: true, enabled: true,
    remainingToday: s.perUserDaily > 0 ? s.perUserDaily - userDay : null,
    remainingMonth: s.monthly > 0 ? s.monthly - month : null
  }
}
