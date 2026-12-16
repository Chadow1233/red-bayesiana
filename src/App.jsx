import { useState, useEffect } from 'react';
import FormularioVariable from './componentes/FormularioVariable';
import LienzoGrafico from './componentes/LienzoGrafico';
import PanelInferencia from './componentes/PanelInferencia';
import GestionArchivo from './componentes/GestionArchivo';
import EditorProbabilidades from './componentes/EditorProbabilidades';
import PanelHMM from './componentes/PanelHMM';
import { obtenerRedLocal, guardarRedLocal } from './componentes/AlmacenamientoLocal';

const OPCIONES_PROBLEMA = [
  {
    id: 'red_bayesiana',
    titulo: 'Inferencia en Red Bayesiana',
    descripcion: 'Construye nodos, relaciones causales y calcula probabilidades condicionales con evidencia.',
    algoritmo: 'Eliminación de Variables'
  },
  {
    id: 'evaluacion',
    titulo: 'HMM — Problema de Evaluación',
    descripcion: 'Determina qué tan probable es observar una secuencia específica dado un modelo HMM.',
    algoritmo: 'Forward / Backward'
  },
  {
    id: 'codificacion',
    titulo: 'HMM — Problema de Codificación',
    descripcion: 'Descubre la secuencia de estados ocultos más probable que explica las observaciones.',
    algoritmo: 'Viterbi'
  },
  {
    id: 'aprendizaje',
    titulo: 'HMM — Problema de Aprendizaje',
    descripcion: 'Entrena y ajusta los parámetros (π, A, B) del modelo a partir de secuencias observadas.',
    algoritmo: 'Baum-Welch'
  }
];

