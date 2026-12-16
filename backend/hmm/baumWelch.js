export function baumWelch(modelo, secuencias, maxIteraciones = 100, tolerancia = 0.000001) {

    const estados = modelo.estados;
    const observaciones = modelo.observaciones;

    const cantidadEstados = estados.length;
    const cantidadObservaciones = observaciones.length;

    // Validar las secuencias.
    if (!Array.isArray(secuencias) || secuencias.length === 0) {
        throw new Error("Debes proporcionar al menos una secuencia.");
    }

    if (!Number.isInteger(maxIteraciones) || maxIteraciones < 1) {
        throw new Error("El número de iteraciones debe ser positivo.");
    }

    if (typeof tolerancia !== "number" || tolerancia <= 0) {
        throw new Error("La tolerancia debe ser positiva.");
    }

    // Convertir las observaciones a índices.
    const indicesSecuencias = secuencias.map(secuencia => {

        if (!Array.isArray(secuencia) || secuencia.length === 0) {
            throw new Error("Las secuencias no pueden estar vacías.");
        }

        return secuencia.map(observacion => {

            const indice = observaciones.indexOf(observacion);

            if (indice === -1) {
                throw new Error("Observación desconocida: " + observacion);
            }

            return indice;
        });
    });

    // Crear una copia del modelo.
    let inicial = [...modelo.inicial];
    let transicion = modelo.transicion.map(fila => [...fila]);
    let emision = modelo.emision.map(fila => [...fila]);

    // Calcular Forward y Backward con escalamiento.
    function calcularProbabilidades(secuencia) {

        const cantidad = secuencia.length;

        const alpha = Array.from(
            { length: cantidad },
            () => Array(cantidadEstados).fill(0)
        );

        const beta = Array.from(
            { length: cantidad },
            () => Array(cantidadEstados).fill(0)
        );

        const escalas = Array(cantidad).fill(0);

        // FORWARD: inicialización.
        for (let i = 0; i < cantidadEstados; i++) {
            alpha[0][i] = inicial[i] * emision[i][secuencia[0]];
            escalas[0] += alpha[0][i];
        }

        if (escalas[0] === 0) {
            throw new Error("La secuencia tiene probabilidad cero.");
        }

        for (let i = 0; i < cantidadEstados; i++) {
            alpha[0][i] /= escalas[0];
        }

        // FORWARD: recursividad.
        for (let t = 1; t < cantidad; t++) {

            for (let j = 0; j < cantidadEstados; j++) {

                let suma = 0;

                for (let i = 0; i < cantidadEstados; i++) {
                    suma += alpha[t - 1][i] * transicion[i][j];
                }

                alpha[t][j] = suma * emision[j][secuencia[t]];
                escalas[t] += alpha[t][j];
            }

            if (escalas[t] === 0) {
                throw new Error("La secuencia tiene probabilidad cero.");
            }

            for (let i = 0; i < cantidadEstados; i++) {
                alpha[t][i] /= escalas[t];
            }
        }

        // BACKWARD: inicialización.
        for (let i = 0; i < cantidadEstados; i++) {
            beta[cantidad - 1][i] = 1;
        }

        // BACKWARD: recursividad.
        for (let t = cantidad - 2; t >= 0; t--) {

            for (let i = 0; i < cantidadEstados; i++) {

                let suma = 0;

                for (let j = 0; j < cantidadEstados; j++) {

                    suma += transicion[i][j] *
                            emision[j][secuencia[t + 1]] *
                            beta[t + 1][j];
                }

                beta[t][i] = suma / escalas[t + 1];
            }
        }

        // Calcular la probabilidad logarítmica.
        let logProbabilidad = 0;

        for (let t = 0; t < cantidad; t++) {
            logProbabilidad += Math.log(escalas[t]);
        }

        return {
            alpha,
            beta,
            logProbabilidad
        };
    }

    // Calcular la probabilidad inicial.
    function calcularLogProbabilidad() {

        let total = 0;

        for (const secuencia of indicesSecuencias) {

            const resultado = calcularProbabilidades(secuencia);

            total += resultado.logProbabilidad;
        }

        return total;
    }

    let iteraciones = 0;
    let convergio = false;
    let logProbabilidad = calcularLogProbabilidad();

    // ENTRENAMIENTO BAUM-WELCH.
    while (iteraciones < maxIteraciones) {

        const nuevaInicial = Array(cantidadEstados).fill(0);

        const nuevaTransicion = Array.from(
            { length: cantidadEstados },
            () => Array(cantidadEstados).fill(0)
        );

        const sumaTransicion = Array(cantidadEstados).fill(0);

        const nuevaEmision = Array.from(
            { length: cantidadEstados },
            () => Array(cantidadObservaciones).fill(0)
        );

        const sumaEmision = Array(cantidadEstados).fill(0);

        // Procesar todas las secuencias.
        for (const secuencia of indicesSecuencias) {

            const cantidad = secuencia.length;

            const { alpha, beta } = calcularProbabilidades(secuencia);

            // Calcular Gamma.
            const gamma = Array.from(
                { length: cantidad },
                () => Array(cantidadEstados).fill(0)
            );

            for (let t = 0; t < cantidad; t++) {

                let suma = 0;

                for (let i = 0; i < cantidadEstados; i++) {
                    suma += alpha[t][i] * beta[t][i];
                }

                for (let i = 0; i < cantidadEstados; i++) {
                    gamma[t][i] = alpha[t][i] * beta[t][i] / suma;
                }
            }

            // Actualizar probabilidades iniciales.
            for (let i = 0; i < cantidadEstados; i++) {
                nuevaInicial[i] += gamma[0][i];
            }

            // Actualizar probabilidades de emisión.
            for (let t = 0; t < cantidad; t++) {

                for (let i = 0; i < cantidadEstados; i++) {

                    nuevaEmision[i][secuencia[t]] += gamma[t][i];

                    sumaEmision[i] += gamma[t][i];
                }
            }

            // Calcular Xi y actualizar transiciones.
            for (let t = 0; t < cantidad - 1; t++) {

                let suma = 0;

                for (let i = 0; i < cantidadEstados; i++) {

                    for (let j = 0; j < cantidadEstados; j++) {

                        suma += alpha[t][i] *
                                transicion[i][j] *
                                emision[j][secuencia[t + 1]] *
                                beta[t + 1][j];
                    }
                }

                for (let i = 0; i < cantidadEstados; i++) {

                    for (let j = 0; j < cantidadEstados; j++) {

                        const xi = alpha[t][i] *
                                   transicion[i][j] *
                                   emision[j][secuencia[t + 1]] *
                                   beta[t + 1][j] / suma;

                        nuevaTransicion[i][j] += xi;
                    }

                    sumaTransicion[i] += gamma[t][i];
                }
            }
        }

        // Normalizar probabilidades iniciales.
        const cantidadSecuencias = indicesSecuencias.length;

        for (let i = 0; i < cantidadEstados; i++) {
            nuevaInicial[i] /= cantidadSecuencias;
        }

        // Normalizar matriz de transición.
        for (let i = 0; i < cantidadEstados; i++) {

            if (sumaTransicion[i] > 0) {

                for (let j = 0; j < cantidadEstados; j++) {
                    nuevaTransicion[i][j] /= sumaTransicion[i];
                }

            } else {
                nuevaTransicion[i] = [...transicion[i]];
            }
        }

        // Normalizar matriz de emisión.
        for (let i = 0; i < cantidadEstados; i++) {

            if (sumaEmision[i] > 0) {

                for (let j = 0; j < cantidadObservaciones; j++) {
                    nuevaEmision[i][j] /= sumaEmision[i];
                }

            } else {
                nuevaEmision[i] = [...emision[i]];
            }
        }

        // Actualizar el modelo.
        inicial = nuevaInicial;
        transicion = nuevaTransicion;
        emision = nuevaEmision;

        iteraciones++;

        // Comprobar convergencia.
        const nuevaProbabilidad = calcularLogProbabilidad();

        if (Math.abs(nuevaProbabilidad - logProbabilidad) < tolerancia) {
            convergio = true;
            logProbabilidad = nuevaProbabilidad;
            break;
        }

        logProbabilidad = nuevaProbabilidad;
    }

    return {
        algoritmo: "Baum-Welch",
        estados,
        observaciones,
        inicial,
        transicion,
        emision,
        iteraciones,
        convergio,
        logProbabilidad
    };
}
