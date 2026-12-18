// Partidas de ejemplo con combinación fija: cubren cada estado visible del juego.
// Estructura de partida: { combinacion, posiciones, intentos:{usados,max}, historial:[{n, runas, pistas}],
//   mana, selladoLiberado, anclados, objetosInvestigados, estado }.
// Anillo 1 = exterior (índice 0), anillo 5 = centro (índice 4). Runas 0-9, 5 intentos, maná inicial 3 y máximo 10.
// Regla de alcanzables: en el estado inicial, (posición3 + posición4) % 10 == (comb3 + comb4) % 10,
// porque los anillos 3 y 4 giran como gemelos en sentidos opuestos y su suma se conserva.
(function () {
  var Sello = (globalThis.Sello = globalThis.Sello || {});

  var COMBINACION = [3, 7, 2, 8, 5]; // comb3 + comb4 = 10 -> suma 0
  var POSICIONES_INICIO = [1, 4, 6, 4, 9]; // pos3 + pos4 = 10 -> suma 0 (alcanzable)

  // Pista de cada runa respecto a la combinación secreta.
  function pistasDe(runas) {
    return runas.map(function (runa, i) {
      if (runa === COMBINACION[i]) return 'correcta';
      return runa < COMBINACION[i] ? 'mayor' : 'menor';
    });
  }

  function entrada(n, runas) {
    return { n: n, runas: runas, pistas: pistasDe(runas) };
  }

  var FALLOS = [
    [0, 0, 0, 0, 0],
    [9, 1, 4, 6, 5],
    [3, 2, 9, 1, 1],
    [6, 7, 0, 8, 9],
    [1, 8, 5, 5, 2],
  ];

  function partida(cambios) {
    var base = {
      combinacion: COMBINACION.slice(),
      posiciones: POSICIONES_INICIO.slice(),
      intentos: { usados: 0, max: 5 },
      historial: [],
      mana: 3,
      selladoLiberado: false,
      anclados: [false, false, false, false, false],
      objetosInvestigados: [],
      estado: 'jugando',
      apagadas: [[], [], [], [], []], // runas apagadas por Clarividencia, por anillo
      acertadosAlgunaVez: [false, false, false, false, false], // para dar maná solo la primera vez
      pistas: Sello.pistas.calcular(COMBINACION), // pistas de los objetos, como en una partida generada
    };
    for (var clave in cambios) base[clave] = cambios[clave];
    return base;
  }

  Sello.ejemplos = {
    // Todas las velas encendidas, historial vacío.
    inicio: partida({}),
    // Dos velas apagadas, historial con 2 entradas.
    mitad: partida({
      intentos: { usados: 2, max: 5 },
      historial: [entrada(1, FALLOS[0]), entrada(2, FALLOS[1])],
      posiciones: [3, 7, 8, 2, 0],
      objetosInvestigados: ['pocimas'],
    }),
    // Queda una sola vela: peligro.
    ultimaVela: partida({
      intentos: { usados: 4, max: 5 },
      historial: [1, 2, 3, 4].map(function (n) { return entrada(n, FALLOS[n - 1]); }),
      posiciones: [3, 7, 8, 2, 0],
      mana: 2,
    }),
    // Acierto al cuarto intento.
    victoria: partida({
      intentos: { usados: 4, max: 5 },
      historial: [entrada(1, FALLOS[0]), entrada(2, FALLOS[1]), entrada(3, FALLOS[2]), entrada(4, COMBINACION.slice())],
      posiciones: COMBINACION.slice(),
      estado: 'victoria',
    }),
    // Cinco fallos.
    derrota: partida({
      intentos: { usados: 5, max: 5 },
      historial: FALLOS.map(function (runas, i) { return entrada(i + 1, runas); }),
      estado: 'derrota',
    }),
    // Maná agotado: no se pueden lanzar hechizos.
    sinMana: partida({
      intentos: { usados: 1, max: 5 },
      historial: [entrada(1, FALLOS[0])],
      mana: 0,
    }),
    // Dos velas apagadas y maná de sobra: para probar Aliento de fuego.
    conVelaApagada: partida({
      intentos: { usados: 2, max: 5 },
      historial: [entrada(1, FALLOS[0]), entrada(2, FALLOS[1])],
      posiciones: [3, 7, 8, 2, 0],
      mana: 6,
    }),
    // Anillo 2 sellado (sin liberar) y anillo 5 anclado.
    selladoYAnclado: partida({
      selladoLiberado: false,
      anclados: [false, false, false, false, true],
    }),
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = Sello.ejemplos;
})();
