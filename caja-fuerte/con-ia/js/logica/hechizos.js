// Grimorio: Revelación, Anclaje, Clarividencia y Aliento de fuego. Cada uno gasta su maná o se rechaza sin gastar.
(function () {
  var Sello = (globalThis.Sello = globalThis.Sello || {});

  var COSTES = { revelacion: 2, anclaje: 2, clarividencia: 3, aliento: 5 };

  // anillo: índice 0-4 (no se usa en aliento). rng solo lo usa Clarividencia para elegir qué runas apagar.
  // Orden fijo de comprobaciones: terminada -> argumento -> condiciones propias (anillo-sin-gemelo, ya-anclado, ya-apagadas,
  // sin-velas-apagadas) -> sin-mana -> ejecutar. Solo se cobra al ejecutar.
  function lanzar(partida, hechizo, anillo, rng) {
    if (!Object.prototype.hasOwnProperty.call(COSTES, hechizo)) return { ok: false, motivo: 'desconocido', mensaje: 'Hechizo desconocido' };
    if (partida.estado !== 'jugando') return { ok: false, motivo: 'terminada', mensaje: 'La partida ha terminado' };
    if (hechizo !== 'aliento' && !(Number.isInteger(anillo) && anillo >= 0 && anillo <= 4)) {
      return { ok: false, motivo: 'argumento', mensaje: 'Anillo no válido' };
    }

    var resultado;
    var coste = COSTES[hechizo];
    // Las condiciones propias del hechizo se comprueban antes de cobrar, para no gastar en vano.
    if (hechizo === 'aliento' && partida.intentos.usados === 0) {
      return { ok: false, motivo: 'sin-velas-apagadas', mensaje: 'No hay ninguna vela apagada' };
    }
    // Solo los anillos 3, 4 y 5 (índices 2-4) se pueden anclar.
    if (hechizo === 'anclaje' && anillo < 2) {
      return { ok: false, motivo: 'anillo-sin-gemelo', mensaje: 'Solo se pueden anclar los anillos 3, 4 y 5' };
    }
    if (hechizo === 'anclaje' && partida.anclados[anillo]) {
      return { ok: false, motivo: 'ya-anclado', mensaje: 'El anillo ya está anclado' };
    }
    var objetivoApagar = 0;
    var candidatas = [];
    if (hechizo === 'clarividencia') {
      var incorrectas = [];
      for (var valor = 0; valor < 10; valor++) if (valor !== partida.combinacion[anillo]) incorrectas.push(valor);
      objetivoApagar = Math.floor(incorrectas.length / 2);
      candidatas = incorrectas.filter(function (valor) { return partida.apagadas[anillo].indexOf(valor) === -1; });
      if (partida.apagadas[anillo].length >= objetivoApagar) {
        return { ok: false, motivo: 'ya-apagadas', mensaje: 'Ya se apagó la mitad de las runas incorrectas' };
      }
    }
    if (partida.mana < coste) return { ok: false, motivo: 'sin-mana', mensaje: 'No tienes maná suficiente' };

    partida.mana -= coste;
    if (hechizo === 'revelacion') {
      var alta = partida.combinacion[anillo] >= 5;
      resultado = { ok: true, alta: alta, mensaje: alta ? 'La runa es alta' : 'La runa es baja' };
    } else if (hechizo === 'anclaje') {
      partida.anclados[anillo] = true;
      resultado = { ok: true, mensaje: 'Anillo anclado' };
    } else if (hechizo === 'clarividencia') {
      rng = rng || Math.random;
      var nuevas = [];
      while (partida.apagadas[anillo].length < objetivoApagar) {
        var indice = Math.floor(rng() * candidatas.length);
        var elegida = candidatas.splice(indice, 1)[0];
        partida.apagadas[anillo].push(elegida);
        nuevas.push(elegida);
      }
      resultado = { ok: true, apagadas: nuevas, mensaje: 'Se apagan ' + nuevas.length + ' runas incorrectas' };
    } else {
      partida.intentos.usados--;
      resultado = { ok: true, mensaje: 'Una vela vuelve a encenderse' };
    }
    return resultado;
  }

  Sello.hechizos = { COSTES: COSTES, lanzar: lanzar };
  if (typeof module !== 'undefined' && module.exports) module.exports = Sello.hechizos;
})();
