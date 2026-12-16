import { useState, useEffect } from 'react';
import {
  obtenerHMMLocal,
  guardarHMMLocal,
  limpiarHMMLocal
} from './AlmacenamientoLocal';

const MODELO_POR_DEFECTO = {
  estados: ['Soleado', 'Lluvioso'],
  observaciones: ['Caminar', 'Comprar', 'Limpiar'],
  inicial: [0.6, 0.4],
  transicion: [
    [0.7, 0.3],
    [0.4, 0.6]
  ],
  emision: [
    [0.1, 0.4, 0.5],
    [0.6, 0.3, 0.1]
  ]
};

const INFO_PROBLEMAS = {
  evaluacion: {
    titulo: 'Evaluación de Secuencia',
    pregunta: 'Calcula la probabilidad P(O | λ) de observar una secuencia dada el modelo.',
    algoritmo: 'Algoritmo Forward / Backward'
  },
  codificacion: {
    titulo: 'Codificación / Decodificación',
    pregunta: 'Encuentra la secuencia de estados ocultos más probable que generó las observaciones.',
    algoritmo: 'Algoritmo de Viterbi'
  },
  aprendizaje: {
    titulo: 'Aprendizaje (Entrenamiento)',
    pregunta: 'Ajusta los parámetros λ = (π, A, B) para maximizar la probabilidad de las secuencias.',
    algoritmo: 'Algoritmo de Baum-Welch'
  }
};

const distribuirUniforme = (n) => {
  const base = Number((1 / n).toFixed(4));
  const arr = Array(n).fill(base);
  const sumaParcial = base * (n - 1);
  arr[n - 1] = Number((1 - sumaParcial).toFixed(4));
  return arr;
};

