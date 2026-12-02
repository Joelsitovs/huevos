const NUMERO = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 });
const PORCENTAJE = new Intl.NumberFormat('es-ES', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function formatoNumero(valor: number): string {
  return NUMERO.format(valor);
}

export function formatoPorcentaje(parte: number, total: number): string {
  if (total <= 0) return '—';
  return `${PORCENTAJE.format((parte / total) * 100)} %`;
}

export function formatoConSigno(valor: number): string {
  if (valor > 0) return `+${formatoNumero(valor)}`;
  if (valor < 0) return `−${formatoNumero(Math.abs(valor))}`;
  return formatoNumero(0);
}

/** Diferencia del recuento físico menos lo esperado. Positivo: sobran. */
export function textoRecuento(diferencia: number | null): string {
  if (diferencia == null) return 'Sin recuento';
  if (diferencia === 0) return 'Cuadra';
  if (diferencia > 0) return `Sobran +${formatoNumero(diferencia)}`;
  return `Faltan ${formatoNumero(diferencia)}`;
}

export function textoDescuadre(diferencia: number): string {
  if (diferencia === 0) return 'Cuadra';
  return `Superan el total por ${formatoNumero(Math.abs(diferencia))}`;
}

export function textoDiferenciaCamara(diferencia: number): string {
  if (diferencia === 0) return 'La cámara y los huevos buenos coinciden.';
  if (diferencia > 0) {
    return `La cámara registra ${formatoNumero(diferencia)} huevos más que los huevos buenos.`;
  }
  return `La cámara registra ${formatoNumero(Math.abs(diferencia))} huevos menos que los huevos buenos.`;
}

/** Desglose del cierre: ayer + hoy + ajuste, si lo hay. */
export function textoCierreCamara(ayer: number, hoy: number, ajuste: number): string {
  let texto = `Ayer ${formatoNumero(ayer)} + hoy ${formatoNumero(hoy)}`;
  if (ajuste > 0) texto += ` + ${formatoNumero(ajuste)}`;
  if (ajuste < 0) texto += ` − ${formatoNumero(Math.abs(ajuste))}`;
  return texto;
}

export function ecuacionAjuste(bruto: number, ajuste: number): string {
  const signo = ajuste < 0 ? '−' : '+';
  return `${formatoNumero(bruto)} ${signo} ${formatoNumero(Math.abs(ajuste))} = ${formatoNumero(bruto + ajuste)}`;
}
