export function calcularDistanciaMetros(lat1, lng1, lat2, lng2) {
  const a1 = Number(lat1);
  const o1 = Number(lng1);
  const a2 = Number(lat2);
  const o2 = Number(lng2);

  if (![a1, o1, a2, o2].every(Number.isFinite)) return null;

  const R = 6371000;
  const aRad = (grados) => (grados * Math.PI) / 180;
  const dLat = aRad(a2 - a1);
  const dLng = aRad(o2 - o1);
  const rLat1 = aRad(a1);
  const rLat2 = aRad(a2);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2)
    + Math.cos(rLat1) * Math.cos(rLat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function formatearDistanciaAproximada(metros) {
  if (!Number.isFinite(metros) || metros < 0) return null;

  if (metros < 1000) {
    const valor = metros < 10 ? Math.round(metros) : Math.round(metros / 5) * 5;
    return `${Math.max(0, valor)} m`;
  }

  const km = metros / 1000;
  const texto = km >= 10 ? km.toFixed(0) : km.toFixed(1).replace('.', ',');
  return `${texto} km`;
}
