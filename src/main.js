import './assets/main.css'

import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { importFromServer } from "@/store/postes";
import { importEtagesDepuisStorage } from '@/store/etages.js'

//si le chargement de l'appli est trop longue changer cette mecanique
//ou mettre un loader en attendant
await importFromServer();

importEtagesDepuisStorage();

const app = createApp(App)

app.use(router)

app.mount('#app')
