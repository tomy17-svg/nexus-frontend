import { useEffect } from 'react';
import { iniciarEfectos } from '../utils/luxuryEffects';

/** Activa los efectos de presentación de Nexus Store 5.0. No renderiza contenido ni toca datos. */
export default function LuxuryEffects() {
  useEffect(() => iniciarEfectos(document, window), []);
  return null;
}
