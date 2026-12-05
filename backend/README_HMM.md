# Módulo de Modelos Ocultos de Markov (HMM)

## 1. Descripción

Este módulo implementa tres algoritmos de Modelos Ocultos de Markov (HMM):

- **Forward:** calcula la probabilidad de una secuencia de observaciones.
- **Backward:** calcula las probabilidades de las observaciones futuras desde cada estado oculto.
- **Viterbi:** encuentra la secuencia de estados ocultos más probable.

El módulo está desarrollado en JavaScript utilizando Node.js y Express.

El usuario selecciona manualmente el algoritmo que desea ejecutar mediante la interfaz gráfica. El backend recibe la selección y ejecuta el algoritmo correspondiente.

## 2. Estructura de archivos

```text
backend/
│
├── hmm/
│   ├── modeloHMM.js
│   ├── forward.js
│   ├── backward.js
│   ├── viterbi.js
│   └── selectorHMM.js
│
├── servidor.js
└── README_HMM.md
```

### Descripción de los archivos

| Archivo | Función |
|---|---|
| modeloHMM.js | Define y valida los datos del modelo HMM. |
| forward.js | Implementa el algoritmo Forward. |
| backward.js | Implementa el algoritmo Backward. |
| viterbi.js | Implementa el algoritmo Viterbi. |
| selectorHMM.js | Ejecuta el algoritmo seleccionado por el usuario. |
| servidor.js | Expone el servicio mediante una API REST. |

## 3. Modelo HMM

El modelo utiliza cinco elementos:

- Estados ocultos.
- Observaciones posibles.
- Probabilidades iniciales.
- Matriz de transición.
- Matriz de emisión.

La matriz de transición indica la probabilidad de pasar de un estado a otro.

La matriz de emisión indica la probabilidad de observar determinado elemento estando en un estado oculto.

Las probabilidades iniciales y cada fila de las matrices deben sumar 1.

## 4. Instalación y ejecución

Desde la carpeta principal del proyecto:

Instalar las dependencias:

```bash
npm install
```

Instalar CORS si todavía no está instalado:

```bash
npm install cors
```

Iniciar el servidor:

```bash
node backend/servidor.js
```

El servidor estará disponible en:

```text
http://localhost:3000
```

## 5. API de HMM

### Endpoint

```http
POST /api/hmm/resolver
```

Dirección completa:

```text
http://localhost:3000/api/hmm/resolver
```

El endpoint recibe el algoritmo seleccionado, los datos del modelo HMM y la secuencia de observaciones.

### 5.1 Formato de entrada

Ejemplo de solicitud JSON:

```json
{
    "algoritmo": "forward",
    "modelo": {
        "estados": ["Soleado", "Lluvioso"],
        "observaciones": ["Paraguas", "Sin paraguas"],
        "inicial": [0.6, 0.4],
        "transicion": [
            [0.8, 0.2],
            [0.3, 0.7]
        ],
        "emision": [
            [0.1, 0.9],
            [0.8, 0.2]
        ]
    },
    "secuencia": ["Paraguas", "Sin paraguas"]
}
```

### 5.2 Selección del algoritmo

El campo `algoritmo` permite seleccionar manualmente una de las siguientes opciones:

| Valor | Algoritmo |
|---|---|
| `"forward"` | Forward |
| `"backward"` | Backward |
| `"viterbi"` | Viterbi |

### 5.3 Descripción de los datos

| Campo | Descripción |
|---|---|
| estados | Lista de estados ocultos. |
| observaciones | Lista de observaciones posibles. |
| inicial | Distribución de probabilidades iniciales. |
| transicion | Matriz de probabilidades de transición entre estados. |
| emision | Matriz de probabilidades de emisión. |
| secuencia | Observaciones que se desean analizar. |

El orden de las probabilidades iniciales corresponde al orden de los estados.

En la matriz de transición, cada fila representa el estado de origen y cada columna el estado de destino.

