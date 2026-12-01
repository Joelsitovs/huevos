export function mensajeError(error: unknown): string {
  const codigo = codigoError(error);
  if (codigo === 'auth/operation-not-allowed' || codigo === 'auth/configuration-not-found') {
    return 'Firebase Authentication todavía no está listo. En la consola abra Authentication, pulse Comenzar si hace falta, y habilite el proveedor Anónimo.';
  }
  if (codigo === 'auth/admin-restricted-operation' || codigo === 'auth/unauthorized-domain') {
    return 'Este dominio no puede iniciar sesión. Revise Authentication → Configuración → Dominios autorizados.';
  }
  if (codigo.includes('permission-denied')) {
    return 'Firestore rechazó el acceso. Hace falta una sesión iniciada y las reglas del repositorio desplegadas.';
  }
  if (codigo === 'auth/network-request-failed' || codigo === 'unavailable') {
    return 'Sin conexión con Firebase. Los cambios quedan guardados en este dispositivo.';
  }
  return 'No se pudo sincronizar con Firebase. Los cambios quedan guardados en este dispositivo.';
}

function codigoError(error: unknown): string {
  if (typeof error === 'object' && error && 'code' in error) {
    return String((error as { code: unknown }).code);
  }
  return '';
}
