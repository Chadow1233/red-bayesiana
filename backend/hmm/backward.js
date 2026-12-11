export function backward(modelo, secuencia) {

    const estados = modelo.estados;
    const inicial = modelo.inicial;
    const transicion = modelo.transicion;
    const emision = modelo.emision;

    // Validar la secuencia.
    if (!Array.isArray(secuencia) || secuencia.length === 0) {
        throw new Error("La secuencia debe contener observaciones.");
    }

    const cantidadEstados = estados.length;
    const cantidadObservaciones = secuencia.length;

    // Obtener los índices de las observaciones.
    const indices = secuencia.map(observacion => {
        const indice = modelo.observaciones.indexOf(observacion);

        if (indice === -1) {
            throw new Error("Observación desconocida: " + observacion);
        }

        return indice;
    });

    // Crear la tabla Backward.
    const beta = Array.from(
        { length: cantidadObservaciones },
        () => Array(cantidadEstados).fill(0)
    );

    // INICIALIZACIÓN
    for (let i = 0; i < cantidadEstados; i++) {

        beta[cantidadObservaciones - 1][i] = 1;

    }

    // RECURSIVIDAD HACIA ATRÁS
    for (let t = cantidadObservaciones - 2; t >= 0; t--) {

        for (let i = 0; i < cantidadEstados; i++) {

            let suma = 0;

            for (let j = 0; j < cantidadEstados; j++) {

                suma += transicion[i][j] *
                        emision[j][indices[t + 1]] *
                        beta[t + 1][j];

            }

            beta[t][i] = suma;

        }
    }

    // CALCULAR PROBABILIDAD FINAL
    let probabilidad = 0;

    for (let i = 0; i < cantidadEstados; i++) {

        probabilidad += inicial[i] *
                        emision[i][indices[0]] *
                        beta[0][i];

    }

    return {
        algoritmo: "Backward",
        secuencia: secuencia,
        estados: estados,
        tabla: beta,
        probabilidad: probabilidad
    };
}
