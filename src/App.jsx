import { useState, useEffect } from 'react';
import { supabase } from './lib/supabase';
import Auth from './components/Auth';
import PropuestasList from './components/PropuestasList';
import { calculateLote, calcularNeto } from './utils/LiquidationEngine';

function App() {
  // ─── Autenticación y DB ─────────────────────────────────────
  const [session, setSession] = useState(null);
  const [dbStatus, setDbStatus] = useState('comprobando...');
  const [loadingSave, setLoadingSave] = useState(false);
  const [vista, setVista] = useState('edicion'); // 'edicion' | 'lista'

  // ─── Datos de la propuesta ──────────────────────────────────
  const [lotes, setLotes] = useState([]);

  const [cabecera, setCabecera] = useState({
    razonSocial: 'INVERSIONES COOPER GOLD E.I.R.L.',
    ruc: '20610762337',
    concesion: 'POSCO - 01000002Y01',
    procedencia: 'VILQUE',
    anticipo: 0,
    descAnalisis: 0,
    descComedor: 0,
    descOtros: 0,
    facturado: true,
    detraccion: true,
  });

  const [loteForm, setLoteForm] = useState({
    loteId: 'AEQ-078-06-26',
    fecha: '2026-06-17',
    guia: 'EG07-495',
    tmh: 4.29,
    humedad: 12.69,
    leyAu: 0.141,
    recup: 85,
    precio: 4331.85,
    maquila: 95,
    consumo: 30,
    riesgo: 150,
    servicios: 0,
    flete: 0,
    acopio: 0,
  });

  // ─── Efecto inicial ─────────────────────────────────────────
  useEffect(() => {
    const getSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setSession(session);
      if (session) verificarConexionDB();
    };
    getSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) verificarConexionDB();
    });

    return () => subscription.unsubscribe();
  }, []);

  // ─── Verificar conexión ─────────────────────────────────────
  const verificarConexionDB = async () => {
    try {
      setDbStatus('comprobando...');
      const { error } = await supabase.from('propuestas').select('id').limit(1);
      if (error && error.code !== '42501') {
        setDbStatus('error');
      } else {
        setDbStatus('conectado');
      }
    } catch (err) {
      setDbStatus('error');
    }
  };

  // ─── Handlers ──────────────────────────────────────────────
  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const handleCabeceraChange = (e) => {
    const { name, value, type, checked } = e.target;
    setCabecera((prev) => ({
      ...prev,
      [name]: type === 'checkbox'
        ? checked
        : name === 'facturado' || name === 'detraccion'
          ? value === 'true'
          : value,
    }));
  };

  const handleLoteChange = (e) => {
    setLoteForm({ ...loteForm, [e.target.name]: e.target.value });
  };

  // ─── Agregar / Eliminar lote ──────────────────────────────
  const agregarLote = () => {
    if (!loteForm.tmh || !loteForm.humedad || !loteForm.leyAu) {
      alert('Por favor, completa al menos TMH, Humedad y Ley Au.');
      return;
    }
    const calculo = calculateLote(loteForm);
    const nuevoLote = { ...loteForm, ...calculo, uid: Date.now() };
    setLotes([...lotes, nuevoLote]);
  };

  const eliminarLote = (uid) => {
    setLotes(lotes.filter((l) => l.uid !== uid));
  };

  // ─── Guardar en Supabase ───────────────────────────────────
  const guardarLiquidacion = async () => {
    if (lotes.length === 0) {
      alert('Debes agregar al menos un lote para guardar la propuesta.');
      return;
    }

    setLoadingSave(true);
    try {
      const { data: propData, error: propError } = await supabase
        .from('propuestas')
        .insert([
          {
            proveedor_razon_social: cabecera.razonSocial,
            ruc: cabecera.ruc,
            concesion: cabecera.concesion,
            procedencia: cabecera.procedencia,
            anticipo: cabecera.anticipo,
            desc_analisis: cabecera.descAnalisis,
            desc_comedor: cabecera.descComedor,
            desc_otros: cabecera.descOtros,
            facturado: cabecera.facturado,
            detraccion: cabecera.detraccion,
            neto: netoPagar,
          },
        ])
        .select()
        .single();

      if (propError) throw propError;

      const lotesInsert = lotes.map((l) => ({
        propuesta_id: propData.id,
        lote_id: l.loteId,
        fecha: l.fecha,
        guia: l.guia,
        tmh: l.tmh,
        humedad: l.humedad,
        ley_au: l.leyAu,
        recup: l.recup,
        precio: l.precio,
        maquila: l.maquila,
        consumo: l.consumo,
        riesgo: l.riesgo,
        servicios: l.servicios,
        flete: l.flete,
        acopio: l.acopio,
        tms: l.tms,
        factor: l.factor,
        precio_tms: l.precioTMS,
        subtotal: l.subTotal,
        importe: l.importe,
      }));

      const { error: lotesError } = await supabase.from('lotes').insert(lotesInsert);
      if (lotesError) throw lotesError;

      alert('✅ ¡Propuesta y lotes guardados exitosamente en la base de datos!');
      setLotes([]);
      // Opcional: cambiar a la vista de lista para ver el nuevo registro
      // setVista('lista');
    } catch (error) {
      console.error('Error al guardar:', error);
      alert(`Hubo un error al guardar: ${error.message}`);
    } finally {
      setLoadingSave(false);
    }
  };

  // ─── Cálculos totales ──────────────────────────────────────
  const totalTMH = lotes.reduce((sum, l) => sum + Number(l.tmh), 0);
  const totalTMS = lotes.reduce((sum, l) => sum + Number(l.tms), 0);
  const importeTotal = lotes.reduce((sum, l) => sum + Number(l.importe), 0);
  const netoPagar = calcularNeto(importeTotal, cabecera);

  // ─── Cambiar vista ─────────────────────────────────────────
  const mostrarLista = () => setVista('lista');
  const mostrarEdicion = () => setVista('edicion');

  // ─── Render ────────────────────────────────────────────────
  if (!session) {
    return <Auth />;
  }

  return (
    <div className="container">
      {/* ============= HEADER ============= */}
      <h1>
        <span>🏭 PROPUESTA DE COMPRA – MINERAL AURÍFERO</span>
        <span style={{ fontSize: '0.9rem', fontWeight: 400 }}>
          AEQUUM METAL'S PERU S.A. | Usuario: {session.user.email}
        </span>
      </h1>

      {/* ============= NAVEGACIÓN ============= */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', borderBottom: '1px solid #e2e8f0', paddingBottom: '10px' }}>
        <button
          className={`btn ${vista === 'edicion' ? '' : 'btn-outline'}`}
          onClick={mostrarEdicion}
          style={{
            background: vista === 'edicion' ? '#2563eb' : 'transparent',
            color: vista === 'edicion' ? 'white' : '#2563eb',
          }}
        >
          ✏️ Nueva Propuesta
        </button>
        <button
          className={`btn ${vista === 'lista' ? '' : 'btn-outline'}`}
          onClick={mostrarLista}
          style={{
            background: vista === 'lista' ? '#2563eb' : 'transparent',
            color: vista === 'lista' ? 'white' : '#2563eb',
          }}
        >
          📋 Ver Propuestas
        </button>
        <button onClick={handleLogout} className="btn btn-outline" style={{ marginLeft: 'auto' }}>
          Cerrar Sesión
        </button>
      </div>

      {/* ============= CONTENIDO ============= */}
      {vista === 'edicion' ? (
        // ─── FORMULARIO DE EDICIÓN ───────────────────────────
        <>
          {/* Estado DB */}
          <div style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontWeight: 'bold', fontSize: '0.85rem' }}>Estado DB:</span>
            {dbStatus === 'conectado' && (
              <span style={{ color: '#166534', background: '#dcfce7', padding: '2px 12px', borderRadius: '30px', fontSize: '0.8rem', border: '1px solid #86efac' }}>
                ✅ Conectado
              </span>
            )}
            {dbStatus === 'error' && (
              <span style={{ color: '#991b1b', background: '#fee2e2', padding: '2px 12px', borderRadius: '30px', fontSize: '0.8rem', border: '1px solid #fca5a5' }}>
                ❌ Error
              </span>
            )}
            {dbStatus === 'comprobando...' && (
              <span style={{ color: '#92400e', background: '#fef9c3', padding: '2px 12px', borderRadius: '30px', fontSize: '0.8rem', border: '1px solid #fde047' }}>
                ⏳ Verificando...
              </span>
            )}
          </div>

          {/* Datos del Proveedor */}
          <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '12px', marginBottom: '24px' }}>
            <div className="grid-2">
              <div className="form-group">
                <label>Razón Social</label>
                <input name="razonSocial" value={cabecera.razonSocial} onChange={handleCabeceraChange} />
              </div>
              <div className="form-group">
                <label>RUC</label>
                <input name="ruc" value={cabecera.ruc} onChange={handleCabeceraChange} />
              </div>
              <div className="form-group">
                <label>Concesión</label>
                <input name="concesion" value={cabecera.concesion} onChange={handleCabeceraChange} />
              </div>
              <div className="form-group">
                <label>Procedencia</label>
                <input name="procedencia" value={cabecera.procedencia} onChange={handleCabeceraChange} />
              </div>
            </div>
          </div>

          {/* Formulario de lote */}
          <div style={{ background: '#eef2ff', padding: '18px', borderRadius: '12px', marginBottom: '20px' }}>
            <h3 style={{ marginBottom: '10px' }}>➕ Agregar Lote</h3>
            <div className="grid-3">
              <div className="form-group">
                <label>N° Lote</label>
                <input name="loteId" value={loteForm.loteId} onChange={handleLoteChange} />
              </div>
              <div className="form-group">
                <label>Fecha Recepción</label>
                <input type="date" name="fecha" value={loteForm.fecha} onChange={handleLoteChange} />
              </div>
              <div className="form-group">
                <label>N° Guía Remisión</label>
                <input name="guia" value={loteForm.guia} onChange={handleLoteChange} />
              </div>
              <div className="form-group">
                <label>TMH (ton húmedas)</label>
                <input type="number" step="0.01" name="tmh" value={loteForm.tmh} onChange={handleLoteChange} />
              </div>
              <div className="form-group">
                <label>Humedad (%)</label>
                <input type="number" step="0.01" name="humedad" value={loteForm.humedad} onChange={handleLoteChange} />
              </div>
              <div className="form-group">
                <label>Ley Au (Oz/tc)</label>
                <input type="number" step="0.001" name="leyAu" value={loteForm.leyAu} onChange={handleLoteChange} />
              </div>
              <div className="form-group">
                <label>Recuperación (%)</label>
                <input type="number" step="0.1" name="recup" value={loteForm.recup} onChange={handleLoteChange} />
              </div>
              <div className="form-group">
                <label>Precio (PIO) ($/Oz)</label>
                <input type="number" step="0.01" name="precio" value={loteForm.precio} onChange={handleLoteChange} />
              </div>
              <div className="form-group">
                <label>Maquila ($/tc)</label>
                <input type="number" step="0.1" name="maquila" value={loteForm.maquila} onChange={handleLoteChange} />
              </div>
              <div className="form-group">
                <label>Consumo ($/tc)</label>
                <input type="number" step="0.1" name="consumo" value={loteForm.consumo} onChange={handleLoteChange} />
              </div>
              <div className="form-group">
                <label>Riesgo Comercial ($/Oz)</label>
                <input type="number" step="0.1" name="riesgo" value={loteForm.riesgo} onChange={handleLoteChange} />
              </div>
              <div className="form-group">
                <label>Servicios ($/tc)</label>
                <input type="number" step="0.1" name="servicios" value={loteForm.servicios} onChange={handleLoteChange} />
              </div>
              <div className="form-group">
                <label>Flete ($/tc)</label>
                <input type="number" step="0.1" name="flete" value={loteForm.flete} onChange={handleLoteChange} />
              </div>
              <div className="form-group">
                <label>Costos Acopio ($/tc)</label>
                <input type="number" step="0.1" name="acopio" value={loteForm.acopio} onChange={handleLoteChange} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
              <button className="btn" onClick={agregarLote}>Agregar Lote</button>
              <button
                className="btn btn-outline"
                onClick={() =>
                  setLoteForm({
                    loteId: '',
                    fecha: '',
                    guia: '',
                    tmh: '',
                    humedad: '',
                    leyAu: '',
                    recup: 85,
                    precio: 4331.85,
                    maquila: 95,
                    consumo: 30,
                    riesgo: 150,
                    servicios: 0,
                    flete: 0,
                    acopio: 0,
                  })
                }
              >
                Limpiar
              </button>
            </div>
          </div>

          {/* Tabla de lotes */}
          <div style={{ overflowX: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th>N° Lote</th>
                  <th>Fecha</th>
                  <th>TMH</th>
                  <th>Humedad %</th>
                  <th>TMS</th>
                  <th>Ley Au</th>
                  <th>Recup %</th>
                  <th>Precio</th>
                  <th>Maquila</th>
                  <th>Consumo</th>
                  <th>Factor</th>
                  <th>Precio/TMS ($)</th>
                  <th>SubTotal ($)</th>
                  <th>Importe ($)</th>
                  <th>Acción</th>
                </tr>
              </thead>
              <tbody>
                {lotes.length === 0 ? (
                  <tr>
                    <td colSpan="15" style={{ padding: '20px', color: '#94a3b8', fontStyle: 'italic' }}>
                      No hay lotes agregados.
                    </td>
                  </tr>
                ) : (
                  lotes.map((l) => (
                    <tr key={l.uid}>
                      <td>{l.loteId}</td>
                      <td>{l.fecha}</td>
                      <td>{l.tmh}</td>
                      <td>{l.humedad}</td>
                      <td>{l.tms}</td>
                      <td>{l.leyAu}</td>
                      <td>{l.recup}</td>
                      <td>{l.precio}</td>
                      <td>{l.maquila}</td>
                      <td>{l.consumo}</td>
                      <td>{l.factor}</td>
                      <td>{l.precioTMS.toFixed(2)}</td>
                      <td>{l.subTotal.toFixed(2)}</td>
                      <td>{l.importe.toFixed(2)}</td>
                      <td>
                        <button
                          className="btn btn-danger"
                          style={{ padding: '4px 8px', fontSize: '0.7rem' }}
                          onClick={() => eliminarLote(l.uid)}
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot>
                <tr className="totals-row">
                  <td colSpan="3">TOTALES</td>
                  <td>{totalTMH.toFixed(2)}</td>
                  <td>{totalTMS.toFixed(3)}</td>
                  <td colSpan="4"></td>
                  <td colSpan="2"></td>
                  <td></td>
                  <td>{lotes.reduce((sum, l) => sum + l.subTotal, 0).toFixed(2)}</td>
                  <td>{importeTotal.toFixed(2)}</td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>

          <hr />

          {/* Resumen y Deducciones */}
          <div className="grid-2">
            <div>
              <h3>📊 Resumen</h3>
              <div className="summary-box">
                <div className="summary-item">
                  <span>Total TMH:</span> <span>{totalTMH.toFixed(2)}</span>
                </div>
                <div className="summary-item">
                  <span>Total TMS:</span> <span>{totalTMS.toFixed(3)}</span>
                </div>
                <div className="summary-item">
                  <span>Total Importe (US$):</span> <span>{importeTotal.toFixed(2)}</span>
                </div>
                <div className="summary-item">
                  <span>N° Lotes:</span> <span>{lotes.length}</span>
                </div>
              </div>
            </div>
            <div>
              <h3>🧾 Deducciones y Neto</h3>
              <div className="deductions">
                <div className="row">
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>Anticipo (US$)</label>
                    <input type="number" step="0.01" name="anticipo" value={cabecera.anticipo} onChange={handleCabeceraChange} />
                  </div>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>Descuento Análisis (US$)</label>
                    <input type="number" step="0.01" name="descAnalisis" value={cabecera.descAnalisis} onChange={handleCabeceraChange} />
                  </div>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>Descuento Comedor (US$)</label>
                    <input type="number" step="0.01" name="descComedor" value={cabecera.descComedor} onChange={handleCabeceraChange} />
                  </div>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>Otros Descuentos (US$)</label>
                    <input type="number" step="0.01" name="descOtros" value={cabecera.descOtros} onChange={handleCabeceraChange} />
                  </div>
                </div>
                <div className="row" style={{ marginTop: '10px' }}>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>Facturado (IGV 18%)</label>
                    <select name="facturado" value={cabecera.facturado} onChange={handleCabeceraChange}>
                      <option value={true}>Sí</option>
                      <option value={false}>No</option>
                    </select>
                  </div>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>Detracción 10%</label>
                    <select name="detraccion" value={cabecera.detraccion} onChange={handleCabeceraChange}>
                      <option value={true}>Sí</option>
                      <option value={false}>No</option>
                    </select>
                  </div>
                </div>
                <button className="btn" style={{ marginTop: '10px' }}>
                  Calcular Neto a Pagar (automático)
                </button>
              </div>
              <div className="final-pay">Neto a Pagar: US$ {netoPagar.toFixed(2)}</div>
            </div>
          </div>

          {/* Botón Guardar */}
          <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end' }}>
            <button
              className="btn"
              onClick={guardarLiquidacion}
              disabled={loadingSave || dbStatus !== 'conectado'}
              style={{ background: loadingSave || dbStatus !== 'conectado' ? '#93c5fd' : '#2563eb' }}
            >
              {loadingSave ? 'Guardando...' : '💾 Guardar Propuesta'}
            </button>
          </div>
        </>
      ) : (
        // ─── LISTA DE PROPUESTAS ───────────────────────────────
        <PropuestasList onVolver={mostrarEdicion} />
      )}

      <p style={{ marginTop: '20px', fontSize: '0.8rem', color: '#64748b', textAlign: 'center' }}>
        * Los cálculos se basan en las fórmulas del archivo LIQ. AEQ-078-06-26.xlsx.
      </p>
    </div>
  );
}

export default App;