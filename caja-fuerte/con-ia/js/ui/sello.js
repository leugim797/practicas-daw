// Sello: 5 anillos SVG con runas, giro por arrastre, rueda y teclado. Toda regla sale de Sello.partida.*.
(function () {
  var Sello = (globalThis.Sello = globalThis.Sello || {});
  var escena = Sello.escena;

  var CENTRO_X = 697;
  var CENTRO_Y = 298;
  // Radios [interior, exterior] por anillo (índice 0 = exterior). El centro (< 30) es decorado.
  var RADIOS = [[174, 210], [138, 174], [102, 138], [66, 102], [30, 66]];
  var GRADOS_POR_RUNA = 36;
  var MS_ENTRE_MUESCAS = 120;

  // Runas del futhark antiguo dibujadas en una caja de ±11 px (Alegreya no las incluye).
  var TRAZOS_RUNAS = [
    'M-5,-11V11M-5,-4L5,-11M-5,2L5,-5', // fehu
    'M-5,11V-11L5,-4V11', // uruz
    'M-5,-11V11M-5,-6L4,0L-5,6', // thurisaz
    'M-5,-11V11M-5,-11L5,-4M-5,-3L5,4', // ansuz
    'M-5,-11V11M-5,-11L4,-6L-5,0L5,11', // raido
    'M5,-7L-4,0L5,7', // kaunan
    'M-5,-9L5,9M5,-9L-5,9', // gebo
    'M-5,-11V11M-5,-11L4,-5L-5,1', // wunjo
    'M-5,-11V11M5,-11V11M-5,-3L5,3', // hagalaz
    'M0,-11V11M-5,-3L5,3', // naudiz
  ];

  // Pistas: símbolo por palabra (nunca solo color); lo reutilizan el panel de pistas y el pergamino.
  var SIMBOLOS_PISTA = { mayor: '▲', menor: '▼', correcta: '●' };
  var PALABRAS_PISTA = ['mayor', 'menor', 'correcta'];
  Sello.SIMBOLOS_PISTA = SIMBOLOS_PISTA;
  Sello.TRAZOS_RUNAS = TRAZOS_RUNAS;

  // Partida: la de ?ejemplo=<clave> (copia, para no tocar el ejemplo) o una nueva.
  var clave = new URLSearchParams(location.search).get('ejemplo');
  var partida = clave && Sello.ejemplos && Sello.ejemplos[clave]
    ? JSON.parse(JSON.stringify(Sello.ejemplos[clave]))
    : Sello.partida.generar();

  var crear = escena.crear;

  // Corona circular: dos círculos con relleno par-impar.
  function trazoCorona(interior, exterior) {
    function circulo(r) {
      return 'M' + (CENTRO_X - r) + ',' + CENTRO_Y + 'a' + r + ',' + r + ' 0 1,0 ' + 2 * r + ',0a' + r + ',' + r + ' 0 1,0 ' + -2 * r + ',0Z';
    }
    return circulo(exterior) + circulo(interior);
  }

  var anillos = []; // { grupo, giro, angulo, ... } por anillo
  var capa = crear('g', { id: 'sello' }, escena.svg);

  RADIOS.forEach(function (radios, i) {
    var radioMedio = (radios[0] + radios[1]) / 2;
    var grupo = crear('g', { 'class': 'anillo', 'data-anillo': i, id: 'anillo' + (i + 1), tabindex: 0, role: 'slider',
      'aria-label': 'Anillo ' + (i + 1), 'aria-valuemin': 0, 'aria-valuemax': 9, 'aria-orientation': 'horizontal' }, capa);
    var temblor = crear('g', { 'class': 'temblor' }, grupo);
    crear('path', { 'class': 'banda', d: trazoCorona(radios[0], radios[1]) }, temblor);
    var giro = crear('g', { 'class': 'giro' }, temblor);
    // Runa k a k·36° del índice; se dibuja derecha respecto al anillo.
    var trazosRuna = [];
    TRAZOS_RUNAS.forEach(function (trazo, k) {
      var angulo = k * GRADOS_POR_RUNA;
      trazosRuna[k] = crear('path', { 'class': 'runa', d: trazo, 'data-runa': k,
        transform: 'rotate(' + angulo + ' ' + CENTRO_X + ' ' + CENTRO_Y + ') translate(' + CENTRO_X + ',' + (CENTRO_Y - radioMedio) + ')' }, giro);
    });
    // Insignia a las 9 en punto (candado del sellado, ancla del anclado), fija aunque gire el anillo.
    var insignia = crear('g', { 'class': 'insignia', transform: 'translate(' + (CENTRO_X - radioMedio) + ',' + CENTRO_Y + ')' }, temblor);
    crear('circle', { r: 10 }, insignia);
    anillos.push({ grupo: grupo, temblor: temblor, giro: giro, insignia: insignia, angulo: 0, radios: radios, trazosRuna: trazosRuna });
  });

  // Insignias: candado (cuerpo + arco) y ancla.
  anillos[1].candado = crear('g', {}, anillos[1].insignia);
  crear('path', { d: 'M-4,0H4V6H-4ZM-2.5,0V-2.5A2.5,2.5 0 0,1 2.5,-2.5V0' }, anillos[1].candado);
  anillos.forEach(function (anillo) {
    anillo.ancla = crear('text', { 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': 12 }, anillo.insignia);
    anillo.ancla.textContent = '⚓';
    // Símbolo de la pista de la última invocación (▲ ▼ ●): ocupa el mismo hueco que candado y ancla.
    anillo.simbolo = crear('text', { 'class': 'simbolo', 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': 12 }, anillo.insignia);
  });

  // Índice ▼ de la runa elegida: 16×16 en 689,72.
  crear('polygon', { id: 'indice-runa', points: '689,72 705,72 697,88' }, capa);

  // Muestra la situación de la partida: posiciones, sellado y anclado. Un giro de n muescas no da vueltas de más.
  function dibujar() {
    anillos.forEach(function (anillo, i) {
      var objetivo = -GRADOS_POR_RUNA * partida.posiciones[i];
      var diferencia = ((objetivo - anillo.angulo) % 360 + 540) % 360 - 180;
      anillo.angulo += diferencia;
      anillo.giro.style.transform = 'rotate(' + anillo.angulo + 'deg)';
      var sellado = i === 1 && !partida.selladoLiberado;
      var anclado = !!partida.anclados[i];
      anillo.grupo.classList.toggle('sellado', sellado);
      anillo.grupo.classList.toggle('anclado', anclado);
      anillo.grupo.setAttribute('aria-valuenow', partida.posiciones[i]);
      // Clarividencia: las runas descartadas se ven apagadas y punteadas (no solo por opacidad).
      var descartadas = (partida.apagadas && partida.apagadas[i]) || [];
      anillo.trazosRuna.forEach(function (trazo, k) { trazo.classList.toggle('apagada', descartadas.indexOf(k) !== -1); });
      // Pista de la última invocación: clase de color en el anillo y símbolo en la insignia (sellado y anclado tienen prioridad).
      var ultima = partida.historial[partida.historial.length - 1];
      var pista = ultima ? ultima.pistas[i] : null;
      PALABRAS_PISTA.forEach(function (palabra) { anillo.grupo.classList.toggle('pista-' + palabra, palabra === pista); });
      var verPista = !!pista && !sellado && !anclado;
      anillo.grupo.setAttribute('aria-valuetext', 'runa ' + (partida.posiciones[i] + 1) + ' de 10' + (sellado ? ', sellado' : '') + (anclado ? ', anclado' : '') + (pista ? ', última pista: ' + pista : ''));
      anillo.insignia.style.display = sellado || anclado || verPista ? '' : 'none';
      if (anillo.candado) anillo.candado.style.display = sellado ? '' : 'none';
      anillo.ancla.style.display = !sellado && anclado ? '' : 'none';
      anillo.simbolo.style.display = verPista ? '' : 'none';
      if (pista) anillo.simbolo.textContent = SIMBOLOS_PISTA[pista];
    });
    document.dispatchEvent(new CustomEvent('sello:cambio'));
  }

  function hacerTemblar(anillo) {
    anillo.temblor.classList.remove('tiembla');
    void anillo.temblor.getBoundingClientRect();
    anillo.temblor.classList.add('tiembla');
  }

  // Un paso de runa en un anillo: pasa por la lógica y avisa si el anillo está sellado.
  function girarUnPaso(indice, direccion) {
    var resultado = Sello.partida.girar(partida, indice, direccion);
    if (!resultado.ok && resultado.motivo === 'sellado') {
      hacerTemblar(anillos[indice]);
      escena.mostrarAviso('Este anillo está sellado.', 'info');
    } else if (!resultado.ok && resultado.motivo === 'terminada') {
      escena.mostrarAviso('La partida ha terminado.', 'info');
    }
    return resultado.ok;
  }

  // Ángulo del puntero respecto al centro (grados, 0 arriba, sentido horario).
  function anguloPuntero(evento) {
    var caja = escena.svg.getBoundingClientRect();
    var x = (evento.clientX - caja.left) * 1376 / caja.width - CENTRO_X;
    var y = (evento.clientY - caja.top) * 768 / caja.height - CENTRO_Y;
    return Math.atan2(x, -y) * 180 / Math.PI;
  }

  function normalizar(grados) {
    return ((grados + 540) % 360) - 180;
  }

  // Arrastre: el anillo sigue al puntero y al soltar encaja en la runa más cercana, paso a paso.
  var arrastre = null;
  anillos.forEach(function (anillo, i) {
    var gemelo = i === 2 ? 3 : i === 3 ? 2 : -1;

    anillo.grupo.addEventListener('pointerdown', function (evento) {
      if (evento.button !== 0) return;
      if (partida.estado !== 'jugando') { girarUnPaso(i, 1); return; } // avisa de que terminó
      if (i === 1 && !partida.selladoLiberado) { girarUnPaso(i, 1); return; }
      anillo.grupo.setPointerCapture(evento.pointerId);
      anillo.grupo.focus({ preventScroll: true });
      arrastre = { anillo: anillo, indice: i, gemelo: gemelo, ultimo: anguloPuntero(evento), delta: 0,
        base: anillo.angulo, baseGemelo: gemelo >= 0 ? anillos[gemelo].angulo : 0 };
      anillo.grupo.classList.add('arrastrando');
      if (gemelo >= 0) anillos[gemelo].giro.style.transition = 'none';
    });

    anillo.grupo.addEventListener('pointermove', function (evento) {
      if (!arrastre || arrastre.anillo !== anillo) return;
      var actual = anguloPuntero(evento);
      arrastre.delta += normalizar(actual - arrastre.ultimo);
      arrastre.ultimo = actual;
      anillo.giro.style.transform = 'rotate(' + (arrastre.base + arrastre.delta) + 'deg)';
      // El gemelo gira en sentido contrario (si ninguno de los dos está anclado).
      if (gemelo >= 0 && !partida.anclados[2] && !partida.anclados[3]) {
        anillos[gemelo].giro.style.transform = 'rotate(' + (arrastre.baseGemelo - arrastre.delta) + 'deg)';
      }
    });

    function soltar() {
      if (!arrastre || arrastre.anillo !== anillo) return;
      // Giro horario = runa anterior (dirección -1).
      var pasos = Math.round(arrastre.delta / GRADOS_POR_RUNA);
      var direccion = pasos > 0 ? -1 : 1;
      for (var n = 0; n < Math.abs(pasos); n++) if (!girarUnPaso(i, direccion)) break;
      if (arrastre.gemelo >= 0) anillos[arrastre.gemelo].giro.style.transition = '';
      anillo.grupo.classList.remove('arrastrando');
      arrastre = null;
      dibujar();
    }
    anillo.grupo.addEventListener('pointerup', soltar);
    anillo.grupo.addEventListener('pointercancel', soltar);

    // Rueda: una muesca = un paso (con pausa para que un trackpad no salte varias runas).
    var ultimaMuesca = 0;
    anillo.grupo.addEventListener('wheel', function (evento) {
      evento.preventDefault();
      var ahora = Date.now();
      if (ahora - ultimaMuesca < MS_ENTRE_MUESCAS || evento.deltaY === 0) return;
      ultimaMuesca = ahora;
      girarUnPaso(i, evento.deltaY > 0 ? 1 : -1);
      dibujar();
    }, { passive: false });

    // Teclado: → gira en sentido horario, ← en el contrario.
    anillo.grupo.addEventListener('keydown', function (evento) {
      if (evento.key !== 'ArrowRight' && evento.key !== 'ArrowLeft') return;
      evento.preventDefault();
      girarUnPaso(i, evento.key === 'ArrowRight' ? -1 : 1);
      dibujar();
    });
  });

  dibujar();
  Sello.juego = { partida: partida, dibujarSello: dibujar };
})();
