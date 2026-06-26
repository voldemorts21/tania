const TASAS = {
    IGV: 0.18,
    DETRACCION: 0.10,
    FACTOR_TC_A_TM: 1.1023
};

export const calculateLote = (input) => {
    const tmh = parseFloat(input.tmh) || 0;
    const humedad = parseFloat(input.humedad) || 0;
    const leyAu = parseFloat(input.leyAu) || 0;
    const recup = parseFloat(input.recup) || 0;
    const precio = parseFloat(input.precio) || 0;
    const maquila = parseFloat(input.maquila) || 0;
    const consumo = parseFloat(input.consumo) || 0;
    const riesgo = parseFloat(input.riesgo) || 0;
    const servicios = parseFloat(input.servicios) || 0;
    const flete = parseFloat(input.flete) || 0;
    const acopio = parseFloat(input.acopio) || 0;

    const tms = Number((tmh * (100 - humedad) / 100).toFixed(3));
    let factor = leyAu > 1 ? TASAS.FACTOR_TC_A_TM : 1;

    const precioNeto = precio - riesgo;
    const valorBruto = precioNeto * (leyAu * recup / 100) * factor;
    const costosTotales = (maquila + consumo + servicios + flete + acopio) * factor;
    const precioTMS = valorBruto - costosTotales;
    const subTotal = precioTMS;
    const importe = subTotal * tms;

    return { tms, factor, precioTMS, subTotal, importe };
};

export const calcularNeto = (importeTotal, deducciones) => {
    const { anticipo, descAnalisis, descComedor, descOtros, facturado, detraccion } = deducciones;
    
    const subtotal = importeTotal - parseFloat(anticipo || 0);
    const igv = facturado ? subtotal * TASAS.IGV : 0;
    const totalConIGV = subtotal + igv;
    const detraccionMonto = detraccion ? totalConIGV * TASAS.DETRACCION : 0;
    const totalDescuentos = parseFloat(descAnalisis || 0) + parseFloat(descComedor || 0) + parseFloat(descOtros || 0);
    
    return totalConIGV - detraccionMonto - totalDescuentos;
};