En la matriz de emisión, cada fila representa un estado y cada columna una observación.

## 6. Resultados de los algoritmos

### Forward

Devuelve:

- Algoritmo ejecutado.
- Secuencia de observaciones.
- Estados.
- Tabla de probabilidades Forward.
- Probabilidad total de la secuencia.

### Backward

Devuelve:

- Algoritmo ejecutado.
- Secuencia de observaciones.
- Estados.
- Tabla de probabilidades Backward.
- Probabilidad total de la secuencia.

### Viterbi

Devuelve:

- Algoritmo ejecutado.
- Secuencia de observaciones.
- Estados.
- Tabla de probabilidades máximas.
- Estados predecesores.
- Camino más probable.
- Probabilidad conjunta del camino más probable y las observaciones.

## 7. Respuesta del servidor

Cuando la solicitud se ejecuta correctamente, el servidor responde con una estructura similar a:

```json
{
    "mensaje": "Algoritmo ejecutado correctamente.",
    "resultado": {
        "algoritmo": "Forward",
        "secuencia": ["Paraguas", "Sin paraguas"],
        "estados": ["Soleado", "Lluvioso"],
        "tabla": [
            [0.06, 0.32],
            [0.1296, 0.0472]
        ],
        "probabilidad": 0.1768
    }
}
```

Los campos específicos dentro de `resultado` dependen del algoritmo seleccionado.

## 8. Errores y validaciones

El módulo comprueba:

- Que existan estados y observaciones.
- Que los nombres no estén repetidos.
- Que las probabilidades estén entre 0 y 1.
- Que las distribuciones sumen 1.
- Que las matrices tengan dimensiones correctas.
- Que la secuencia contenga observaciones.
- Que las observaciones pertenezcan al modelo.
- Que se seleccione un algoritmo válido.

Cuando se recibe información incorrecta, el servidor responde con el código HTTP 400 y un mensaje de error en formato JSON.

Ejemplo:

```json
{
    "error": "Observación desconocida: Nieve"
}
```

## 9. Integración con React

El frontend puede comunicarse con el backend mediante `fetch`.

Ejemplo:

```javascript
const respuesta = await fetch(
    "http://localhost:3000/api/hmm/resolver",
    {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            algoritmo: "viterbi",
            modelo: modelo,
            secuencia: secuencia
        })
    }
);

const datos = await respuesta.json();

if (!respuesta.ok) {
    throw new Error(datos.error);
}

console.log(datos.resultado);
```

El frontend debe proporcionar el modelo HMM completo y la secuencia de observaciones.

### Configuración CORS

El backend permite solicitudes desde:

```text
http://localhost:5173
```

Si el frontend utiliza otra dirección o puerto, deberá ajustarse la configuración CORS de `backend/servidor.js`.

## 10. Ejemplo de verificación

Se utiliza el siguiente modelo:

Estados:

- Soleado.
- Lluvioso.

Observaciones:

- Paraguas.
- Sin paraguas.

Probabilidades iniciales:

```text
[0.6, 0.4]
```

Matriz de transición:

```text
[
    [0.8, 0.2],
    [0.3, 0.7]
]
```

Matriz de emisión:

```text
[
    [0.1, 0.9],
    [0.8, 0.2]
]
```

Secuencia:

```text
Paraguas → Sin paraguas
```

Resultados esperados:

| Algoritmo | Probabilidad |
|---|---:|
| Forward | 0.1768 |
| Backward | 0.1768 |
| Viterbi | 0.0864 |

La secuencia de estados más probable obtenida mediante Viterbi es:

```text
Lluvioso → Soleado
```

Estos resultados fueron comprobados mediante cálculos manuales y pruebas de ejecución.

## 11. Consideraciones

Los algoritmos utilizan operaciones directas con probabilidades. Para secuencias muy largas puede presentarse subdesbordamiento numérico debido a la multiplicación de valores pequeños.

