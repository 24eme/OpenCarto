import { ref } from 'vue'
import { getPlanImage } from './db.js'

const STORAGE_KEY = "datas";
const urlReceiveApi = "";

let enModif = false;

function marquerEnModif() {
  enModif = true;
}

function lireStorage() {
  const brut = localStorage.getItem(STORAGE_KEY);
  if (!brut) {
    return { plans: [], passageId: null, postes: [] };
  }
  try {
    const parsed = JSON.parse(brut);

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      console.error("Format de storage invalide, réinitialisation.");
      return { plans: [], passageId: null, postes: [] };
    }

    return {
      plans: parsed.plans ?? [],
      passageId: parsed.passageId ?? null,
      postes: parsed.postes ?? [],
    };
  } catch (e) {
    console.error("Données corrompues dans localStorage, réinitialisation.", e);
    return { plans: [], passageId: null, postes: [] };
  }
}

const datasRef = ref(lireStorage());
const postesRef = ref(datasRef.value.postes);

export { postesRef, datasRef }

import { putPlanImage, dataURLtoBlob } from './db.js'

function toArray(value) {
  if (Array.isArray(value)) {
    return value;
  }

  if (value && typeof value === 'object') {
    return Object.values(value);
  }

  return [];
}

export async function importFromServer() {
  if (enModif) {
    console.warn("importFromServer ignorée : modifications locales en cours");
    return;
  }

  try {
    const res = await fetch(urlGetApi, { method: 'GET' });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const datas = await res.json();

    const plansArray = toArray(datas.plans);
    const postesArray = toArray(datas.postes);

    const plansMeta = [];
    const imagesToStore = [];
    for (const plan of plansArray) {
      const { image, ...meta } = plan;
      plansMeta.push(meta);
      if (image) {
        try {
          imagesToStore.push({ id: plan.id, blob: dataURLtoBlob(image) });
        } catch (e) {
          console.error(`Image invalide pour le plan ${plan.id}`, e);
        }
      }
    }

    await Promise.all(imagesToStore.map(({ id, blob }) => putPlanImage(id, blob)));

    datasRef.value = {
      plans: plansMeta,
      passageId: datas.passageId,
      postes: postesArray,
    };
    postesRef.value = postesArray;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(datasRef.value));
  } catch (e) {
    console.error('mauvaise réception des données : ', e);
  }
}

// les valeurs de start et end sont incluses
export const range = (start, end, step = 1) => {
  let output = [];

  if (typeof end === "undefined") {
    end = start;
    start = 0;
  }

  for (let i = start; i <= end; i += step) {
    output.push(i);
  }

  return output;
};

export function ecrirePostes(postes) {
  marquerEnModif();
  datasRef.value.postes = postes;
  postesRef.value = postes;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(datasRef.value));
}

export function ecrirePlans(plans) {
  marquerEnModif();
  datasRef.value.plans = plans;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(datasRef.value));
}

export function fetchPostes() {
  return postesRef.value;
}

export function fetchDatas() {
  return datasRef.value;
}

export function createPoste(poste) {
  const nouveauPoste = {
    ...poste,
    id: Date.now().toString(36) + Math.random().toString(36).substring(2),
    creeLe: new Date().toISOString(),
  }
  ecrirePostes([...postesRef.value, nouveauPoste]);
  return nouveauPoste;
}

export function updateConsommation(id, pourcentage, commentaire, anomalies) {
  const nouveaux = postesRef.value.map((p) => {
    if (p.id !== id) {
      return p;
    }

    const maj = { ...p, pourcentage_conso: pourcentage };

    if (commentaire !== undefined) {
      maj.commentaire_suivi_conso = commentaire;
    }
    if (anomalies !== undefined) {
      maj.anomalies = anomalies;
    }

    return maj;
  });

  ecrirePostes(nouveaux);
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  })
}

export async function construirePayloadPourServeur() {
  const datas = datasRef.value;
  const plans = await Promise.all(
    datas.plans.map(async (plan) => {
      const blob = await getPlanImage(plan.id);
      if (!blob) {
        return plan;
      }
      const image = await blobToBase64(blob);
      return { ...plan, image };
    })
  )
  return {
    passageId: datas.passageId,
    postes: datas.postes,
    plans,
  };
}
