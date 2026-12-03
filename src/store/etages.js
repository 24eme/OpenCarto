import { reactive } from 'vue'
import { datasRef, ecrirePlans } from './postes.js'
import { putPlanImage } from './db.js'

export const etagesConfig = reactive([])

export function etageid2label(etageid) {
  return etagesConfig.find((etage) => etage.id === etageid).label;
}

function normalizeLabel(label) {
  return label
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

export async function ajouterEtage(label, blob, bounds) {
  const cle = normalizeLabel(label)
  const meta = { id: cle, label, bounds }

  etagesConfig.push(meta)
  await putPlanImage(cle, blob)
  ecrirePlans([...datasRef.value.plans, meta])
  return cle
}

export function importEtagesDepuisStorage() {
  etagesConfig.splice(0, etagesConfig.length, ...(datasRef.value.plans ?? []))
}
