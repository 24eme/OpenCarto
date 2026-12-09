import './assets/main.css'

import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { datasRef, importFromServer } from "@/store/postes";
import { importEtagesDepuisStorage } from '@/store/etages.js'

const passageIdFromUrl = new URLSearchParams(window.location.search).get('passageId')

if (passageIdFromUrl) {
  datasRef.value = { ...datasRef.value, passageId: passageIdFromUrl }
  localStorage.setItem('datas', JSON.stringify(datasRef.value))
} else if (!datasRef.value.passageId) {
  console.error("Aucun passageId dans l'URL et aucun en storage : impossible d'importer")
}

//si le chargement de l'appli est trop longue changer cette mecanique
//ou mettre un loader en attendant
await importFromServer();

importEtagesDepuisStorage();

const app = createApp(App)

app.use(router)

app.mount('#app')
