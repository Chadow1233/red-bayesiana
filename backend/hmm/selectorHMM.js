import { forward } from "./forward.js";
import { backward } from "./backward.js";
import { viterbi } from "./viterbi.js";
import { baumWelch } from "./baumWelch.js";

export function resolverHMM(modelo, algoritmo, secuencia) {
    switch (algoritmo) {
        case "forward":
            return forward(modelo, secuencia);

        case "backward":
            return backward(modelo, secuencia);

        case "viterbi":
            return viterbi(modelo, secuencia);

        case "baumWelch":
            return baumWelch(modelo, secuencia);

        default:
            throw new Error("Debes seleccionar un algoritmo HMM válido.");
    }
}