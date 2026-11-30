<script setup>
import { onMounted, watch, inject } from "vue";
import { etagesConfig } from "@/store/etages.js";
import { posteData, PosteStatuts, getPrefixPoste } from "@/store/posteData.js";
import { fetchPostes } from "@/store/postes.js";
import {
    toLeafletMarker,
    selectPoste,
    setFiltered,
    leafletAddClass,
} from "@/leaflet/utils.js";

const props = defineProps({
    carteId: String,
    carteWidth: String,
    carteHeight: String,
    hasCoordinatesSelector: Boolean,
    layer: String,
});

const emit = defineEmits(["move", "posteSelected", "userMoved"]);

let controle = null;
const groupes = [];
const selectedPoste = inject("selectedPoste", undefined);
const filteredPostes = inject("filteredPostes", []);
const postes = fetchPostes();

function construireGroupeEtage(etage) {
    const calque = L.imageOverlay(etage.image, etage.bounds);
    const marqueurs = L.layerGroup();
    const layerGroupe = L.layerGroup([calque, marqueurs]);
    layerGroupe.bounds = etage.bounds;
    groupes.push({ layerGroupe, label: etage.label, id: etage.id });
    return groupes.at(-1);
}

function chargerPostes() {
    try {
        postes.forEach((poste) => {
            const groupe = groupes.find((g) => g.id === poste.etage);
            if (!groupe || !poste.coordonnees) return;

            const leafletMarker = toLeafletMarker(poste)
                .on("click", () => emit("posteSelected", poste))
                .addTo(groupe.layerGroupe);

            leafletAddClass(
                leafletMarker._icon,
                PosteStatuts.getInfos(poste.statut).class,
            );
        });
    } catch (e) {
        console.error("Impossible de charger les postes :", e);
    }
}

function removeAllMarkers(map, initialLayer) {
    initialLayer.layerGroupe.eachLayer((layer) => {
        if (!(layer instanceof L.Marker)) {
            return;
        }
        initialLayer.layerGroupe.removeLayer(layer)
    })
    map.eachLayer((layer) => {
        if (!(layer instanceof L.Marker)) {
            return;
        }
        map.removeLayer(layer)
    })
}

onMounted(() => {
    etagesConfig.forEach((etage) => construireGroupeEtage(etage));

    const map = L.map(props.carteId, {
        contextmenu: true,
        zoomControl: true,
        minZoom: -3,
        maxZoom: 10,
        maxNativeZoom: 5,
        zoomSnap: 0,
        boxZoom: false,
        wheelDebounceTime: 100,
        crs: L.CRS.Simple,
        attributionControl: false,
        zoomControl: false,
    });

    L.control.attribution({ position: "bottomleft" }).addTo(map);
    L.control.zoom({ position: "topright" }).addTo(map);

    function mettreAJourCoordonnees() {
        const centre = map.getCenter();
        emit("move", { lat: centre.lat, lng: centre.lng });
    }

    const controleCalques = {};
    groupes.forEach((groupe) => {
        controleCalques[groupe.label] = groupe.layerGroupe;
    });
    //controle = L.control.layers(controleCalques).addTo(map);

    const initialLayerIndex = groupes.findIndex(
        (groupe) => groupe.id === props.layer,
    );
    const initialLayer =
        initialLayerIndex !== -1 ? groupes[initialLayerIndex] : groupes.at(0);

    initialLayer.layerGroupe.addTo(map);
    map.fitBounds(initialLayer.layerGroupe.bounds);

    chargerPostes();
    mettreAJourCoordonnees();
    map.on("move", mettreAJourCoordonnees);
    map.on("dragstart", () => emit("userMoved"));

    watch(selectedPoste, (poste) => selectPoste(map, poste), {
        immediate: true,
    });

    watch(filteredPostes, (postes) => setFiltered(map, postes), {
        immediate: true,
    });

    watch(postes, () => {
        removeAllMarkers(map, initialLayer);
        chargerPostes();
    }, { deep: true })
});

// watcher qui se declenche lorsque l'utilisateur ajoute un nouveau plan parce que la length de l'objet
// etagesConfig change. Ensuite, on va comparer l'entrée avec ce qu'on a deja dans les groupes
watch(
    () => etagesConfig.length,
    () => {
        etagesConfig.forEach((etage) => {
            if (groupes.find((g) => g.label === etage.label)) return;

            const newEtage = construireGroupeEtage(etage);
            controle.addBaseLayer(newEtage.layerGroupe, newEtage.label);
        });
    },
);
</script>

<template>
    <div :id="carteId" :style="{ height: carteHeight, width: carteWidth }">
        <slot name="filters"></slot>
    </div>

    <div v-if="hasCoordinatesSelector" class="viseur">
        <span>{{getPrefixPoste(posteData.typePoste)}}{{ posteData.idPoste }}</span>
    </div>
</template>

<style>
.leaflet-marker-poste > div {
    color: #fff;
    border: 2px solid;
    border-radius: 50%;

    width: 100%;
    height: 100%;

    display: flex;
    justify-content: center;
    align-items: center;

    background-color: lch(from var(--accent) l c h);
    border-color: lch(from var(--accent) calc(l - 20) calc(c + 40) h);
    color: black;
}

.leaflet-marker-poste-selected > div {
    --accent: lch(94 17 82) !important;
    color: #111 !important;
}

.leaflet-marker-done > div {
    --accent: lch(68 30 144);
    color: #111;
}
.leaflet-marker-todo > div {
    --accent: lch(48 61 24);
    color: #eee;
}
.leaflet-marker-missing > div,
.leaflet-marker-archived > div {
    --accent: lch(88 0 0);
    border-color: lch(from var(--accent) calc(l - 20) c h);
    border-style: dashed;
    color: #333;
}
.leaflet-marker-swapped > div {
    --accent: lch(79 35 242);
    color: #eee;
}
.leaflet-marker-filtered > div {
    opacity: 0.2;
}
</style>
