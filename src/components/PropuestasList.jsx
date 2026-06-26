// src/components/PropuestasList.jsx
import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import PropuestaDetalleModal from './PropuestaDetalleModal';

export default function PropuestasList({ onVolver }) {
  const [propuestas, setPropuestas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPropuesta, setSelectedPropuesta] = useState(null); // para el modal
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    cargarPropuestas();
  }, []);

  const cargarPropuestas = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('propuestas')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setPropuestas(data || []);
    } catch (error) {
      console.error('Error al cargar propuestas:', error);
      alert('Error al cargar la lista de propuestas.');
    } finally {
      setLoading(false);
    }
  };

  const verDetalle = (propuesta) => {
    setSelectedPropuesta(propuesta);
    setShowModal(true);
  };

  const cerrarModal = () => {
    setShowModal(false);
    setSelectedPropuesta(null);
  };

  // Actualizar la lista después de un cambio (por si se edita o elimina)
  const handleActualizar = () => {
    cargarPropuestas();
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 className="text-xl font-bold">📋 Propuestas Guardadas</h2>
        <button className="btn btn-outline" onClick={onVolver}>
          ← Volver a Nueva Propuesta
        </button>
      </div>

      {loading ? (
        <p className="text-slate-500">Cargando propuestas...</p>
      ) : propuestas.length === 0 ? (
        <p className="text-slate-400 italic">No hay propuestas guardadas aún.</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Fecha Creación</th>
                <th>Proveedor</th>
                <th>RUC</th>
                <th>Concesión</th>
                <th>Importe Total</th>
                <th>Neto</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {propuestas.map((p) => (
                <tr key={p.id}>
                  <td>{p.id}</td>
                  <td>{new Date(p.created_at).toLocaleDateString()}</td>
                  <td>{p.proveedor_razon_social}</td>
                  <td>{p.ruc}</td>
                  <td>{p.concesion}</td>
                  <td>${p.neto ? (p.neto + (p.anticipo || 0) + (p.desc_analisis || 0) + (p.desc_comedor || 0) + (p.desc_otros || 0)).toFixed(2) : '0.00'}</td>
                  <td>${p.neto?.toFixed(2) || '0.00'}</td>
                  <td>
                    <button className="btn" style={{ padding: '4px 12px', fontSize: '0.8rem' }} onClick={() => verDetalle(p)}>
                      Ver
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal de detalle */}
      {showModal && selectedPropuesta && (
        <PropuestaDetalleModal
          propuesta={selectedPropuesta}
          onClose={cerrarModal}
          onActualizar={handleActualizar}
        />
      )}
    </div>
  );
}