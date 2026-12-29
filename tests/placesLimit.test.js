import { test } from 'node:test'
import assert from 'node:assert'
import { evaluate, monthKey, dayKey } from '../src/utils/placesLimit.js'

const on = { enabled: true, monthly: 100, perUserDaily: 5 }

test('limite spento: sempre consentito', () => assert.equal(evaluate({ ...on, enabled: false }, { month: 9999, userDay: 9999 }).ok, true))
test('entro i limiti', () => assert.equal(evaluate(on, { month: 100, userDay: 5 }).ok, true))
test('supera il limite mensile globale', () => assert.deepEqual(evaluate(on, { month: 101, userDay: 1 }), { ok: false, scope: 'global' }))
test('supera il limite giornaliero per utente', () => assert.deepEqual(evaluate(on, { month: 10, userDay: 6 }), { ok: false, scope: 'user' }))
test('zero = nessun limite di quel tipo', () => assert.equal(evaluate({ enabled: true, monthly: 0, perUserDaily: 0 }, { month: 5000, userDay: 500 }).ok, true))
test('chiavi di mese e giorno', () => { const d = new Date('2026-12-29T23:30:00Z'); assert.equal(monthKey(d), '2026-12'); assert.equal(dayKey(d), '2026-12-29') })