export default function App() {
  const [problemaActivo, setProblemaActivo] = useState(null);
  const [recargar, setRecargar] = useState(0);
  const [variableSeleccionada, setVariableSeleccionada] = useState(null);
  const [relacionSeleccionada, setRelacionSeleccionada] = useState(null);
  
  // Detectar si la pantalla es móvil (< 768px)
  const [esMovil, setEsMovil] = useState(window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => setEsMovil(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const notificarCambio = () => setRecargar(prev => prev + 1);

  // 1. Eliminar nodo de forma 100% local en localStorage
  const eliminarNodoSeleccionado = () => {
    if (!variableSeleccionada) return;

    if (!confirm(`¿Estás seguro de que deseas eliminar la variable "${variableSeleccionada}"?`)) {
      return;
    }

    const variablesActuales = obtenerRedLocal() || [];

    // Eliminar la variable seleccionada y quitarla de las relaciones de los demás nodos
    const variablesModificadas = variablesActuales
      .filter(v => v.nombre !== variableSeleccionada)
      .map(v => ({
        ...v,
        padres: (v.padres || []).filter(p => {
          const nombrePadre = typeof p === 'object' ? p.nombre : p;
          return nombrePadre !== variableSeleccionada;
        })
      }));

    guardarRedLocal(variablesModificadas);
    setVariableSeleccionada(null);
    notificarCambio();
  };

  // 2. Eliminar relación de forma local en localStorage
  const handleEliminarRelacion = () => {
    if (!relacionSeleccionada) return;

    const variablesActuales = obtenerRedLocal() || [];

    const variablesModificadas = variablesActuales.map(variable => {
      if (variable.nombre === relacionSeleccionada.target) {
        return {
          ...variable,
          padres: (variable.padres || []).filter(p => {
            const nombrePadre = typeof p === 'object' ? p.nombre : p;
            return nombrePadre !== relacionSeleccionada.source;
          })
        };
      }
      return variable;
    });

    guardarRedLocal(variablesModificadas);
    setRelacionSeleccionada(null);
    notificarCambio();
  };

if (!problemaActivo) {
    return (
      <div style={{ padding: '2rem 1rem', maxWidth: '950px', margin: '0 auto', fontFamily: 'sans-serif' }}>
        <h1 style={{ textAlign: 'center', marginBottom: '1rem', lineHeight: '3rem' }}>
          Modelos Probabilísticos: Redes Bayesianas y HMM
        </h1>
        <p style={{ textAlign: 'center', color: '#888', marginBottom: '2rem' }}>
          Selecciona el tipo de problema que deseas resolver. El sistema determinará automáticamente el algoritmo apropiado.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '2rem' }}>
          {OPCIONES_PROBLEMA.map(opcion => (
            <div
              key={opcion.id}
              onClick={() => setProblemaActivo(opcion.id)}
              style={{
                padding: '1.2rem',
                border: '1px solid #444',
                borderRadius: '10px',
                cursor: 'pointer',
                background: '#1e1e1e',
                color: '#fff',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between'
              }}
            >
              <div>
                <h3 style={{ marginTop: 0, color: '#38bdf8' }}>{opcion.titulo}</h3>
                <p style={{ fontSize: '0.9rem', color: '#ccc', lineHeight: 1.4 }}>{opcion.descripcion}</p>
              </div>
              <div style={{ marginTop: '1rem', fontSize: '0.8rem', color: '#94a3b8' }}>
                Algoritmo asignado: <strong>{opcion.algoritmo}</strong>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '1rem', maxWidth: '1200px', margin: '0 auto', fontFamily: 'sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.8rem', marginBottom: '1.5rem' }}>
        <button
          onClick={() => setProblemaActivo(null)}
          style={{ padding: '0.45rem 0.9rem', cursor: 'pointer', borderRadius: '6px', border: '1px solid #555', background: '#2b2b2b', color: '#fff' }}
        >
          ← Cambiar tipo de problema
        </button>
        <h1 style={{ margin: 0 }}>
          {problemaActivo === 'red_bayesiana' ? 'Red Bayesiana' : 'Modelo Oculto de Márkov (HMM)'}
        </h1>
      </div>

      {problemaActivo === 'red_bayesiana' ? (
        <>
          <div 
            style={{ 
              display: 'grid', 
              gridTemplateColumns: esMovil ? '1fr' : '1fr 2fr', 
              gap: '1.5rem',
              marginBottom: '1.5rem'
            }}
          >
            {/* Panel Izquierdo / Formularios */}
            <div>
              <GestionArchivo onRedActualizada={notificarCambio} />
              <FormularioVariable onVariableCreada={notificarCambio} />
              
              {/* Panel para Nodo Seleccionado */}
              {variableSeleccionada && (
                <div style={{ padding: '0.8rem', background: '#333', color: '#fff', borderRadius: '6px', marginTop: '0.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <p style={{ margin: 0 }}>
                      Nodo seleccionado: <strong>{variableSeleccionada}</strong>
                    </p>
                    <button 
                      onClick={eliminarNodoSeleccionado} 
                      style={{ backgroundColor: '#d9534f', color: 'white', border: 'none', padding: '0.4rem 0.8rem', borderRadius: '4px', cursor: 'pointer' }}
                    >
                      Eliminar Nodo
                    </button>
                  </div>

                  <EditorProbabilidades 
                    key={variableSeleccionada}
                    variableNombre={variableSeleccionada} 
                    onProbabilidadesGuardadas={notificarCambio} 
                  />
                </div>
              )}

              {/* Panel para Relación/Unión Seleccionada */}
              {relacionSeleccionada && (
                <div style={{ padding: '0.8rem', background: '#2b2b2b', color: '#fff', borderRadius: '6px', marginTop: '0.5rem', border: '1px solid #444' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <p style={{ margin: 0, fontSize: '0.9rem' }}>
                      Unión: <strong>{relacionSeleccionada.source}</strong> → <strong>{relacionSeleccionada.target}</strong>
                    </p>
                    <button 
                      onClick={handleEliminarRelacion} 
                      style={{ backgroundColor: '#d9534f', color: 'white', border: 'none', padding: '0.4rem 0.8rem', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
                    >
                      Eliminar Unión
                    </button>
                  </div>
                </div>
              )}

              {!variableSeleccionada && !relacionSeleccionada && (
                <p style={{ fontSize: '0.85rem', color: '#888', marginTop: '0.5rem' }}>
                  Haz clic en un nodo o en una línea de unión del lienzo para editar o eliminar.
                </p>
              )}
            </div>

            {/* Panel Derecho / Lienzo */}
            <div style={{ width: '100%', minWidth: 0 }}>
              <LienzoGrafico 
                recargarTrigger={recargar} 
                onSeleccionarVariable={setVariableSeleccionada} 
                onSeleccionarRelacion={setRelacionSeleccionada}
              />
            </div>
          </div>

          <PanelInferencia recargarTrigger={recargar} />
        </>
      ) : (
        <PanelHMM tipoProblema={problemaActivo} />
      )}
    </div>
  );
}