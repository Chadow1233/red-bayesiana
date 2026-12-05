export class ModeloHMM {
    constructor(estados, observaciones, inicial, transicion, emision) {
        this.estados = estados;
        this.observaciones = observaciones;
        this.inicial = inicial;
        this.transicion = transicion;
        this.emision = emision;

        this.validar();
    }

    validar() {
        // Validar estados y observaciones.
        if (!Array.isArray(this.estados) || this.estados.length === 0) {
            throw new Error("Debe existir al menos un estado oculto.");
        }

        if (!Array.isArray(this.observaciones) || this.observaciones.length === 0) {
            throw new Error("Debe existir al menos una observación.");
        }

        if (this.estados.some(e => typeof e !== "string" || e.trim() === "")) {
            throw new Error("Los estados deben tener nombres válidos.");
        }

        if (this.observaciones.some(o => typeof o !== "string" || o.trim() === "")) {
            throw new Error("Las observaciones deben tener nombres válidos.");
        }

        if (new Set(this.estados).size !== this.estados.length) {
            throw new Error("No puede haber estados repetidos.");
        }

        if (new Set(this.observaciones).size !== this.observaciones.length) {
            throw new Error("No puede haber observaciones repetidas.");
        }

        const cantidadEstados = this.estados.length;
        const cantidadObservaciones = this.observaciones.length;

        // Validar probabilidades iniciales.
        this.validarDistribucion(
            this.inicial,
            cantidadEstados,
            "Probabilidades iniciales"
        );

        // Validar matriz de transición.
        this.validarMatriz(
            this.transicion,
            cantidadEstados,
            cantidadEstados,
            "Matriz de transición"
        );

        // Validar matriz de emisión.
        this.validarMatriz(
            this.emision,
            cantidadEstados,
            cantidadObservaciones,
            "Matriz de emisión"
        );
    }

    validarDistribucion(valores, cantidad, nombre) {
        if (!Array.isArray(valores) || valores.length !== cantidad) {
            throw new Error(nombre + ": dimensiones incorrectas.");
        }

        for (const valor of valores) {
            if (
                typeof valor !== "number" ||
                !Number.isFinite(valor) ||
                valor < 0 ||
                valor > 1
            ) {
                throw new Error(nombre + ": contiene probabilidades inválidas.");
            }
        }

        const suma = valores.reduce((total, valor) => total + valor, 0);

        if (Math.abs(suma - 1) > 0.000001) {
            throw new Error(nombre + ": las probabilidades deben sumar 1.");
        }
    }

    validarMatriz(matriz, filas, columnas, nombre) {
        if (!Array.isArray(matriz) || matriz.length !== filas) {
            throw new Error(nombre + ": cantidad de filas incorrecta.");
        }

        for (const fila of matriz) {
            if (!Array.isArray(fila) || fila.length !== columnas) {
                throw new Error(nombre + ": cantidad de columnas incorrecta.");
            }

            this.validarDistribucion(fila, columnas, nombre);
        }
    }
}