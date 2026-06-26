// src/components/PropuestaDetalleModal.jsx
import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export default function PropuestaDetalleModal({ propuesta, onClose, onActualizar }) {
  const [lotes, setLotes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const cargarLotes = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('lotes')
          .select('*')
          .eq('propuesta_id', propuesta.id);
        if (error) throw error;
        setLotes(data || []);
      } catch (error) {
        console.error('Error al cargar lotes:', error);
        alert('Error al cargar los lotes de la propuesta.');
      } finally {
        setLoading(false);
      }
    };
    if (propuesta.id) cargarLotes();
  }, [propuesta]);

  const totalImporte = lotes.reduce((sum, l) => sum + Number(l.importe || 0), 0);
  const totalTMS = lotes.reduce((sum, l) => sum + Number(l.tms || 0), 0);
  const totalTMH = lotes.reduce((sum, l) => sum + Number(l.tmh || 0), 0);

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.5)',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 1000,
      padding: '20px'
    }}>
      <div style={{
        background: 'white',
        maxWidth: '1200px',
        width: '100%',
        maxHeight: '90vh',
        overflowY: 'auto',
        borderRadius: '16px',
        padding: '24px',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h2 style={{ fontWeight: 'bold', fontSize: '1.2rem' }}>
            📄 Propuesta #{propuesta.id}
          </h2>
          <button className="btn btn-danger" onClick={onClose}>Cerrar</button>
        </div>

        {/* Datos de la propuesta (cabecera) */}
        <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '12px', marginBottom: '20px' }}>
          <div className="grid-2">
            <div><strong>Proveedor:</strong> {propuesta.proveedor_razon_social}</div>
            <div><strong>RUC:</strong> {propuesta.ruc}</div>
            <div><strong>Concesión:</strong> {propuesta.concesion}</div>
            <div><strong>Procedencia:</strong> {propuesta.procedencia}</div>
            <div><strong>Anticipo:</strong> ${propuesta.anticipo || 0}</div>
            <div><strong>Desc. Análisis:</strong> ${propuesta.desc_analisis || 0}</div>
            <div><strong>Desc. Comedor:</strong> ${propuesta.desc_comedor || 0}</div>
            <div><strong>Otros Descuentos:</strong> ${propuesta.desc_otros || 0}</div>
            <div><strong>Facturado (IGV):</strong> {propuesta.facturado ? 'Sí' : 'No'}</div>
            <div><strong>Detracción:</strong> {propuesta.detraccion ? 'Sí' : 'No'}</div>
            <div><strong>Neto a Pagar:</strong> <span style={{ fontWeight: 'bold', color: '#16a34a' }}>${propuesta.neto?.toFixed(2) || '0.00'}</span></div>
          </div>
        </div>

        {/* Tabla de lotes */}
        <h3 style={{ marginBottom: '10px' }}>Lotes</h3>
        {loading ? (
          <p>Cargando lotes...</p>
        ) : lotes.length === 0 ? (
          <p className="text-slate-400 italic">No hay lotes registrados para esta propuesta.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th>Lote</th>
                  <th>Fecha</th>
                  <th>TMH</th>
                  <th>Humedad %</th>
                  <th>TMS</th>
                  <th>Ley Au</th>
                  <th>Recup %</th>
                  <th>Precio/TMS</th>
                  <th>Importe</th>
                </tr>
              </thead>
              <tbody>
                {lotes.map((l) => (
                  <tr key={l.id}>
                    <td>{l.lote_id}</td>
                    <td>{l.fecha}</td>
                    <td>{l.tmh}</td>
                    <td>{l.humedad}</td>
                    <td>{l.tms}</td>
                    <td>{l.ley_au}</td>
                    <td>{l.recup}</td>
                    <td>${l.precio_tms?.toFixed(2) || '0.00'}</td>
                    <td>${l.importe?.toFixed(2) || '0.00'}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="totals-row">
                  <td colSpan="3">TOTALES</td>
                  <td>{totalTMH.toFixed(2)}</td>
                  <td>{totalTMS.toFixed(3)}</td>
                  <td colSpan="3"></td>
                  <td>${totalImporte.toFixed(2)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end' }}>
          <button className="btn" onClick={onClose}>Cerrar</button>
        </div>
      </div>
    </div>
  );
}