import { forward } from "./forward.js";
import { backward } from "./backward.js";
import { viterbi } from "./viterbi.js";

export function resolverHMM(modelo, algoritmo, secuencia) {

    switch (algoritmo) {

        case "forward":
            return forward(modelo, secuencia);

        case "backward":
            return backward(modelo, secuencia);

        case "viterbi":
            return viterbi(modelo, secuencia);

        default:
            throw new Error("Debes seleccionar Forward, Backward o Viterbi.");
    }
}