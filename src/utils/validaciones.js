import { regiones, comunas } from './zonas.js';
export const correoValido = v => /^[^\s@]+@(?:duoc\.cl|profesor\.duoc\.cl|gmail\.com)$/i.test(v || '') && v.length <= 100;
export function runValido(v) {
  if (!/^\d{6,8}[0-9Kk]$/.test(v || '')) return false;
  const s=v.toUpperCase(); let suma=0, factor=2;
  for(let i=s.length-2;i>=0;i--){suma+=Number(s[i])*factor;factor=factor===7?2:factor+1;}
  const d=11-suma%11; return s.at(-1)===(d===11?'0':d===10?'K':String(d));
}
export const claveValida = v => typeof v==='string' && v.length>=4 && v.length<=10;

export const stockCriticoActivo = (stock, umbral) => umbral != null && umbral !== '' && Number(stock) <= Number(umbral);
export function perfilValido(datos) {
  return runValido(datos.run) && correoValido(datos.correo ?? datos.email) && Boolean(datos.nombre?.trim()) && datos.nombre.length <= 50 && Boolean(datos.apellidos?.trim()) && datos.apellidos.length <= 100 && comunas.some(c=>c.nombre===datos.comuna && c.id_region===regiones.find(r=>r.nombre===datos.region)?.id) && Boolean(datos.direccion?.trim()) && datos.direccion.length <= 300 && (!datos.fechaNacimiento || datos.fechaNacimiento <= new Date().toLocaleDateString('sv-SE'));
}
