import { forward } from "./forward.js";
import { backward } from "./backward.js";
import { viterbi } from "./viterbi.js";
import { baumWelch } from "./baumWelch.js";

export function resolverHMM(modelo, tipoProblema, datos = {}) {
    const {
        secuencia,
        secuencias,
        metodoEvaluacion = "forward",
        maxIteraciones = 100,
        tolerancia = 0.000001
    } = datos;

    switch (tipoProblema) {
        case "evaluacion":
            // Decide entre Forward (por defecto) o Backward
            if (metodoEvaluacion === "backward") {
                return backward(modelo, secuencia);
            }
            return forward(modelo, secuencia);

        case "codificacion":
        case "decodificacion":
            return viterbi(modelo, secuencia);

        case "aprendizaje": {
            // Acepta un arreglo de secuencias o una sola secuencia envuelta en arreglo
            const listaSecuencias = Array.isArray(secuencias) && secuencias.length > 0
                ? secuencias
                : (Array.isArray(secuencia) ? [secuencia] : []);

            return baumWelch(modelo, listaSecuencias, maxIteraciones, tolerancia);
        }

        default:
            throw new Error(
                "Tipo de problema inválido. Selecciona: evaluacion, codificacion o aprendizaje."
            );
    }
}