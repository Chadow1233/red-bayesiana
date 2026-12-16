import fs from "node:fs";
import path from "path";
import { fileURLToPath } from "url";
import { ModeloHMM } from "./modeloHMM.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Rutas de archivos unificadas para HMM
const archivoTemporalHMM = path.join(__dirname, "hmmGuardado.tmp.json");
const archivoFinalHMM = path.join(__dirname, "hmmGuardado.json");

function guardarHMM(modelo) {
    const datos = {
        estados: modelo.estados,
        observaciones: modelo.observaciones,
        inicial: modelo.inicial,
        transicion: modelo.transicion,
        emision: modelo.emision
    };

    fs.writeFileSync(
        archivoTemporalHMM,
        JSON.stringify(datos, null, 4)
    );

    fs.renameSync(archivoTemporalHMM, archivoFinalHMM);
}

function cargarHMM() {
    if (!fs.existsSync(archivoFinalHMM)) {
        return null;
    }

    try {
        const datos = JSON.parse(
            fs.readFileSync(archivoFinalHMM, "utf8")
        );

        if (!datos || typeof datos !== "object" || Array.isArray(datos)) {
            throw new Error("El archivo del HMM debe contener un objeto JSON válido.");
        }

        // Al instanciar ModeloHMM se ejecuta automáticamente validar()
        return new ModeloHMM(
            datos.estados,
            datos.observaciones,
            datos.inicial,
            datos.transicion,
            datos.emision
        );
    } catch (error) {
        throw new Error(
            "No se pudo cargar el modelo HMM guardado: " + error.message
        );
    }
}

export { guardarHMM, cargarHMM };