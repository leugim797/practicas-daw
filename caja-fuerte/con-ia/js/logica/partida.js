// Lógica de la partida: generar, girar anillos, invocar, investigar objetos y valoración final.
// Anillos por índice 0-4 (0 = exterior, 4 = centro). Las funciones modifican la partida y devuelven {ok, ...}.
(function () {
  var Sello = (globalThis.Sello = globalThis.Sello || {});

  var RUNAS = ['ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚲ', 'ᚷ', 'ᚹ', 'ᚺ', 'ᚾ'];
  var MANA_INICIAL = 3;
  var MANA_MAXIMO = 10;
  var INTENTOS_MAXIMOS = 5;
  var OBJETOS = ['manual', 'pocimas', 'cuadro', 'reloj', 'libroA', 'libroB', 'ventana'];

  // Generador con semilla (mulberry32): devuelve una función que da números en [0, 1).
  function crearAleatorio(semilla) {
    var estado = semilla >>> 0;
    return function () {
      estado = (estado + 0x6d2b79f5) >>> 0;
      var t = estado;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function entero(rng, limite) {
    return Math.floor(rng() * limite);
  }

  function sumarMana(partida, cantidad) {
    partida.mana = Math.min(MANA_MAXIMO, partida.mana + cantidad);
  }

  // Combinación aleatoria + posiciones iniciales alcanzables y distintas de la solución, con pistas que no la resuelvan.
  function generar(rng) {
    rng = rng || Math.random;
    for (;;) {
      var combinacion = [];
      var posiciones = [];
      for (var i = 0; i < 5; i++) {
        combinacion.push(entero(rng, 10));
        // Posición distinta de la solución: se sortea sobre los otros 9 valores.
        posiciones.push((combinacion[i] + 1 + entero(rng, 9)) % 10);
      }
      // Gemelos: la suma de posiciones debe igualar la de la solución; pos3 != comb3 garantiza pos4 != comb4.
      posiciones[3] = (((combinacion[2] + combinacion[3]) % 10) - posiciones[2] + 10) % 10;
      var pistas = Sello.pistas.calcular(combinacion);
      if (Sello.pistas.candidatos(pistas).length < 2) continue;
      return {
        combinacion: combinacion,
        posiciones: posiciones,
        intentos: { usados: 0, max: INTENTOS_MAXIMOS },
        historial: [],
        mana: MANA_INICIAL,
        selladoLiberado: false,
        anclados: [false, false, false, false, false],
        objetosInvestigados: [],
        estado: 'jugando',
        apagadas: [[], [], [], [], []],
        acertadosAlgunaVez: [false, false, false, false, false],
        pistas: pistas,
      };
    }
  }

  function mover(partida, anillo, direccion) {
    partida.posiciones[anillo] = (partida.posiciones[anillo] + direccion + 10) % 10;
  }

  // Gira un anillo a mano (direccion +1 o -1). El 2 está sellado hasta investigar la ventana; 3 y 4 son gemelos.
  function girar(partida, anillo, direccion) {
    if (partida.estado !== 'jugando') return { ok: false, motivo: 'terminada', mensaje: 'La partida ha terminado' };
    if (!Number.isInteger(anillo) || anillo < 0 || anillo > 4 || (direccion !== 1 && direccion !== -1)) {
      return { ok: false, motivo: 'argumento', mensaje: 'Anillo o dirección no válidos' };
    }
    if (anillo === 1 && !partida.selladoLiberado) {
      return { ok: false, motivo: 'sellado', mensaje: 'El anillo está sellado' };
    }
    mover(partida, anillo, direccion);
    if (anillo === 2 || anillo === 3) {
      var gemelo = anillo === 2 ? 3 : 2;
      // Si cualquiera de los dos está anclado, solo se mueve el anillo girado.
      if (!partida.anclados[2] && !partida.anclados[3]) mover(partida, gemelo, -direccion);
    }
    return { ok: true };
  }

  // Compara las runas puestas con el secreto: 'mayor' = el secreto es mayor (hay que subir).
  function pistasDe(partida, runas) {
    return runas.map(function (runa, i) {
      if (runa === partida.combinacion[i]) return 'correcta';
      return partida.combinacion[i] > runa ? 'mayor' : 'menor';
    });
  }

  function invocar(partida) {
    if (partida.estado !== 'jugando') return { ok: false, motivo: 'terminada', mensaje: 'La partida ha terminado' };
    var runas = partida.posiciones.slice();
    var clave = runas.join(',');
    var repetida = partida.historial.some(function (entrada) { return entrada.runas.join(',') === clave; });
    if (repetida) return { ok: false, repetida: true, mensaje: 'Esa conjuración ya fue pronunciada' };

    partida.intentos.usados++;
    var pistas = pistasDe(partida, runas);
    // n sale del historial, no de los intentos: con Aliento de fuego los intentos bajan y n se repetiría.
    partida.historial.push({ n: partida.historial.length + 1, runas: runas, pistas: pistas });

    // +1 de maná por cada anillo acertado por primera vez.
    var manaGanado = 0;
    pistas.forEach(function (pista, i) {
      if (pista === 'correcta' && !partida.acertadosAlgunaVez[i]) {
        partida.acertadosAlgunaVez[i] = true;
        manaGanado++;
      }
    });
    var manaAntes = partida.mana;
    sumarMana(partida, manaGanado);

    var victoria = pistas.every(function (pista) { return pista === 'correcta'; });
    if (victoria) partida.estado = 'victoria';
    else if (partida.intentos.usados >= partida.intentos.max) partida.estado = 'derrota';
    else if (!partida.anclados[4]) mover(partida, 4, 1); // el anillo inestable avanza tras un fallo
    return { ok: true, victoria: victoria, estado: partida.estado, pistas: pistas, manaGanado: partida.mana - manaAntes };
  }

  // Investigar un objeto: +1 de maná la primera vez; la ventana libera el anillo sellado.
  function investigar(partida, id) {
    if (OBJETOS.indexOf(id) === -1) return { ok: false, motivo: 'objeto-desconocido', mensaje: 'Objeto desconocido' };
    var primeraVez = partida.objetosInvestigados.indexOf(id) === -1;
    if (primeraVez) {
      partida.objetosInvestigados.push(id);
      sumarMana(partida, 1);
    }
    if (id === 'ventana') partida.selladoLiberado = true;
    return { ok: true, primeraVez: primeraVez };
  }

  function valoracion(usados, victoria) {
    if (!victoria) return { titulo: 'Conjurador devorado', texto: '' };
    if (usados === 1) return { titulo: 'Archimago', texto: 'Habilidad excelente' };
    if (usados <= 3) return { titulo: 'Hechicero adepto', texto: 'Buena intuición' };
    return { titulo: 'Aprendiz tenaz', texto: 'Has necesitado esforzarte' };
  }

  Sello.RUNAS = RUNAS;
  Sello.aleatorio = { crear: crearAleatorio, entero: entero };
  Sello.valoracion = valoracion;
  Sello.partida = {
    MANA_MAXIMO: MANA_MAXIMO,
    OBJETOS: OBJETOS,
    generar: generar,
    girar: girar,
    invocar: invocar,
    investigar: investigar,
    sumarMana: sumarMana,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Sello.partida;
})();
