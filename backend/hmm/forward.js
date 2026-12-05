export function forward(modelo, secuencia) {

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

    // Crear la tabla Forward.
    const alpha = Array.from(
        { length: cantidadObservaciones },
        () => Array(cantidadEstados).fill(0)
    );

    // INICIALIZACIÓN
    for (let i = 0; i < cantidadEstados; i++) {

        alpha[0][i] = inicial[i] * emision[i][indices[0]];

    }

    // RECURSIVIDAD
    for (let t = 1; t < cantidadObservaciones; t++) {

        for (let j = 0; j < cantidadEstados; j++) {

            let suma = 0;

            for (let i = 0; i < cantidadEstados; i++) {

                suma += alpha[t - 1][i] * transicion[i][j];

            }

            alpha[t][j] = suma * emision[j][indices[t]];

        }
    }

    // CALCULAR PROBABILIDAD FINAL
    const probabilidad = alpha[cantidadObservaciones - 1]
        .reduce((total, valor) => total + valor, 0);

    return {
        algoritmo: "Forward",
        secuencia: secuencia,
        estados: estados,
        tabla: alpha,
        probabilidad: probabilidad
    };
}