export default function PanelHMM({ tipoProblema }) {
  const [modelo, setModelo] = useState(MODELO_POR_DEFECTO);
  const [estadosTexto, setEstadosTexto] = useState(MODELO_POR_DEFECTO.estados.join(', '));
  const [observacionesTexto, setObservacionesTexto] = useState(MODELO_POR_DEFECTO.observaciones.join(', '));

  // Parámetros específicos según el problema
  const [secuencia, setSecuencia] = useState(['Caminar', 'Comprar', 'Limpiar']);
  const [secuenciasTexto, setSecuenciasTexto] = useState(
    'Caminar, Comprar, Limpiar\nLimpiar, Limpiar, Caminar'
  );
  const [metodoEvaluacion, setMetodoEvaluacion] = useState('forward');
  const [maxIteraciones, setMaxIteraciones] = useState(100);
  const [tolerancia, setTolerancia] = useState(0.000001);

  const [resultado, setResultado] = useState(null);
  const [cargando, setCargando] = useState(false);

  // Cargar desde localStorage o desde el servidor base
  const cargarModelo = async () => {
    const local = obtenerHMMLocal();
    if (local && local.estados && local.observaciones) {
      aplicarModeloEnEstado(local);
      return;
    }

    try {
      const res = await fetch('/api/hmm/modelo');
      if (res.ok) {
        const base = await res.json();
        guardarHMMLocal(base);
        aplicarModeloEnEstado(base);
        return;
      }
    } catch {
      // Si el servidor no responde, usar el modelo local por defecto
    }

    guardarHMMLocal(MODELO_POR_DEFECTO);
    aplicarModeloEnEstado(MODELO_POR_DEFECTO);
  };

  const aplicarModeloEnEstado = (nuevoModelo) => {
    setModelo(nuevoModelo);
    setEstadosTexto(nuevoModelo.estados.join(', '));
    setObservacionesTexto(nuevoModelo.observaciones.join(', '));
    if (nuevoModelo.observaciones.length > 0) {
      setSecuencia(nuevoModelo.secuencia || nuevoModelo.observaciones.slice(0, 3));
    }
  };

  useEffect(() => {
    cargarModelo();
  }, []);

  // Limpiar resultado si cambia el tipo de problema
  useEffect(() => {
    setResultado(null);
  }, [tipoProblema]);

  const actualizarYGuardar = (nuevoModelo) => {
    setModelo(nuevoModelo);
    guardarHMMLocal(nuevoModelo);
  };

  const parsearProbabilidad = (valor) => {
    let num = parseFloat(valor);
    if (Number.isNaN(num)) return 0;
    if (num > 1 && num <= 100) num = num / 100;
    return num;
  };

  // Actualizar estructura de estados y observaciones
  const aplicarEstructura = () => {
    const nuevosEstados = estadosTexto.split(',').map(s => s.trim()).filter(Boolean);
    const nuevasObs = observacionesTexto.split(',').map(s => s.trim()).filter(Boolean);

    if (nuevosEstados.length < 1 || nuevasObs.length < 1) {
      alert('Debes definir al menos un estado y una observación.');
      return;
    }

    const n = nuevosEstados.length;
    const m = nuevasObs.length;

    const nuevoModelo = {
      estados: nuevosEstados,
      observaciones: nuevasObs,
      inicial: distribuirUniforme(n),
      transicion: Array.from({ length: n }, () => distribuirUniforme(n)),
      emision: Array.from({ length: n }, () => distribuirUniforme(m))
    };

    actualizarYGuardar(nuevoModelo);
    setSecuencia([nuevasObs[0]]);
    setSecuenciasTexto(nuevasObs.slice(0, Math.min(3, m)).join(', '));
    setResultado(null);
  };

  const handleInicialChange = (i, valor) => {
    const copia = [...modelo.inicial];
    copia[i] = parsearProbabilidad(valor);
    actualizarYGuardar({ ...modelo, inicial: copia });
  };

  const handleTransicionChange = (i, j, valor) => {
    const copia = modelo.transicion.map(fila => [...fila]);
    copia[i][j] = parsearProbabilidad(valor);
    actualizarYGuardar({ ...modelo, transicion: copia });
  };

  const handleEmisionChange = (i, j, valor) => {
    const copia = modelo.emision.map(fila => [...fila]);
    copia[i][j] = parsearProbabilidad(valor);
    actualizarYGuardar({ ...modelo, emision: copia });
  };

  // Gestión de archivos JSON (Local-First)
  const exportarJSON = () => {
    const payload = { ...modelo, secuencia };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'modelo_hmm.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  const importarJSON = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target.result);
        if (
          !json ||
          Array.isArray(json) ||
          !Array.isArray(json.estados) ||
          !Array.isArray(json.observaciones) ||
          !Array.isArray(json.inicial) ||
          !Array.isArray(json.transicion) ||
          !Array.isArray(json.emision)
        ) {
          throw new Error('El archivo no tiene un formato HMM válido.');
        }
        guardarHMMLocal(json);
        aplicarModeloEnEstado(json);
        setResultado(null);
        alert('Modelo HMM importado localmente con éxito.');
      } catch (err) {
        alert(`Error al importar: ${err.message}`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleRestablecer = () => {
    if (confirm('¿Restablecer el modelo HMM a su versión inicial?')) {
      limpiarHMMLocal();
      setResultado(null);
      cargarModelo();
    }
  };

  // Ejecutar inferencia/aprendizaje en el backend
  const ejecutarProblema = async () => {
    try {
      setCargando(true);
      setResultado(null);

      let payload = {
        tipoProblema,
        estados: modelo.estados,
        observaciones: modelo.observaciones,
        inicial: modelo.inicial,
        transicion: modelo.transicion,
        emision: modelo.emision
      };

      if (tipoProblema === 'evaluacion') {
        payload.secuencia = secuencia;
        payload.metodoEvaluacion = metodoEvaluacion;
      } else if (tipoProblema === 'codificacion') {
        payload.secuencia = secuencia;
      } else if (tipoProblema === 'aprendizaje') {
        const secuencias = secuenciasTexto
          .split('\n')
          .map(linea => linea.split(',').map(s => s.trim()).filter(Boolean))
          .filter(arr => arr.length > 0);

        payload.secuencias = secuencias;
        payload.maxIteraciones = parseInt(maxIteraciones, 10) || 100;
        payload.tolerancia = parseFloat(tolerancia) || 0.000001;
      }

      const res = await fetch('/api/hmm/resolver', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al resolver HMM.');
      setResultado(data);
    } catch (err) {
      alert(`Error: ${err.message}`);
    } finally {
      setCargando(false);
    }
  };

  const aplicarParametrosAprendidos = () => {
    if (!resultado || resultado.algoritmo !== 'Baum-Welch') return;
    const redondear = (n) => Number(n.toFixed(6));
    const entrenado = {
      estados: resultado.estados,
      observaciones: resultado.observaciones,
      inicial: resultado.inicial.map(redondear),
      transicion: resultado.transicion.map(fila => fila.map(redondear)),
      emision: resultado.emision.map(fila => fila.map(redondear))
    };
    actualizarYGuardar(entrenado);
    alert('Parámetros aprendidos aplicados al modelo actual.');
  };

  const info = INFO_PROBLEMAS[tipoProblema];
  const sumaFila = (arr) => arr.reduce((a, b) => a + b, 0);

  const estiloCeldaInput = {
    width: '68px',
    padding: '0.25rem',
    borderRadius: '4px',
    border: '1px solid #666',
    background: '#222',
    color: '#fff'
  };

  return (
    <div>
      {/* Banner del problema y algoritmo asignado automáticamente */}
      <div style={{
        padding: '1rem',
        background: '#1e293b',
        color: '#fff',
        borderRadius: '8px',
        marginBottom: '1rem',
        borderLeft: '5px solid #38bdf8'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.2rem' }}>{info.titulo}</h2>
            <p style={{ margin: '0.3rem 0 0 0', fontSize: '0.9rem', color: '#cbd5e1' }}>
              {info.pregunta}
            </p>
          </div>
          <div style={{
            background: '#0f172a',
            padding: '0.5rem 0.9rem',
            borderRadius: '6px',
            alignSelf: 'center',
            fontSize: '0.85rem'
          }}>
            Algoritmo decidido: <strong style={{ color: '#38bdf8' }}>{info.algoritmo}</strong>
          </div>
        </div>
      </div>

      {/* Gestión de Archivos JSON */}
      <div style={{
        padding: '0.6rem 1rem',
        border: '1px solid #ccc',
        borderRadius: '8px',
        marginBottom: '1rem',
        display: 'flex',
        flexWrap: 'wrap',
        gap: '0.6rem',
        alignItems: 'center'
      }}>
        <strong style={{ marginRight: '0.5rem' }}>Archivo HMM:</strong>
        <button onClick={exportarJSON} style={{ cursor: 'pointer', padding: '0.35rem 0.7rem', background: '#444', color: '#fff', border: 'none', borderRadius: '4px', fontSize: '1rem' }}>
          Exportar HMM (JSON)
        </button>
        <label style={{ cursor: 'pointer', padding: '0.18rem 0.7rem', background: '#444', color: '#fff', borderRadius: '4px', fontSize: '1rem' }}>
          Importar HMM (JSON)
          <input type="file" accept=".json" onChange={importarJSON} style={{ display: 'none' }} />
        </label>
        <button onClick={handleRestablecer} style={{ cursor: 'pointer', padding: '0.35rem 0.7rem', background: '#444', color: '#fff', border: 'none', borderRadius: '4px', fontSize: '1rem' }}>
          Restablecer HMM Base
        </button>
      </div>

      {/* Configuración de Estados y Observaciones */}
      <div style={{ padding: '1rem', border: '1px solid #ccc', borderRadius: '8px', marginBottom: '1rem' }}>
        <h3 style={{ marginTop: 0 }}>1. Estructura del Modelo HMM</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
          <div>
            <label><strong>Estados ocultos</strong> (separados por coma):</label>
            <input
              value={estadosTexto}
              onChange={e => setEstadosTexto(e.target.value)}
              style={{ width: '100%', padding: '0.4rem', marginTop: '0.3rem', boxSizing: 'border-box' }}
            />
          </div>
          <div>
            <label><strong>Observaciones</strong> (separadas por coma):</label>
            <input
              value={observacionesTexto}
              onChange={e => setObservacionesTexto(e.target.value)}
              style={{ width: '100%', padding: '0.4rem', marginTop: '0.3rem', boxSizing: 'border-box' }}
            />
          </div>
        </div>
        <button
          onClick={aplicarEstructura}
          style={{ marginTop: '0.8rem', padding: '0.4rem 0.9rem', cursor: 'pointer' }}
        >
          Aplicar Estructura (reinicia matrices)
        </button>
      </div>

      {/* Matrices de Probabilidad */}
      <div style={{ padding: '1rem', border: '1px solid #ccc', borderRadius: '8px', marginBottom: '1rem' }}>
        <h3 style={{ marginTop: 0 }}>2. Parámetros del Modelo λ = (π, A, B)</h3>

        {/* Vector Inicial π */}
        <h4>Probabilidades Iniciales (π)</h4>
        <div style={{ overflowX: 'auto', marginBottom: '1rem' }}>
          <table style={{ borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                {modelo.estados.map(est => (
                  <th key={est} style={{ padding: '0.4rem', borderBottom: '1px solid #555' }}>{est}</th>
                ))}
                <th style={{ padding: '0.4rem', borderBottom: '1px solid #555' }}>Suma</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                {modelo.inicial.map((val, i) => (
                  <td key={i} style={{ padding: '0.4rem' }}>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="1"
                      value={val}
                      onChange={e => handleInicialChange(i, e.target.value)}
                      style={estiloCeldaInput}
                    />
                  </td>
                ))}
                <td style={{ padding: '0.4rem', fontWeight: 'bold', color: Math.abs(sumaFila(modelo.inicial) - 1) > 0.0001 ? '#f87171' : '#4ade80' }}>
                  {sumaFila(modelo.inicial).toFixed(2)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Matriz de Transición A */}
        <h4>Matriz de Transición (A) — P(Estado siguiente | Estado actual)</h4>
        <div style={{ overflowX: 'auto', marginBottom: '1rem' }}>
          <table style={{ borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={{ padding: '0.4rem', borderBottom: '1px solid #555' }}>Desde \ Hacia</th>
                {modelo.estados.map(est => (
                  <th key={est} style={{ padding: '0.4rem', borderBottom: '1px solid #555' }}>{est}</th>
                ))}
                <th style={{ padding: '0.4rem', borderBottom: '1px solid #555' }}>Suma</th>
              </tr>
            </thead>
            <tbody>
              {modelo.estados.map((estFila, i) => {
                const suma = sumaFila(modelo.transicion[i] || []);
                return (
                  <tr key={estFila}>
                    <td style={{ padding: '0.4rem', fontWeight: 'bold' }}>{estFila}</td>
                    {modelo.estados.map((_, j) => (
                      <td key={j} style={{ padding: '0.4rem' }}>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          max="1"
                          value={modelo.transicion[i]?.[j] ?? 0}
                          onChange={e => handleTransicionChange(i, j, e.target.value)}
                          style={estiloCeldaInput}
                        />
                      </td>
                    ))}
                    <td style={{ padding: '0.4rem', fontWeight: 'bold', color: Math.abs(suma - 1) > 0.0001 ? '#f87171' : '#4ade80' }}>
                      {suma.toFixed(2)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Matriz de Emisión B */}
        <h4>Matriz de Emisión (B) — P(Observación | Estado)</h4>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={{ padding: '0.4rem', borderBottom: '1px solid #555' }}>Estado \ Obs.</th>
                {modelo.observaciones.map(obs => (
                  <th key={obs} style={{ padding: '0.4rem', borderBottom: '1px solid #555' }}>{obs}</th>
                ))}
                <th style={{ padding: '0.4rem', borderBottom: '1px solid #555' }}>Suma</th>
              </tr>
            </thead>
            <tbody>
              {modelo.estados.map((estFila, i) => {
                const suma = sumaFila(modelo.emision[i] || []);
                return (
                  <tr key={estFila}>
                    <td style={{ padding: '0.4rem', fontWeight: 'bold' }}>{estFila}</td>
                    {modelo.observaciones.map((_, j) => (
                      <td key={j} style={{ padding: '0.4rem' }}>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          max="1"
                          value={modelo.emision[i]?.[j] ?? 0}
                          onChange={e => handleEmisionChange(i, j, e.target.value)}
                          style={estiloCeldaInput}
                        />
                      </td>
                    ))}
                    <td style={{ padding: '0.4rem', fontWeight: 'bold', color: Math.abs(suma - 1) > 0.0001 ? '#f87171' : '#4ade80' }}>
                      {suma.toFixed(2)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Entrada de Secuencias y Ejecución */}
      <div style={{ padding: '1rem', border: '1px solid #ccc', borderRadius: '8px', marginBottom: '1rem' }}>
        <h3 style={{ marginTop: 0 }}>3. Datos de Entrada y Ejecución</h3>

        {tipoProblema !== 'aprendizaje' ? (
          <div>
            <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem' }}>
              Haz clic en las observaciones para armar la secuencia:
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.8rem' }}>
              {modelo.observaciones.map(obs => (
                <button
                  key={obs}
                  type="button"
                  onClick={() => setSecuencia(prev => [...prev, obs])}
                  style={{ padding: '0.3rem 0.7rem', cursor: 'pointer' }}
                >
                  + {obs}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setSecuencia(prev => prev.slice(0, -1))}
                style={{ padding: '0.3rem 0.7rem', cursor: 'pointer', background: '#666', color: '#fff', border: 'none', borderRadius: '4px' }}
              >
                Borrar última
              </button>
              <button
                type="button"
                onClick={() => setSecuencia([])}
                style={{ padding: '0.3rem 0.7rem', cursor: 'pointer', background: '#d9534f', color: '#fff', border: 'none', borderRadius: '4px' }}
              >
                Limpiar
              </button>
            </div>

            <div style={{ padding: '0.6rem', background: '#222', color: '#fff', borderRadius: '6px', marginBottom: '0.8rem' }}>
              <strong>Secuencia actual ({secuencia.length}): </strong>
              {secuencia.length > 0 ? secuencia.join(' → ') : '(vacía)'}
            </div>

            {tipoProblema === 'evaluacion' && (
              <div style={{ marginBottom: '0.8rem' }}>
                <label><strong>Método de evaluación: </strong></label>
                <select
                  value={metodoEvaluacion}
                  onChange={e => setMetodoEvaluacion(e.target.value)}
                  style={{ padding: '0.3rem' }}
                >
                  <option value="forward">Forward (Hacia adelante)</option>
                  <option value="backward">Backward (Hacia atrás)</option>
                </select>
              </div>
            )}
          </div>
        ) : (
          <div>
            <label><strong>Secuencias de entrenamiento</strong> (una secuencia por línea, observaciones separadas por coma):</label>
            <textarea
              rows={4}
              value={secuenciasTexto}
              onChange={e => setSecuenciasTexto(e.target.value)}
              style={{ width: '100%', padding: '0.5rem', marginTop: '0.4rem', boxSizing: 'border-box', fontFamily: 'monospace' }}
            />
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginTop: '0.8rem', marginBottom: '0.8rem' }}>
              <div>
                <label>Máx. iteraciones: </label>
                <input
                  type="number"
                  min="1"
                  value={maxIteraciones}
                  onChange={e => setMaxIteraciones(e.target.value)}
                  style={{ width: '80px', padding: '0.3rem' }}
                />
              </div>
              <div>
                <label>Tolerancia: </label>
                <input
                  type="number"
                  step="0.000001"
                  value={tolerancia}
                  onChange={e => setTolerancia(e.target.value)}
                  style={{ width: '110px', padding: '0.3rem' }}
                />
              </div>
            </div>
          </div>
        )}

        <button
          onClick={ejecutarProblema}
          disabled={cargando}
          style={{
            padding: '0.6rem 1.2rem',
            background: '#2563eb',
            color: '#fff',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontWeight: 'bold'
          }}
        >
          {cargando ? 'Calculando...' : `Ejecutar ${info.algoritmo}`}
        </button>
      </div>

      {/* Panel de Resultados */}
      {resultado && (
        <div style={{ padding: '1rem', background: '#f4f4f4', color: '#222', borderRadius: '8px', border: '1px solid #ccc' }}>
          <h3 style={{ marginTop: 0 }}>Resultado — {resultado.algoritmo}</h3>

          {/* Resultado Evaluación (Forward / Backward) */}
          {(resultado.algoritmo === 'Forward' || resultado.algoritmo === 'Backward') && (
            <div>
              <p style={{ fontSize: '1.1rem' }}>
                <strong>Probabilidad P(O | λ): </strong>
                {resultado.probabilidad.toExponential(6)} ({(resultado.probabilidad * 100).toFixed(4)}%)
              </p>
              <h4>Tabla {resultado.algoritmo === 'Forward' ? 'α (Forward)' : 'β (Backward)'}:</h4>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ borderCollapse: 'collapse', width: '100%', background: '#fff' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #ccc' }}>
                      <th style={{ padding: '0.4rem', textAlign: 'left' }}>Paso t (Obs.)</th>
                      {resultado.estados.map(est => (
                        <th key={est} style={{ padding: '0.4rem', textAlign: 'left' }}>{est}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {resultado.tabla.map((fila, t) => (
                      <tr key={t} style={{ borderBottom: '1px solid #eee' }}>
                        <td style={{ padding: '0.4rem', fontWeight: 'bold' }}>t={t} ({resultado.secuencia[t]})</td>
                        {fila.map((val, i) => (
                          <td key={i} style={{ padding: '0.4rem' }}>{val.toFixed(6)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Resultado Codificación (Viterbi) */}
          {resultado.algoritmo === 'Viterbi' && (
            <div>
              <p style={{ fontSize: '1.1rem' }}>
                <strong>Secuencia de estados más probable: </strong>
                <span style={{ background: '#dbeafe', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>
                  {resultado.camino.join(' → ')}
                </span>
              </p>
              <p>
                <strong>Probabilidad del camino óptimo: </strong>
                {resultado.probabilidad.toExponential(6)} ({(resultado.probabilidad * 100).toFixed(4)}%)
              </p>
              <h4>Tabla δ (Viterbi):</h4>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ borderCollapse: 'collapse', width: '100%', background: '#fff' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #ccc' }}>
                      <th style={{ padding: '0.4rem', textAlign: 'left' }}>Paso t (Obs.)</th>
                      {resultado.estados.map(est => (
                        <th key={est} style={{ padding: '0.4rem', textAlign: 'left' }}>{est}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {resultado.tabla.map((fila, t) => (
                      <tr key={t} style={{ borderBottom: '1px solid #eee' }}>
                        <td style={{ padding: '0.4rem', fontWeight: 'bold' }}>t={t} ({resultado.secuencia[t]})</td>
                        {fila.map((val, i) => (
                          <td key={i} style={{ padding: '0.4rem' }}>
                            {val.toFixed(6)}
                            {resultado.predecesores[t][i] ? ` ← ${resultado.predecesores[t][i]}` : ''}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Resultado Aprendizaje (Baum-Welch) */}
          {resultado.algoritmo === 'Baum-Welch' && (
            <div>
              <p>
                <strong>Iteraciones:</strong> {resultado.iteraciones} |{' '}
                <strong>¿Convergió?:</strong> {resultado.convergio ? 'Sí' : 'No (límite alcanzado)'} |{' '}
                <strong>Log-Probabilidad:</strong> {resultado.logProbabilidad.toFixed(6)}
              </p>

              <h4>Nuevas Probabilidades Iniciales (π'):</h4>
              <p>{resultado.estados.map((e, i) => `${e}: ${resultado.inicial[i].toFixed(4)}`).join(' | ')}</p>

              <h4>Nueva Matriz de Transición (A'):</h4>
              <div style={{ overflowX: 'auto', marginBottom: '0.8rem' }}>
                <table style={{ borderCollapse: 'collapse', background: '#fff' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #ccc' }}>
                      <th style={{ padding: '0.4rem' }}>Desde \ Hacia</th>
                      {resultado.estados.map(e => <th key={e} style={{ padding: '0.4rem' }}>{e}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {resultado.transicion.map((fila, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid #eee' }}>
                        <td style={{ padding: '0.4rem', fontWeight: 'bold' }}>{resultado.estados[i]}</td>
                        {fila.map((v, j) => <td key={j} style={{ padding: '0.4rem' }}>{v.toFixed(4)}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <h4>Nueva Matriz de Emisión (B'):</h4>
              <div style={{ overflowX: 'auto', marginBottom: '1rem' }}>
                <table style={{ borderCollapse: 'collapse', background: '#fff' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #ccc' }}>
                      <th style={{ padding: '0.4rem' }}>Estado \ Obs.</th>
                      {resultado.observaciones.map(o => <th key={o} style={{ padding: '0.4rem' }}>{o}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {resultado.emision.map((fila, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid #eee' }}>
                        <td style={{ padding: '0.4rem', fontWeight: 'bold' }}>{resultado.estados[i]}</td>
                        {fila.map((v, j) => <td key={j} style={{ padding: '0.4rem' }}>{v.toFixed(4)}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <button
                onClick={aplicarParametrosAprendidos}
                style={{ background: '#16a34a', color: '#fff', border: 'none', padding: '0.5rem 1rem', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}
              >
                Aplicar parámetros aprendidos al modelo actual
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}