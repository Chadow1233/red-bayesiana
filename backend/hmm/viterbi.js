export function viterbi(modelo, secuencia) {

    const estados = modelo.estados;
    const inicial = modelo.inicial;
    const transicion = modelo.transicion;
    const emision = modelo.emision;

    const cantidadEstados = estados.length;

    // Validar la secuencia.
    if (!Array.isArray(secuencia) || secuencia.length === 0) {
        throw new Error("La secuencia debe contener observaciones.");
    }

    const cantidadObservaciones = secuencia.length;

    // Obtener los índices de las observaciones.
    const indices = secuencia.map(observacion => {
        const indice = modelo.observaciones.indexOf(observacion);

        if (indice === -1) {
            throw new Error("Observación desconocida: " + observacion);
        }

        return indice;
    });

    // Crear las tablas.
    const delta = Array.from(
        { length: cantidadObservaciones },
        () => Array(cantidadEstados).fill(0)
    );

    const psi = Array.from(
        { length: cantidadObservaciones },
        () => Array(cantidadEstados).fill(-1)
    );

    // INICIALIZACIÓN
    for (let i = 0; i < cantidadEstados; i++) {

        delta[0][i] = inicial[i] * emision[i][indices[0]];

    }

    // RECURSIVIDAD
    for (let t = 1; t < cantidadObservaciones; t++) {

        for (let j = 0; j < cantidadEstados; j++) {

            let maximo = -1;
            let mejorAnterior = 0;

            for (let i = 0; i < cantidadEstados; i++) {

                const probabilidad = delta[t - 1][i] * transicion[i][j];

                if (probabilidad > maximo) {

                    maximo = probabilidad;
                    mejorAnterior = i;

                }
            }

            delta[t][j] = maximo * emision[j][indices[t]];

            psi[t][j] = mejorAnterior;

        }
    }

    // TERMINACIÓN
    let mejorProbabilidad = -1;
    let ultimoEstado = 0;

    for (let i = 0; i < cantidadEstados; i++) {

        if (delta[cantidadObservaciones - 1][i] > mejorProbabilidad) {

            mejorProbabilidad = delta[cantidadObservaciones - 1][i];
            ultimoEstado = i;

        }
    }

    // RECONSTRUIR LA SECUENCIA
    const camino = Array(cantidadObservaciones).fill(0);

    camino[cantidadObservaciones - 1] = ultimoEstado;

    for (let t = cantidadObservaciones - 1; t > 0; t--) {

        camino[t - 1] = psi[t][camino[t]];

    }

    return {
        algoritmo: "Viterbi",
        secuencia: secuencia,
        estados: estados,
        tabla: delta,
        predecesores: psi.map(fila =>
            fila.map(indice => indice === -1 ? null : estados[indice])
        ),
        camino: camino.map(indice => estados[indice]),
        probabilidad: mejorProbabilidad
    };
}