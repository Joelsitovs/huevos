const OPERADORES = ['+', '−', '×', '÷'] as const;

export type Operador = (typeof OPERADORES)[number];

export function esOperador(token: string): token is Operador {
  return (OPERADORES as readonly string[]).includes(token);
}

export function pulsarDigito(tokens: readonly string[], digito: string, fresco: boolean): string[] {
  if (fresco) return [digito];
  const lista = [...tokens];
  const ultimo = lista.at(-1);
  if (ultimo && !esOperador(ultimo)) {
    if (ultimo.replace('.', '').replace('-', '').length >= 12) return lista;
    lista[lista.length - 1] = ultimo === '0' ? digito : ultimo + digito;
    return lista;
  }
  lista.push(digito);
  return lista;
}

export function pulsarPunto(tokens: readonly string[], fresco: boolean): string[] {
  if (fresco) return ['0.'];
  const lista = [...tokens];
  const ultimo = lista.at(-1);
  if (!ultimo || esOperador(ultimo)) {
    lista.push('0.');
    return lista;
  }
  if (ultimo.includes('.')) return lista;
  lista[lista.length - 1] = `${ultimo}.`;
  return lista;
}

export function pulsarOperador(tokens: readonly string[], operador: Operador): string[] {
  const lista = [...tokens];
  if (!lista.length) return lista;
  const ultimo = lista.at(-1)!;
  if (esOperador(ultimo)) {
    lista[lista.length - 1] = operador;
    return lista;
  }
  lista[lista.length - 1] = ultimo.endsWith('.') ? ultimo.slice(0, -1) : ultimo;
  lista.push(operador);
  return lista;
}

export function borrarUltimo(tokens: readonly string[]): string[] {
  const lista = [...tokens];
  const ultimo = lista.at(-1);
  if (!ultimo) return lista;
  if (esOperador(ultimo) || ultimo.length === 1) {
    lista.pop();
    return lista;
  }
  const recortado = ultimo.slice(0, -1);
  if (!recortado) lista.pop();
  else lista[lista.length - 1] = recortado;
  return lista;
}

/** Evalúa con prioridad × ÷ sobre + −, de izquierda a derecha. El operador final no cuenta. */
export function evaluar(tokens: readonly string[]): number | null {
  const lista = [...tokens];
  if (lista.length && esOperador(lista.at(-1)!)) lista.pop();
  if (!lista.length) return null;

  const numeros: number[] = [];
  const ops: Operador[] = [];
  for (let i = 0; i < lista.length; i++) {
    const token = lista[i]!;
    if (i % 2 === 0) {
      const n = Number(token.endsWith('.') ? token.slice(0, -1) : token);
      if (!Number.isFinite(n)) return null;
      numeros.push(n);
    } else if (esOperador(token)) {
      ops.push(token);
    } else {
      return null;
    }
  }
  if (numeros.length !== ops.length + 1) return null;

  const reducidos = [numeros[0]!];
  const sumas: Operador[] = [];
  for (let i = 0; i < ops.length; i++) {
    const op = ops[i]!;
    const derecho = numeros[i + 1]!;
    if (op === '×' || op === '÷') {
      const izquierdo = reducidos.pop()!;
      if (op === '÷' && derecho === 0) return null;
      reducidos.push(op === '×' ? izquierdo * derecho : izquierdo / derecho);
    } else {
      reducidos.push(derecho);
      sumas.push(op);
    }
  }

  let total = reducidos[0]!;
  for (let i = 0; i < sumas.length; i++) {
    const derecho = reducidos[i + 1]!;
    total = sumas[i] === '+' ? total + derecho : total - derecho;
  }
  if (!Number.isFinite(total)) return null;
  return Math.round(total * 1e8) / 1e8;
}

export function formatearNumero(valor: number): string {
  if (!Number.isFinite(valor)) return '0';
  return String(Math.round(valor * 1e8) / 1e8);
}

/** Entero plano, sin separadores, para pegarlo en un campo de conteo. */
export function textoParaCopiar(valor: number): string {
  if (!Number.isFinite(valor)) return '';
  const redondeado = Math.round(valor * 1e8) / 1e8;
  return Number.isInteger(redondeado) ? String(Math.trunc(redondeado)) : String(redondeado);
}

export function textoExpresion(tokens: readonly string[]): string {
  return tokens.join(' ');
}
