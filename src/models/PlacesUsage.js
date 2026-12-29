import mongoose from 'mongoose'

// Contatori delle ricerche di negozi (Google Places): uno per mese (globale) e uno per utente e giorno.
// `expiresAt` fa cancellare i vecchi contatori da MongoDB (indice TTL).
const PlacesUsageSchema = new mongoose.Schema({
  key:       { type: String, required: true, unique: true },
  count:     { type: Number, default: 0 },
  expiresAt: { type: Date, index: { expires: 0 } }
})

export default mongoose.model('PlacesUsage', PlacesUsageSchema)
