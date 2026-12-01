/** Enter baja a la misma columna de la fila siguiente, como en la planilla de papel. */
export function bajarEnTabla(event: Event): void {
  if (!(event instanceof KeyboardEvent) || event.key !== 'Enter') return;
  const input = event.target;
  if (!(input instanceof HTMLInputElement)) return;
  const celda = input.closest('td, th');
  const fila = input.closest('tr');
  if (!celda || !fila) return;
  event.preventDefault();
  const indice = Array.from(fila.children).indexOf(celda);
  let siguiente: Element | null = fila.nextElementSibling;
  while (siguiente && !siguiente.querySelector('input')) {
    siguiente = siguiente.nextElementSibling;
  }
  const destino = siguiente?.children.item(indice)?.querySelector('input');
  if (destino instanceof HTMLInputElement) destino.focus();
}
