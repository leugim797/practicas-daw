// Vistas de cerca: zonas pulsables de la habitación (escritorio, estantería, cuadro, reloj de arena), transición de
// cámara (F19) y pistas dibujadas encima de cada imagen. Los textos salen de Sello.pistas; investigar, de Sello.partida.
(function () {
  var Sello = (globalThis.Sello = globalThis.Sello || {});
  var escena = Sello.escena;
  var juego = Sello.juego;
  var partida = juego.partida;
  var elemento = Sello.ui.elemento;
  var crear = escena.crear;

  // Zonas de la habitación (px del lienzo) y el origen del zoom (cx/cy en %) de DESIGN-zonas.md.
  var ZONAS = [
    { id: 'zonaCuadro', vista: 'cuadro', rotulo: 'Cuadro', contorno: 'M64,30 L74,22 L104,40 L240,76 L258,72 L264,92 L262,300 L256,322 L240,328 L120,334 L84,336 L62,328 Z', caja: [64, 20, 200, 312], cx: 11.92, cy: 22.92, zoom: 2.2 },
    { id: 'zonaEscritorio', vista: 'escritorio', rotulo: 'Escritorio', contorno: 'M292,360 L300,356 L400,358 L404,386 L408,420 L410,448 L440,447 L500,452 L522,456 L524,470 L500,495 L440,505 L400,520 L340,535 L300,545 L250,555 L212,560 L165,545 L130,535 L90,520 L84,505 L108,492 L150,484 L172,470 L178,450 L215,435 L250,428 L290,424 L292,400 Z', caja: [104, 352, 376, 152], cx: 21.22, cy: 55.73, zoom: 2.5 },
    { id: 'zonaEstanteria', vista: 'estanteria', rotulo: 'Estantería', contorno: 'M1042,92 L1053,85 L1070,84 L1087,72 L1108,77 L1122,75 L1133,60 L1147,57 L1160,57 L1233,65 L1250,137 L1250,127 L1257,102 L1287,90 L1327,70 L1376,77 L1376,150 L1253,180 L1153,203 L1065,200 L1064,185 L1044,182 Z', caja: [1064, 192, 296, 124], cx: 88.08, cy: 33.07, zoom: 2.5 },
    { id: 'zonaReloj', vista: 'estanteria', rotulo: 'Reloj de arena', contorno: 'M1236,360 H1294 V372 L1287,376 L1286,396 L1271,412 V416 L1286,432 L1288,446 L1294,450 V462 H1236 V450 L1242,446 L1244,432 L1259,416 V412 L1244,396 L1243,376 L1236,372 Z', caja: [1232, 356, 64, 104], cx: 91.86, cy: 53.13, zoom: 2.5 },
  ];
  var TITULOS = { escritorio: 'Escritorio', estanteria: 'Estantería', cuadro: 'Cuadro' };
  var FRASES_MANUAL = [
    'Cinco anillos, cinco runas: cada una tiene su lugar.',
    'Lo que el pintor escondió abre lo que está cerrado.',
    'La arena sabe si el camino empieza en pareja o en soledad.',
    'Dos anillos giran como gemelos: lo que uno gana, el otro lo pierde.',
  ];
  // Huecos del cielo del cuadro (fuera de la torre) donde se dibujan las estrellas: se muestran las n primeras.
  var HUECOS_ESTRELLAS = [[545, 165], [610, 150], [680, 185], [740, 160], [815, 155], [855, 215], [560, 250], [640, 290], [860, 300]];

  var reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var MS_ENTRAR = reducido ? 200 : 700;
  var MS_SALIR = reducido ? 200 : 600;

  // Pone un elemento en una caja (x, y, ancho, alto) del lienzo, en unidades --u.
  // El tercer parámetro (matrix de 6 números) inclina el texto para seguir la perspectiva del papel.
  function colocar(nodo, caja, matriz) {
    if (matriz) nodo.style.transform = 'matrix(' + matriz + ')';
    nodo.style.left = 'calc(' + caja[0] + ' * var(--u))';
    nodo.style.top = 'calc(' + caja[1] + ' * var(--u))';
    nodo.style.width = 'calc(' + caja[2] + ' * var(--u))';
    nodo.style.height = 'calc(' + caja[3] + ' * var(--u))';
  }

  // Frascos de la balda de la habitación (base en y 310): solo el vidrio, sin líquido ni marcas, bajo el botón de la estantería.
  var capaFrascos = crear('svg', { 'class': 'frascos-balda', viewBox: '0 0 1376 768', 'aria-hidden': 'true' }, escena.lienzo);
  [['adorno-a', 1088, 20, 80], ['adorno-b', 1132, 40, 59], ['adorno-d', 1196, 33, 50], ['graduado', 1253, 30, 92], ['adorno-c', 1307, 37, 68]].forEach(function (frasco) {
    crear('image', {
      href: 'img/frasco-' + frasco[0] + '.webp',
      x: frasco[1], y: 310 - frasco[3], width: frasco[2], height: frasco[3], preserveAspectRatio: 'xMidYMax meet'
    }, capaFrascos);
  });

  // Zonas pulsables sobre la habitación: botones transparentes con nombre accesible (en % para no depender de --u).
  var botonesZona = ZONAS.map(function (zona) {
    var boton = elemento('button', 'zona-objeto', null, escena.lienzo);
    boton.id = zona.id;
    boton.type = 'button';
    boton.setAttribute('aria-label', 'Examinar: ' + zona.rotulo);
    boton.style.left = (zona.caja[0] / 1376 * 100) + '%';
    boton.style.top = (zona.caja[1] / 768 * 100) + '%';
    boton.style.width = (zona.caja[2] / 1376 * 100) + '%';
    boton.style.height = (zona.caja[3] / 768 * 100) + '%';
    boton.addEventListener('click', function () { abrir(zona, boton); });
    escena.contorno(boton, zona.contorno);
    return boton;
  });

  // Vista a pantalla completa (z 20): imagen de fondo, una sección por objeto y Cerrar.
  var vista = elemento('div', '', null, escena.lienzo);
  vista.id = 'vistaCerca';
  vista.hidden = true;
  vista.setAttribute('role', 'dialog');
  vista.setAttribute('aria-modal', 'true');
  var fondo = elemento('img', 'fondo-vista', null, vista);
  fondo.alt = '';
  var capaSvg = crear('svg', { 'class': 'capa-vista', viewBox: '0 0 1376 768' }, null);
  vista.appendChild(capaSvg);

  var botonCerrar = elemento('button', 'secundario', '✕', vista);
  botonCerrar.id = 'botonCerrarVista';
  botonCerrar.type = 'button';
  botonCerrar.setAttribute('aria-label', 'Cerrar');

  var secciones = {};
  function crearSeccion(clave) {
    var seccion = elemento('div', 'seccion-vista', null, vista);
    seccion.id = 'vista' + clave.charAt(0).toUpperCase() + clave.slice(1);
    seccion.hidden = true;
    secciones[clave] = seccion;
    return seccion;
  }

  // Nota de pista (panel HUD con la pista a 20 px) y botón transparente sobre una zona de la imagen.
  function crearNota(seccion, id, caja) {
    var nota = elemento('div', 'panel nota-pista', null, seccion);
    nota.id = id;
    nota.setAttribute('role', 'status');
    colocar(nota, caja);
    return nota;
  }
  function crearBotonZona(seccion, id, etiqueta, caja, trazado) {
    var boton = elemento('button', 'zona-pulsable', null, seccion);
    boton.id = id;
    boton.type = 'button';
    boton.setAttribute('aria-label', etiqueta);
    colocar(boton, caja);
    escena.contorno(boton, trazado);
    return boton;
  }
  function escribirNota(nota, texto, primeraVez) {
    nota.textContent = '';
    elemento('span', '', texto, nota);
    if (primeraVez) elemento('span', 'nota-mana', '+1 de maná', nota);
  }

  // Investiga un objeto en la lógica (maná y ventana), refresca el panel de maná y escribe su pista en la nota.
  function investigar(id, nota, texto) {
    var resultado = Sello.partida.investigar(partida, id);
    juego.dibujarSello();
    escribirNota(nota, texto !== undefined ? texto : Sello.pistas.texto(id, partida.pistas), resultado.primeraVez);
    return resultado;
  }

  // Escritorio: tabla de runas y frases vagas del manual, dos libros pulsables y la nota.
  var escritorio = crearSeccion('escritorio');
  var tablaRunas = elemento('ul', 'tabla-runas', null, escritorio);
  tablaRunas.id = 'tablaRunas';
  colocar(tablaRunas, [307, 211, 200, 290], '1.038,0.268,-0.453,0.909,0,0');
  Sello.RUNAS.forEach(function (runa, k) {
    var fila = elemento('li', '', null, tablaRunas);
    fila.setAttribute('aria-label', 'La runa ' + runa + ' vale ' + k);
    fila.appendChild(Sello.ui.runaSvg(k));
    elemento('span', '', '= ' + k, fila).setAttribute('aria-hidden', 'true');
  });
  var frases = elemento('ul', 'frases-manual', null, escritorio);
  frases.id = 'frasesManual';
  colocar(frases, [588, 278, 200, 310], '1.135,0.305,-0.335,0.887,0,0');
  FRASES_MANUAL.forEach(function (frase) { elemento('li', '', frase, frases); });
  var notaEscritorio = crearNota(escritorio, 'notaEscritorio', [24, 648, 448, 96]);
  crearBotonZona(escritorio, 'libroA', 'Leer el libro marrón de arriba', [968, 200, 372, 328],
    'M975,250 L1000,240 L1050,230 L1125,205 L1177,197 L1200,217 L1210,235 L1250,290 L1300,355 L1342,395 L1334,452 L1325,455 L1200,515 L1125,535 L1115,520 L1095,490 L1050,450 L985,400 L967,315 L967,270 Z')
    .addEventListener('click', function () { investigar('libroA', notaEscritorio); });
  crearBotonZona(escritorio, 'libroB', 'Leer el libro verde de debajo', [944, 532, 376, 92],
    'M947,325 L967,316 L985,400 L1050,450 L1095,490 L1115,520 L1125,535 L1200,515 L1325,455 L1325,490 L1317,530 L1315,540 L1250,585 L1150,610 L1085,622 L1072,610 L1065,560 L1030,495 L965,420 L944,345 Z')
    .addEventListener('click', function () { investigar('libroB', notaEscritorio); });

  // Estantería: reloj de arena pulsable y la nota; los frascos se dibujan en el SVG de la vista.
  var estanteria = crearSeccion('estanteria');
  var notaEstanteria = crearNota(estanteria, 'notaEstanteria', [1176, 296, 176, 176]);
  crearBotonZona(estanteria, 'relojEstanteria', 'Reloj de arena', [936, 288, 108, 184],
    'M942,292 H1038 V304 L1022,308 V444 L1038,452 V466 Q990,474 942,466 V452 L950,444 V308 L942,304 Z')
    .addEventListener('click', function () { investigar('reloj', notaEstanteria); });

  // Cuadro: la ventana de la torre libera el anillo 2 (lo hace Sello.partida.investigar).
  var cuadro = crearSeccion('cuadro');
  var notaCuadro = crearNota(cuadro, 'notaCuadro', [1008, 320, 336, 128]);
  var liberadoAqui = false; // true si se pulsó la ventana en esta apertura: al salir el foco va al anillo 2
  var ventana = crearBotonZona(cuadro, 'ventanaTorre', 'Ventana de la torre', [735, 348, 48, 56],
    'M747,390 V372 Q747,362 754,362 Q761,362 761,372 V390 Z');
  ventana.addEventListener('click', function () {
    investigar('ventana', notaCuadro, 'La ventana de la torre se ilumina: un anillo sellado se libera.');
    ventana.classList.add('liberada');
    liberadoAqui = true;
  });

  // Frascos de la balda media: el frasco con marcas 0-9 tiene el líquido en el nivel de la pista; los demás son de adorno.
  function dibujarFrascos() {
    var BASE_Y = 454, ALTO = 176, ANCHO = 72;
    function frasco(x, nivelFijo, conMarcas) {
      var grupo = crear('g', { 'class': 'frasco' }, capaSvg);
      var arriba = BASE_Y - ALTO;
      var paso = 17;
      var yMarca = function (i) { return BASE_Y - 14 - i * paso; };
      var yLiquido = conMarcas ? yMarca(nivelFijo) : BASE_Y - 12 - nivelFijo;
      // El líquido va debajo de la imagen: se ve a través del cristal, entre sus bordes (el vidrio ocupa x+7,5 a x+64,5).
      crear('rect', { 'class': 'liquido', x: x + 30, y: yLiquido, width: 22, height: BASE_Y - 12 - yLiquido }, grupo);
      crear('image', {
        'class': 'vidrio', href: 'img/frasco-graduado.webp', 'aria-hidden': 'true',
        x: x, y: arriba, width: ANCHO, height: ALTO, preserveAspectRatio: 'xMidYMax meet'
      }, grupo);
      if (conMarcas) {
        for (var i = 0; i < 10; i++) {
          crear('line', { 'class': 'marca', x1: x + 6, x2: x + 26, y1: yMarca(i), y2: yMarca(i) }, grupo);
          var numero = crear('text', { 'class': 'numero-marca', x: x + 1, y: yMarca(i), 'text-anchor': 'end', 'dominant-baseline': 'central' }, grupo);
          numero.textContent = i;
        }
      }
      return grupo;
    }
    var principal = frasco(500, partida.pistas.pocimas, true);
    principal.setAttribute('role', 'img');
    principal.setAttribute('aria-label', 'Frasco con marcas del 0 al 9');
    // Adornos de la balda, sin marcas: imágenes con la base en BASE_Y (la caja conserva la proporción).
    function adorno(letra, x, ancho, alto) {
      crear('image', {
        'class': 'frasco-adorno', href: 'img/frasco-adorno-' + letra + '.webp', 'aria-hidden': 'true',
        x: x, y: BASE_Y - alto, width: ancho, height: alto, preserveAspectRatio: 'xMidYMax meet'
      }, capaSvg);
    }
    adorno('a', 140, 44, 176); adorno('b', 230, 89, 132); adorno('d', 360, 73, 110); adorno('c', 690, 83, 150);
  }

  // Estrellas del cielo del cuadro: tantas como marque la pista.
  function dibujarEstrellas() {
    var grupo = crear('g', { 'class': 'estrellas', role: 'img', 'aria-label': partida.pistas.cuadro + ' estrellas' }, capaSvg);
    HUECOS_ESTRELLAS.slice(0, partida.pistas.cuadro).forEach(function (hueco) {
      var puntos = [];
      for (var i = 0; i < 10; i++) {
        var radio = i % 2 === 0 ? 11 : 4.5;
        var angulo = -Math.PI / 2 + i * Math.PI / 5;
        puntos.push((hueco[0] + radio * Math.cos(angulo)).toFixed(1) + ',' + (hueco[1] + radio * Math.sin(angulo)).toFixed(1));
      }
      crear('polygon', { 'class': 'estrella', points: puntos.join(' ') }, grupo);
    });
  }

  // Prepara el contenido de cada vista cada vez que se abre.
  function preparar(clave) {
    capaSvg.textContent = '';
    if (clave === 'escritorio') {
      investigar('manual', notaEscritorio, 'Pulsa un libro de la pila para leerlo.');
    } else if (clave === 'estanteria') {
      dibujarFrascos();
      investigar('pocimas', notaEstanteria);
    } else {
      dibujarEstrellas();
      var resultado = Sello.partida.investigar(partida, 'cuadro');
      juego.dibujarSello();
      escribirNota(notaCuadro, Sello.pistas.texto('cuadro', partida.pistas), resultado.primeraVez);
      ventana.classList.toggle('liberada', partida.selladoLiberado);
    }
  }

  // Transición de cámara: las clases de #lienzo y de la vista dirigen las transiciones del CSS; no se atienden clics mientras dura.
  var ocupado = false;
  var abierta = null; // { vista, boton }

  function abrir(zona, boton) {
    if (ocupado || abierta) return;
    ocupado = true;
    abierta = { vista: zona.vista, boton: boton };
    escena.ocultarAviso();
    fondo.src = 'img/' + zona.vista + '.webp';
    vista.setAttribute('aria-label', TITULOS[zona.vista]);
    Object.keys(secciones).forEach(function (clave) { secciones[clave].hidden = clave !== zona.vista; });
    preparar(zona.vista);
    escena.lienzo.style.setProperty('--cam-x', zona.cx + '%');
    escena.lienzo.style.setProperty('--cam-y', zona.cy + '%');
    escena.lienzo.style.setProperty('--cam-zoom', zona.zoom);
    vista.hidden = false;
    void vista.offsetWidth;
    Sello.ui.bloquearFondo(vista, true);
    escena.lienzo.classList.add('camara');
    vista.classList.add('visible');
    botonCerrar.focus();
    setTimeout(function () { ocupado = false; }, MS_ENTRAR);
  }

  function cerrar() {
    if (ocupado || !abierta) return;
    ocupado = true;
    escena.lienzo.classList.remove('camara');
    vista.classList.remove('visible');
    var boton = abierta.boton;
    setTimeout(function () {
      vista.hidden = true;
      Sello.ui.bloquearFondo(vista, false);
      abierta = null;
      ocupado = false;
      // Anillo 2 liberado desde la ventana: las flechas lo giran solo con foco (en la vista está inerte).
      var anillo2 = document.getElementById('anillo2');
      if (liberadoAqui && anillo2) anillo2.focus(); else boton.focus();
      liberadoAqui = false;
    }, MS_SALIR);
  }

  botonCerrar.addEventListener('click', cerrar);
  document.addEventListener('keydown', function (evento) {
    if (evento.key === 'Escape' && abierta) cerrar();
  });

  Sello.vistas = { abrir: abrir, cerrar: cerrar, botonesZona: botonesZona };
})();
