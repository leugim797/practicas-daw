// Mejores partidas: lista de victorias ordenada por menos intentos (sin DOM ni almacenamiento: eso es de la UI).
(function () {
  var Sello = (globalThis.Sello = globalThis.Sello || {});
  var MAXIMO = 5;

  // Una victoria válida: intentos entero >= 1 y fecha en texto no vacío.
  function esVictoria(victoria) {
    return !!victoria && typeof victoria === 'object' && Number.isInteger(victoria.intentos) && victoria.intentos >= 1 &&
      typeof victoria.fecha === 'string' && victoria.fecha !== '';
  }

  // Lista guardada válida o [] si no es un array o alguna entrada está corrupta.
  function limpiar(lista) {
    if (!Array.isArray(lista) || !lista.every(esVictoria)) return [];
    return lista.map(function (victoria) { return { intentos: victoria.intentos, fecha: victoria.fecha }; });
  }

  // Menos intentos primero; en empate, la más antigua (fecha ISO menor) primero.
  function ordenar(lista) {
    return lista.slice().sort(function (a, b) {
      if (a.intentos !== b.intentos) return a.intentos - b.intentos;
      return a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0;
    });
  }

  // Devuelve la lista nueva con la victoria añadida, ordenada y recortada. Entrada inválida: no se añade.
  function agregar(lista, victoria) {
    var base = limpiar(lista);
    if (esVictoria(victoria)) base.push({ intentos: victoria.intentos, fecha: victoria.fecha });
    return ordenar(base).slice(0, MAXIMO);
  }

  Sello.mejores = { MAXIMO: MAXIMO, agregar: agregar, limpiar: limpiar };
  if (typeof module !== 'undefined' && module.exports) module.exports = Sello.mejores;
})();
