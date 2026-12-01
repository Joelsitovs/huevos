import {
  borrarUltimo,
  evaluar,
  formatearNumero,
  textoParaCopiar,
  pulsarDigito,
  pulsarOperador,
  pulsarPunto,
} from './calculadora-logica';

describe('calculadora', () => {
  it('resuelve la prioridad y encadena sumas de izquierda a derecha', () => {
    expect(evaluar(['2', '+', '3', '×', '4'])).toBe(14);
    expect(evaluar(['10', '−', '2', '−', '3'])).toBe(5);
    expect(evaluar(['8', '÷', '2', '×', '4'])).toBe(16);
    expect(evaluar(['12.5', '+', '0.5'])).toBe(13);
    expect(evaluar(['0.1', '+', '0.2'])).toBe(0.3);
  });

  it('anticipa el resultado aunque el operador esté a medias', () => {
    expect(evaluar(['12', '+'])).toBe(12);
    expect(evaluar([])).toBeNull();
    expect(evaluar(['1', '÷', '0'])).toBeNull();
  });

  it('arma números, ignora el segundo punto y sustituye el operador', () => {
    let tokens = pulsarDigito([], '1', false);
    tokens = pulsarDigito(tokens, '2', false);
    tokens = pulsarPunto(tokens, false);
    tokens = pulsarPunto(tokens, false);
    tokens = pulsarDigito(tokens, '5', false);
    expect(tokens).toEqual(['12.5']);

    tokens = pulsarOperador(tokens, '+');
    tokens = pulsarOperador(tokens, '×');
    expect(tokens).toEqual(['12.5', '×']);

    tokens = pulsarDigito(tokens, '2', false);
    expect(evaluar(tokens)).toBe(25);
  });

  it('borra el último dígito y luego el operador', () => {
    expect(borrarUltimo(['12', '+'])).toEqual(['12']);
    expect(borrarUltimo(['12'])).toEqual(['1']);
    expect(borrarUltimo(['1'])).toEqual([]);
    expect(formatearNumero(2.5)).toBe('2.5');
    expect(textoParaCopiar(12368)).toBe('12368');
    expect(textoParaCopiar(12.5)).toBe('12.5');
  });

  it('empieza de cero después del igual y sigue si llega un operador', () => {
    expect(pulsarDigito(['14'], '9', true)).toEqual(['9']);
    expect(pulsarOperador(['14'], '+')).toEqual(['14', '+']);
    expect(pulsarPunto(['8'], true)).toEqual(['0.']);
    expect(pulsarDigito([], '0', false)).toEqual(['0']);
    expect(pulsarDigito(['0'], '5', false)).toEqual(['5']);
  });
});
