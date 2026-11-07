const OPCIONES_FECHA_HORA = {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
};

export function formatearFechaHora(valor) {
  if (!valor) return '';

  try {
    const fecha = new Date(valor);
    if (!Number.isNaN(fecha.getTime())) {
      return fecha.toLocaleString('es-PE', OPCIONES_FECHA_HORA);
    }
  } catch {
    // Se usa el respaldo de texto si el valor no es una fecha válida.
  }

  return String(valor).slice(0, 16).replace('T', ' ');
}
