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

export function formatearTiempoRelativo(valor) {
  if (!valor) return '';

  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) {
    return formatearFechaHora(valor);
  }

  const segundos = Math.max(0, Math.floor((Date.now() - fecha.getTime()) / 1000));

  if (segundos < 60) return 'hace un momento';

  const minutos = Math.floor(segundos / 60);
  if (minutos < 60) return `hace ${minutos} min`;

  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `hace ${horas} h`;

  const dias = Math.floor(horas / 24);
  if (dias < 7) return `hace ${dias} d`;

  return formatearFechaHora(valor);
}
