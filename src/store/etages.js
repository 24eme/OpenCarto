import { reactive } from 'vue'
import { datasRef, ecrirePlan } from './postes.js'
import { putPlanImage } from './db.js'

export const etagesConfig = reactive([])

export function etageid2label(etageLabel) {
  const found = etagesConfig.find(
    (etage) => normalizeLabel(etage.label) === normalizeLabel(etageLabel),
  );
  return found.label;
}

export function normalizeLabel(label) {
  return String(label)
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}


export async function ajouterEtage(label, blob, bounds) {
  let plan = datasRef.value.plan;

  if (!plan) {
      const passageIdParts = datasRef.value.passageId.split('-');
      plan = {
        id: 'PLAN-' + passageIdParts[1] + '-' + passageIdParts[2],
        dateCreation: null,
        etablissement: 'ETABLISSEMENT-' + passageIdParts[1],
        identifiant: passageIdParts[1] + '-' + passageIdParts[2],
        etages: {},
      };
    }

  const planId = plan.id;
  const etages = { ...(plan.etages) };
  const nextIndex = Object.keys(etages).reduce(
    (max, k) => Math.max(max, Number(k)), -1
  ) + 1

  etages[nextIndex] = { label, bounds }

  await putPlanImage(`${planId}::${normalizeLabel(label)}::${nextIndex}`, blob)

  ecrirePlan({ ...plan, etages })
  etagesConfig.push({ id: String(nextIndex), label, bounds })

  return nextIndex
}

export function importEtagesDepuisStorage() {
  const etages = datasRef.value.plan?.etages ?? {}
  const config = Object.entries(etages).map(([index, e]) => ({
    id: index,
    label: e.label,
    bounds: e.bounds,
  }))
  etagesConfig.splice(0, etagesConfig.length, ...config)
}
