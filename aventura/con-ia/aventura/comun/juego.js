/* Motor común de La Mansión del Conde Vladislav (Versión IA).
   Se carga al final del body de cada página, ANTES del script propio de la escena:
   <script src="comun/juego.js"></script>
   Estado en la URL (?e=ficha.ficha...) porque con doble clic localStorage no se comparte entre páginas. */
(function () {
  "use strict";

  /* ---------- Datos fijos ---------- */

  // Objetos del inventario (el icono es img/obj-<ficha>.webp junto a las demás imágenes)
  const OBJETOS = {
    estaca: { nombre: "Estaca", descripcion: "Espino blanco afilado. Sirve para el corazón del Conde." },
    crucifijo: { nombre: "Crucifijo", descripcion: "Abre la puerta de la cruz y te da una vida extra en la huida." },
    llave: { nombre: "Llave", descripcion: "Abre los grilletes de Elena." }
  };

  // Notas automáticas del bloc, en tono de diario del viajero
  const NOTAS = {
    "nota-lapida": { texto: "Una lápida apartada: «Aquí yace Vladislav Drakovic (1431-1476). Su sombra solo cede ante el alba y el espino.»", origen: "04 Cementerio" },
    "nota-acertijo": { texto: "El pergamino pregunta: «Cuanto más grande soy, menos me ves. ¿Qué soy?»", origen: "05 Biblioteca" },
    "nota-retratos": { texto: "Tres retratos, tres espejos. La dama se refleja; el caballero no tiene reflejo alguno.", origen: "08 Galería" },
    "nota-sello": { texto: "El sello de plata de su ataúd dice: «Di mi nombre si tienes el valor.» Solo tengo tres intentos.", origen: "19 Cripta" }
  };

  const CLAVE_NOTAS_LIBRES = "vladislav-notas-libres";
  const CLAVE_FINALES = "vladislav-finales";
  const RETRASO_SALIDA = 350;      // ms de niebla antes de navegar
  const DURACION_AVISO = 3000;     // ms que se ve "Has cogido: ..."
  const MAX_CASCADA = 6;           // elementos que entran en cascada
  const FICHA_VALIDA = /^[a-z0-9-]+$/;

  // Rutas relativas al propio script, así valen desde index.html y desde aventura/
  const rutaScript = document.currentScript ? document.currentScript.src : location.href;
  const direccionPortada = new URL("../../index.html", rutaScript).href;
  const reducirMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Estado (lista de fichas) ---------- */

  let fichas = leerFichasDeLaUrl();
  let navegando = false;

  function leerFichasDeLaUrl() {
    const parametro = new URLSearchParams(location.search).get("e");
    if (!parametro) return [];
    return parametro.split(".").filter(function (ficha, posicion, lista) {
      return FICHA_VALIDA.test(ficha) && lista.indexOf(ficha) === posicion;
    });
  }

  function cadenaEstado() {
    return fichas.length ? "?e=" + fichas.join(".") : "";
  }

  function tiene(ficha) {
    return fichas.indexOf(ficha) !== -1;
  }

  // Añade una ficha; devuelve true si era nueva
  function añadirFicha(ficha) {
    if (!FICHA_VALIDA.test(ficha) || tiene(ficha)) return false;
    fichas.push(ficha);
    guardarEstado();
    return true;
  }

  // Reescribe enlaces y la URL visible cada vez que el estado cambia
  function guardarEstado() {
    reescribirEnlaces();
    try {
      history.replaceState(null, "", location.pathname + cadenaEstado() + location.hash);
    } catch (error) {
      // En algunos navegadores con file:// replaceState falla: los enlaces ya llevan el estado
    }
  }

  /* ---------- Enlaces y navegación ---------- */

  // Solo se tocan rutas relativas a páginas .html (no #, no http, no mailto)
  function esEnlaceInterno(href) {
    if (!href || href.charAt(0) === "#") return false;
    if (/^[a-z][a-z0-9+.-]*:/i.test(href)) return false;
    return href.split("#")[0].split("?")[0].slice(-5) === ".html";
  }

  function hrefConEstado(original) {
    const posicionHash = original.indexOf("#");
    const hash = posicionHash >= 0 ? original.slice(posicionHash) : "";
    const ruta = original.split("#")[0].split("?")[0];
    return ruta + cadenaEstado() + hash;
  }

  function reescribirEnlaces() {
    document.querySelectorAll("a[href], area[href]").forEach(function (enlace) {
      const original = enlace.dataset.hrefOriginal || enlace.getAttribute("href");
      if (!esEnlaceInterno(original)) return;
      enlace.dataset.hrefOriginal = original;
      enlace.setAttribute("href", hrefConEstado(original));
    });
  }

  // Navega a otra página con el estado, tras la niebla de salida
  function irA(destino) {
    if (navegando) return;
    navegando = true;
    const direccion = new URL(destino, location.href);
    direccion.search = cadenaEstado();
    document.body.classList.add("saliendo");
    setTimeout(function () { location.href = direccion.href; }, reducirMovimiento ? 0 : RETRASO_SALIDA);
  }

  // Los clics en enlaces internos pasan por irA para ver la niebla de salida
  function alPulsarEnlace(evento) {
    const enlace = evento.target.closest ? evento.target.closest("a[href], area[href]") : null;
    if (!enlace) return;
    if (enlace.hasAttribute("data-reiniciar")) {
      evento.preventDefault();
      reiniciar();
      return;
    }
    if (!enlace.dataset.hrefOriginal || evento.defaultPrevented || evento.button !== 0) return;
    if (evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey || enlace.target === "_blank") return;
    evento.preventDefault();
    irA(enlace.href);
  }

  /* ---------- API: objetos, notas y finales ---------- */

  function dar(ficha) {
    if (!OBJETOS[ficha] || !añadirFicha(ficha)) return;
    pintarInventario(ficha);
    pintarContador(true);
    destellar(botonInventario);
    mostrarAviso("Has cogido: " + OBJETOS[ficha].nombre);
    efectoSonoro("objeto");
  }

  function anotar(ficha) {
    if (!NOTAS[ficha] || !añadirFicha(ficha)) return;
    pintarBloc(ficha);
    reproducirClase(botonBloc, "parpadea");
    botonBloc.addEventListener("animationend", function quitarParpadeo() {
      botonBloc.classList.remove("parpadea");
      botonBloc.removeEventListener("animationend", quitarParpadeo);
    });
    efectoSonoro("nota");
  }

  function quitar(ficha) {
    const posicion = fichas.indexOf(ficha);
    if (posicion === -1) return;
    fichas.splice(posicion, 1);
    guardarEstado();
    pintarInventario();
    pintarContador(false);
    pintarBloc();
  }

  function leerFinalesGuardados() {
    try {
      const guardados = JSON.parse(localStorage.getItem(CLAVE_FINALES));
      return Array.isArray(guardados) ? guardados : [];
    } catch (error) {
      return [];
    }
  }

  // Devuelve los nombres de los finales vistos (sin el prefijo "fin-"), uniendo URL y localStorage
  function finalesDescubiertos() {
    const nombres = leerFinalesGuardados().filter(function (nombre) { return FICHA_VALIDA.test(nombre); });
    fichas.forEach(function (ficha) {
      if (ficha.indexOf("fin-") === 0 && nombres.indexOf(ficha.slice(4)) === -1) nombres.push(ficha.slice(4));
    });
    return nombres;
  }

  function registrarFinal(nombre) {
    if (!FICHA_VALIDA.test(nombre)) return;
    añadirFicha("fin-" + nombre);
    const guardados = leerFinalesGuardados();
    if (guardados.indexOf(nombre) !== -1) return;
    guardados.push(nombre);
    try {
      localStorage.setItem(CLAVE_FINALES, JSON.stringify(guardados));
    } catch (error) {
      // Sin localStorage el final sigue contando mientras viaje en la URL
    }
  }

  // Notas libres: window.name sobrevive a la navegación en file:// (localStorage no se comparte
  // entre páginas en Firefox). Se guarda como JSON con un prefijo para no pisar otros usos de name.
  const PREFIJO_NOTAS_NAME = "vladislav-notas:";

  function leerNotasLibres() {
    if (window.name.indexOf(PREFIJO_NOTAS_NAME) === 0) {
      try {
        return JSON.parse(window.name.slice(PREFIJO_NOTAS_NAME.length));
      } catch (error) {
        // name corrupto: se prueba con localStorage
      }
    }
    try {
      return localStorage.getItem(CLAVE_NOTAS_LIBRES) || "";
    } catch (error) {
      return "";
    }
  }

  function guardarNotasLibres(texto) {
    window.name = PREFIJO_NOTAS_NAME + JSON.stringify(texto);
    try {
      localStorage.setItem(CLAVE_NOTAS_LIBRES, texto);
    } catch (error) {
      // Sin localStorage quedan solo en window.name
    }
  }

  // Vuelve a la portada conservando solo los finales descubiertos
  function reiniciar() {
    fichas = fichas.filter(function (ficha) { return ficha.indexOf("fin-") === 0; });
    window.name = "";
    try {
      localStorage.removeItem(CLAVE_NOTAS_LIBRES);
    } catch (error) {
      // Nada que borrar si no hay almacenamiento
    }
    irA(direccionPortada);
  }

  /* ---------- Utilidades de interfaz ---------- */

  function crear(etiqueta, clase, texto) {
    const elemento = document.createElement(etiqueta);
    if (clase) elemento.className = clase;
    if (texto) elemento.textContent = texto;
    return elemento;
  }

  // Reinicia una animación CSS: quita la clase, fuerza el reflujo y la vuelve a poner
  function reproducirClase(elemento, clase) {
    elemento.classList.remove(clase);
    void elemento.offsetWidth;
    elemento.classList.add(clase);
  }

  function destellar(elemento) {
    reproducirClase(elemento, "destello");
  }

  let temporizadorAviso = null;
  function mostrarAviso(texto) {
    avisoObjeto.textContent = texto;
    avisoObjeto.classList.add("visible");
    clearTimeout(temporizadorAviso);
    temporizadorAviso = setTimeout(function () { avisoObjeto.classList.remove("visible"); }, DURACION_AVISO);
  }

  /* ---------- Barra fija, inventario y bloc ---------- */

  let botonInventario, botonBloc, botonSonido, botonReiniciar;
  let contadorObjetos, avisoObjeto;
  let panelInventario, panelBloc, rejillaInventario, textoVacioInventario, descripcionObjeto;
  let listaNotasAutomaticas, campoNotasLibres;

  function crearBoton(texto, identificador) {
    const boton = crear("button", "boton-barra", texto);
    boton.type = "button";
    boton.id = identificador;
    return boton;
  }

  function construirBarra() {
    const barra = crear("nav", "barra-juego");
    barra.setAttribute("aria-label", "Menú del juego");
    const contenido = crear("div", "barra-contenido");

    botonInventario = crearBoton("Inventario ", "boton-inventario");
    contadorObjetos = crear("span", "contador-objetos");
    botonInventario.appendChild(contadorObjetos);
    botonBloc = crearBoton("Bloc de notas", "boton-bloc");
    botonSonido = crearBoton("", "boton-sonido");
    botonReiniciar = crearBoton("Reiniciar", "boton-reiniciar");

    botonInventario.setAttribute("aria-controls", "panel-inventario");
    botonInventario.setAttribute("aria-expanded", "false");
    botonBloc.setAttribute("aria-controls", "panel-bloc");
    botonBloc.setAttribute("aria-expanded", "false");

    [botonInventario, botonBloc, botonSonido, botonReiniciar].forEach(function (boton) { contenido.appendChild(boton); });
    barra.appendChild(contenido);
    document.body.prepend(barra);

    botonInventario.addEventListener("click", function () { alternarPanel(panelInventario, botonInventario); });
    botonBloc.addEventListener("click", function () { alternarPanel(panelBloc, botonBloc); });
    botonSonido.addEventListener("click", alternarSonido);
    botonReiniciar.addEventListener("click", function () {
      if (window.confirm("Esto borra tu partida. ¿Seguro?")) reiniciar();
    });
  }

  function construirPaneles() {
    // Inventario: rejilla fija con los 3 objetos y descripción debajo
    panelInventario = crear("section", "panel");
    panelInventario.id = "panel-inventario";
    panelInventario.setAttribute("aria-labelledby", "titulo-inventario");
    const tituloInventario = crear("h2", "", "Inventario");
    tituloInventario.id = "titulo-inventario";
    rejillaInventario = crear("div", "rejilla");
    textoVacioInventario = crear("p", "nota", "Aún no llevas nada. Explora la mansión.");
    descripcionObjeto = crear("p", "descripcion");
    descripcionObjeto.hidden = true;
    descripcionObjeto.setAttribute("aria-live", "polite");
    [tituloInventario, rejillaInventario, textoVacioInventario, descripcionObjeto].forEach(function (parte) { panelInventario.appendChild(parte); });

    // Bloc: notas automáticas y zona libre guardada al escribir
    panelBloc = crear("section", "panel panel-bloc");
    panelBloc.id = "panel-bloc";
    panelBloc.setAttribute("aria-labelledby", "titulo-bloc");
    const tituloBloc = crear("h2", "", "Bloc de notas");
    tituloBloc.id = "titulo-bloc";
    listaNotasAutomaticas = crear("div", "notas-automaticas");
    const etiquetaNotas = crear("label", "", "Tus notas");
    etiquetaNotas.setAttribute("for", "notas-libres");
    campoNotasLibres = crear("textarea");
    campoNotasLibres.id = "notas-libres";
    campoNotasLibres.rows = 8;
    campoNotasLibres.value = leerNotasLibres();
    campoNotasLibres.addEventListener("input", function () {
      guardarNotasLibres(campoNotasLibres.value);
    });
    [tituloBloc, listaNotasAutomaticas, etiquetaNotas, campoNotasLibres].forEach(function (parte) { panelBloc.appendChild(parte); });

    avisoObjeto = crear("div", "aviso");
    avisoObjeto.setAttribute("role", "status");

    document.body.appendChild(panelInventario);
    document.body.appendChild(panelBloc);
    document.body.appendChild(avisoObjeto);
  }

  function pintarContador(rebotar) {
    const total = Object.keys(OBJETOS).filter(tiene).length;
    contadorObjetos.textContent = total;
    textoVacioInventario.hidden = total > 0;
    if (rebotar) reproducirClase(contadorObjetos, "sube");
  }

  function mostrarDescripcion(ficha) {
    const objeto = OBJETOS[ficha];
    descripcionObjeto.textContent = "";
    descripcionObjeto.appendChild(crear("b", "", objeto.nombre));
    descripcionObjeto.appendChild(document.createElement("br"));
    descripcionObjeto.appendChild(document.createTextNode(tiene(ficha) ? objeto.descripcion : "Aún no lo has encontrado."));
    descripcionObjeto.hidden = false;
  }

  function ocultarDescripcion() {
    descripcionObjeto.hidden = true;
  }

  // Dibuja las 3 casillas; la de fichaNueva entra con destello
  function pintarInventario(fichaNueva) {
    rejillaInventario.textContent = "";
    Object.keys(OBJETOS).forEach(function (ficha) {
      const objeto = OBJETOS[ficha];
      const conseguido = tiene(ficha);
      const casilla = crear("button", "casilla" + (conseguido ? "" : " vacia"));
      casilla.type = "button";
      casilla.setAttribute("aria-label", objeto.nombre + (conseguido ? "" : ", sin conseguir"));
      const icono = document.createElement("img");
      icono.alt = "";
      icono.src = new URL("../img/obj-" + ficha + ".webp", rutaScript).href;
      // Si la imagen no carga, un recuadro con el nombre
      icono.addEventListener("error", function () { icono.replaceWith(document.createTextNode(objeto.nombre)); });
      casilla.appendChild(icono);
      ["mouseenter", "focus"].forEach(function (nombreEvento) {
        casilla.addEventListener(nombreEvento, function () { mostrarDescripcion(ficha); });
      });
      ["mouseleave", "blur"].forEach(function (nombreEvento) { casilla.addEventListener(nombreEvento, ocultarDescripcion); });
      rejillaInventario.appendChild(casilla);
      if (ficha === fichaNueva) destellar(casilla);
    });
    ocultarDescripcion();
  }

  // Dibuja las notas automáticas en el orden en que se consiguieron
  function pintarBloc(fichaNueva) {
    listaNotasAutomaticas.textContent = "";
    const apuntadas = fichas.filter(function (ficha) { return NOTAS[ficha]; });
    if (!apuntadas.length) {
      listaNotasAutomaticas.appendChild(crear("p", "nota", "Las pistas que encuentres se apuntan aquí."));
      return;
    }
    apuntadas.forEach(function (ficha) {
      const nota = crear("p", "nota" + (ficha === fichaNueva ? " nueva" : ""), NOTAS[ficha].texto);
      nota.appendChild(crear("small", "", NOTAS[ficha].origen));
      listaNotasAutomaticas.appendChild(nota);
    });
  }

  /* ---------- Paneles (uno abierto a la vez) ---------- */

  const parejasPanel = [];

  function alternarPanel(panel, boton) {
    const estabaAbierto = panel.classList.contains("abierto");
    cerrarPaneles();
    if (estabaAbierto) return;
    panel.classList.add("abierto");
    boton.classList.add("activo");
    boton.setAttribute("aria-expanded", "true");
  }

  function cerrarPaneles() {
    parejasPanel.forEach(function (pareja) {
      pareja.panel.classList.remove("abierto");
      pareja.boton.classList.remove("activo");
      pareja.boton.setAttribute("aria-expanded", "false");
    });
  }

  // Escape cierra y devuelve el foco al botón del panel abierto
  function alPulsarTecla(evento) {
    if (evento.key !== "Escape") return;
    const abierta = parejasPanel.filter(function (pareja) { return pareja.panel.classList.contains("abierto"); })[0];
    if (!abierta) return;
    cerrarPaneles();
    abierta.boton.focus();
  }

  /* ---------- Sonido con Web Audio (sin archivos) ---------- */

  let contexto = null;
  let salidaMaestra = null;
  let bufferRuido = null;
  let ambienteIniciado = false;
  let cancelacionesFondo = [];
  let salidaFondo = null;
  let salidaEscena = null;
  let detenerSonidoEscena = null;
  let escenaActual = null;

  function pintarBotonSonido() {
    const activo = tiene("snd");
    botonSonido.textContent = activo ? "Sonido: sí" : "Sonido: no";
    botonSonido.setAttribute("aria-pressed", activo ? "true" : "false");
  }

  function crearRuido() {
    const muestras = contexto.sampleRate * 3;
    const buffer = contexto.createBuffer(1, muestras, contexto.sampleRate);
    const datos = buffer.getChannelData(0);
    for (let posicion = 0; posicion < muestras; posicion++) datos[posicion] = Math.random() * 2 - 1;
    return buffer;
  }

  function fuenteDeRuido() {
    const fuente = contexto.createBufferSource();
    fuente.buffer = bufferRuido;
    fuente.loop = true;
    return fuente;
  }

  // Fondo inquietante: drone grave que respira, viento, lluvia lejana y detalles sueltos
  function crearAmbiente() {
    // Drone: dos osciladores desafinados (segunda menor) por un paso bajo que respira (LFO lento)
    const volumenDrone = contexto.createGain();
    volumenDrone.gain.value = .22;
    const filtroDrone = contexto.createBiquadFilter();
    filtroDrone.type = "lowpass";
    filtroDrone.frequency.value = 160;
    filtroDrone.Q.value = 2;
    [55, 58.3].forEach(function (frecuencia) {
      const oscilador = contexto.createOscillator();
      oscilador.type = "sawtooth";
      oscilador.frequency.value = frecuencia;
      oscilador.connect(filtroDrone);
      oscilador.start();
    });
    const respiracion = contexto.createOscillator();
    respiracion.frequency.value = .05;
    const profundidadRespiracion = contexto.createGain();
    profundidadRespiracion.gain.value = 70;
    respiracion.connect(profundidadRespiracion).connect(filtroDrone.frequency);
    respiracion.start();
    filtroDrone.connect(volumenDrone).connect(salidaFondo);

    // Lluvia: apenas un rumor de fondo
    const lluvia = fuenteDeRuido();
    const filtroLluvia = contexto.createBiquadFilter();
    filtroLluvia.type = "bandpass";
    filtroLluvia.frequency.value = 1800;
    filtroLluvia.Q.value = .4;
    const volumenLluvia = contexto.createGain();
    volumenLluvia.gain.value = .04;
    lluvia.connect(filtroLluvia).connect(volumenLluvia).connect(salidaFondo);
    lluvia.start();

    // Viento: ruido grave con volumen que ondula
    const viento = fuenteDeRuido();
    const filtroViento = contexto.createBiquadFilter();
    filtroViento.type = "lowpass";
    filtroViento.frequency.value = 450;
    const volumenViento = contexto.createGain();
    volumenViento.gain.value = .2;
    const ondaViento = contexto.createOscillator();
    ondaViento.frequency.value = .08;
    const profundidadOnda = contexto.createGain();
    profundidadOnda.gain.value = .1;
    ondaViento.connect(profundidadOnda).connect(volumenViento.gain);
    viento.connect(filtroViento).connect(volumenViento).connect(salidaFondo);
    viento.start();
    ondaViento.start();
  }

  function sonarTrueno() {
    const fuente = contexto.createBufferSource();
    fuente.buffer = bufferRuido;
    const filtro = contexto.createBiquadFilter();
    filtro.type = "lowpass";
    filtro.frequency.value = 160;
    const volumen = contexto.createGain();
    const ahora = contexto.currentTime;
    volumen.gain.setValueAtTime(0, ahora);
    volumen.gain.linearRampToValueAtTime(.7, ahora + .08);
    volumen.gain.exponentialRampToValueAtTime(.001, ahora + 3.5);
    fuente.connect(filtro).connect(volumen).connect(salidaFondo);
    fuente.start(ahora);
    fuente.stop(ahora + 3.6);
  }

  // Detalles sueltos del fondo: crujido de madera, susurro o nota desafinada de caja de música
  function sonarCrujido() {
    const ahora = contexto.currentTime;
    for (let golpe = 0; golpe < 3; golpe++) {
      const inicio = ahora + golpe * (.07 + Math.random() * .12);
      const fuente = contexto.createBufferSource();
      fuente.buffer = bufferRuido;
      const filtro = contexto.createBiquadFilter();
      filtro.type = "bandpass";
      filtro.frequency.value = 250 + Math.random() * 300;
      filtro.Q.value = 6;
      const volumen = contexto.createGain();
      volumen.gain.setValueAtTime(.5, inicio);
      volumen.gain.exponentialRampToValueAtTime(.001, inicio + .09);
      fuente.connect(filtro).connect(volumen).connect(salidaFondo);
      fuente.start(inicio, Math.random() * 2);
      fuente.stop(inicio + .1);
    }
  }

  function sonarSusurro() {
    const fuente = contexto.createBufferSource();
    fuente.buffer = bufferRuido;
    const filtro = contexto.createBiquadFilter();
    filtro.type = "bandpass";
    filtro.frequency.setValueAtTime(1500, contexto.currentTime);
    filtro.frequency.linearRampToValueAtTime(2600, contexto.currentTime + 2);
    filtro.Q.value = 5;
    const volumen = contexto.createGain();
    const ahora = contexto.currentTime;
    volumen.gain.setValueAtTime(0, ahora);
    volumen.gain.linearRampToValueAtTime(.12, ahora + 1);
    volumen.gain.linearRampToValueAtTime(0, ahora + 2.2);
    fuente.connect(filtro).connect(volumen).connect(salidaFondo);
    fuente.start(ahora, Math.random() * 2);
    fuente.stop(ahora + 2.3);
  }

  function sonarCajaDeMusica() {
    const notas = [196, 233, 262, 311];
    const nota = notas[Math.floor(Math.random() * notas.length)];
    const ahora = contexto.currentTime;
    // Dos parciales ligeramente desafinados para que suene gastada
    [nota, nota * 2.01 * 1.02].forEach(function (frecuencia, posicion) {
      const oscilador = contexto.createOscillator();
      oscilador.type = "sine";
      oscilador.frequency.value = frecuencia;
      const volumen = contexto.createGain();
      volumen.gain.setValueAtTime(0, ahora);
      volumen.gain.linearRampToValueAtTime(posicion ? .04 : .1, ahora + .01);
      volumen.gain.exponentialRampToValueAtTime(.001, ahora + 3);
      oscilador.connect(volumen).connect(salidaFondo);
      oscilador.start(ahora);
      oscilador.stop(ahora + 3.1);
    });
  }

  function sonarDetalle() {
    const detalles = [sonarCrujido, sonarSusurro, sonarCajaDeMusica];
    detalles[Math.floor(Math.random() * detalles.length)]();
  }

  // Temporizador que se repite con pausa aleatoria; devuelve una función para cancelarlo
  function repetirAleatorio(minimoMs, maximoMs, accion) {
    let temporizador = null;
    function programar() {
      temporizador = setTimeout(function () {
        if (!tiene("snd")) return;
        accion();
        programar();
      }, minimoMs + Math.random() * (maximoMs - minimoMs));
    }
    programar();
    return function () { clearTimeout(temporizador); };
  }

  // Detalles (15-40 s) y truenos (25-60 s) mientras el sonido esté activo
  function programarFondo() {
    cancelarFondo();
    cancelacionesFondo = [
      repetirAleatorio(15000, 40000, sonarDetalle),
      repetirAleatorio(25000, 60000, sonarTrueno)
    ];
  }

  function cancelarFondo() {
    cancelacionesFondo.forEach(function (cancelar) { cancelar(); });
    cancelacionesFondo = [];
  }

  /* ---------- Sonidos de escena (encima del fondo) ---------- */

  // Un lobo: tres osciladores desafinados + ruido de aire, sube rápido, se sostiene y baja lento
  function sonarLobo(salida, retraso, tonoBase) {
    const inicio = contexto.currentTime + retraso;
    const pico = tonoBase * (1.9 + Math.random() * .3);
    const filtroLejano = contexto.createBiquadFilter();
    filtroLejano.type = "lowpass";
    filtroLejano.frequency.value = 1400;
    const volumen = contexto.createGain();
    volumen.gain.setValueAtTime(0, inicio);
    volumen.gain.linearRampToValueAtTime(.35, inicio + .6);
    volumen.gain.linearRampToValueAtTime(.3, inicio + 2.2);
    volumen.gain.linearRampToValueAtTime(0, inicio + 5.2);
    filtroLejano.connect(volumen).connect(salida);

    // Vibrato leve y tardío: su profundidad empieza en 0 y crece tras el primer segundo
    const vibrato = contexto.createOscillator();
    vibrato.frequency.value = 5.5;
    const profundidadVibrato = contexto.createGain();
    profundidadVibrato.gain.setValueAtTime(0, inicio);
    profundidadVibrato.gain.setValueAtTime(0, inicio + 1);
    profundidadVibrato.gain.linearRampToValueAtTime(7, inicio + 2.5);
    vibrato.connect(profundidadVibrato);
    vibrato.start(inicio);
    vibrato.stop(inicio + 5.3);

    [["sawtooth", 0, .5], ["triangle", 6, .7], ["sawtooth", -7, .3]].forEach(function (voz) {
      const oscilador = contexto.createOscillator();
      oscilador.type = voz[0];
      oscilador.detune.value = voz[1];
      oscilador.frequency.setValueAtTime(tonoBase, inicio);
      oscilador.frequency.exponentialRampToValueAtTime(pico, inicio + 1);
      oscilador.frequency.linearRampToValueAtTime(pico * 1.04, inicio + 2.2);
      oscilador.frequency.exponentialRampToValueAtTime(tonoBase * 1.15, inicio + 5);
      profundidadVibrato.connect(oscilador.frequency);
      const nivel = contexto.createGain();
      nivel.gain.value = voz[2] * .5;
      oscilador.connect(nivel).connect(filtroLejano);
      oscilador.start(inicio);
      oscilador.stop(inicio + 5.3);
    });

    // Aire áspero: ruido en banda 1-2 kHz mezclado muy bajo
    const aire = contexto.createBufferSource();
    aire.buffer = bufferRuido;
    const bandaAire = contexto.createBiquadFilter();
    bandaAire.type = "bandpass";
    bandaAire.frequency.value = 1500;
    bandaAire.Q.value = 1;
    const nivelAire = contexto.createGain();
    nivelAire.gain.value = .12;
    aire.connect(bandaAire).connect(nivelAire).connect(filtroLejano);
    aire.start(inicio, Math.random() * 2);
    aire.stop(inicio + 5.3);
  }

  // A veces aúllan dos lobos con tonos distintos y desfase
  function sonarAullido(salida) {
    sonarLobo(salida, 0, 290 + Math.random() * 40);
    if (Math.random() < .4) sonarLobo(salida, 1 + Math.random() * 1.5, 340 + Math.random() * 50);
  }

  function sonidoLobos(salida) {
    // Primer aullido pronto (para que se note al entrar) y luego esporádicos
    const primero = setTimeout(function () { sonarAullido(salida); }, 2500);
    const cancelar = repetirAleatorio(10000, 25000, function () { sonarAullido(salida); });
    return function () { clearTimeout(primero); cancelar(); };
  }

  // Gota con eco: ping corto que baja de tono y pasa por un delay con realimentación
  function sonarGota(salida, entradaEco) {
    const ahora = contexto.currentTime;
    const oscilador = contexto.createOscillator();
    oscilador.type = "sine";
    const inicio = 900 + Math.random() * 500;
    oscilador.frequency.setValueAtTime(inicio, ahora);
    oscilador.frequency.exponentialRampToValueAtTime(inicio * .5, ahora + .12);
    const volumen = contexto.createGain();
    volumen.gain.setValueAtTime(0, ahora);
    volumen.gain.linearRampToValueAtTime(.15, ahora + .005);
    volumen.gain.exponentialRampToValueAtTime(.001, ahora + .18);
    oscilador.connect(volumen);
    volumen.connect(salida);
    volumen.connect(entradaEco);
    oscilador.start(ahora);
    oscilador.stop(ahora + .2);
  }

  function sonidoGoteo(salida) {
    const eco = contexto.createDelay(1);
    eco.delayTime.value = .35;
    const realimentacion = contexto.createGain();
    realimentacion.gain.value = .45;
    const tonoEco = contexto.createBiquadFilter();
    tonoEco.type = "lowpass";
    tonoEco.frequency.value = 1800;
    eco.connect(tonoEco).connect(realimentacion).connect(eco);
    tonoEco.connect(salida);
    const cancelar = repetirAleatorio(1000, 4000, function () { sonarGota(salida, eco); });
    return function () {
      cancelar();
      eco.disconnect();
      realimentacion.disconnect();
      tonoEco.disconnect();
    };
  }

  // Latido: dos golpes graves por pulso. Reutiliza el ritmo (bpm) y, si se pide, se frena y se apaga
  function sonarGolpeGrave(salida, retraso, fuerza) {
    const inicio = contexto.currentTime + retraso;
    const oscilador = contexto.createOscillator();
    oscilador.type = "sine";
    oscilador.frequency.setValueAtTime(75, inicio);
    oscilador.frequency.exponentialRampToValueAtTime(40, inicio + .15);
    const volumen = contexto.createGain();
    volumen.gain.setValueAtTime(0, inicio);
    volumen.gain.linearRampToValueAtTime(fuerza, inicio + .02);
    volumen.gain.exponentialRampToValueAtTime(.001, inicio + .22);
    oscilador.connect(volumen).connect(salida);
    oscilador.start(inicio);
    oscilador.stop(inicio + .25);
  }

  function crearLatido(pulsosPorMinuto, apagandose) {
    return function (salida) {
      const inicioLatido = Date.now();
      let temporizador = null;
      function latir() {
        const transcurrido = (Date.now() - inicioLatido) / 1000;
        if (apagandose && transcurrido >= 10) return;
        // Al apagarse: el pulso se alarga y la fuerza cae hasta desaparecer a los 10 s
        const restante = apagandose ? Math.max(0, 1 - transcurrido / 10) : 1;
        const duracionPulso = 60 / pulsosPorMinuto * (1 + (1 - restante) * 1.2);
        sonarGolpeGrave(salida, 0, .7 * restante);
        sonarGolpeGrave(salida, .22, .5 * restante);
        temporizador = setTimeout(latir, duracionPulso * 1000);
      }
      latir();
      return function () { clearTimeout(temporizador); };
    };
  }

  // Ruido filtrado con envolvente corta (base de chirridos, graznidos y chisporroteos)
  function soplidoFiltrado(salida, inicio, duracion, tipoFiltro, frecuencia, calidad, volumenPico) {
    const fuente = contexto.createBufferSource();
    fuente.buffer = bufferRuido;
    const filtro = contexto.createBiquadFilter();
    filtro.type = tipoFiltro;
    filtro.frequency.value = frecuencia;
    filtro.Q.value = calidad;
    const volumen = contexto.createGain();
    volumen.gain.setValueAtTime(0, inicio);
    volumen.gain.linearRampToValueAtTime(volumenPico, inicio + Math.min(.01, duracion / 3));
    volumen.gain.exponentialRampToValueAtTime(.001, inicio + duracion);
    fuente.connect(filtro).connect(volumen).connect(salida);
    fuente.start(inicio, Math.random() * 2);
    fuente.stop(inicio + duracion + .02);
  }

  // Chirrido de verja oxidada: diente de sierra con glissando lento, vibrato irregular y ruido metálico
  function sonarChirrido(salida, duracion, fuerza) {
    const inicio = contexto.currentTime;
    const final = inicio + duracion;
    const filtro = contexto.createBiquadFilter();
    filtro.type = "bandpass";
    filtro.frequency.value = 1400;
    filtro.Q.value = 3;
    const volumen = contexto.createGain();
    volumen.gain.setValueAtTime(0, inicio);
    volumen.gain.linearRampToValueAtTime(.3 * fuerza, inicio + .25);
    volumen.gain.linearRampToValueAtTime(.2 * fuerza, inicio + duracion * .7);
    volumen.gain.linearRampToValueAtTime(0, final);
    filtro.connect(volumen).connect(salida);

    const oscilador = contexto.createOscillator();
    oscilador.type = "sawtooth";
    oscilador.frequency.setValueAtTime(420, inicio);
    oscilador.frequency.linearRampToValueAtTime(640, inicio + duracion * .45);
    oscilador.frequency.linearRampToValueAtTime(330, final);
    // Dos vibratos de velocidad distinta y no múltiplos entre sí: el temblor resulta irregular
    [[6.3, 22], [9.7, 14]].forEach(function (vibrato) {
      const lfo = contexto.createOscillator();
      lfo.frequency.value = vibrato[0];
      const profundidad = contexto.createGain();
      profundidad.gain.value = vibrato[1];
      lfo.connect(profundidad).connect(oscilador.frequency);
      lfo.start(inicio);
      lfo.stop(final + .05);
    });
    oscilador.connect(filtro);
    oscilador.start(inicio);
    oscilador.stop(final + .05);

    soplidoFiltrado(salida, inicio, duracion, "bandpass", 3200, 2, .12 * fuerza);
  }

  function sonidoVerja(salida) {
    sonarChirrido(salida, 2, 1);
    const segundo = setTimeout(function () {
      if (tiene("snd")) sonarChirrido(salida, 1.4, .55);
    }, 8000 + Math.random() * 7000);
    return function () { clearTimeout(segundo); };
  }

  // Campana lejana: parciales sine inarmónicos, ataque suave y decaimiento largo
  function sonarCampana(salida) {
    const inicio = contexto.currentTime;
    const base = 105 + Math.random() * 10;
    [[1, .5, 7], [2, .35, 5.5], [2.4, .25, 4.5], [3.02, .2, 3.5], [4.07, .12, 2.5], [5.43, .07, 1.8]].forEach(function (parcial) {
      const oscilador = contexto.createOscillator();
      oscilador.type = "sine";
      oscilador.frequency.value = base * parcial[0];
      const volumen = contexto.createGain();
      volumen.gain.setValueAtTime(0, inicio);
      volumen.gain.linearRampToValueAtTime(parcial[1], inicio + .02);
      volumen.gain.exponentialRampToValueAtTime(.001, inicio + parcial[2]);
      oscilador.connect(volumen).connect(salida);
      oscilador.start(inicio);
      oscilador.stop(inicio + parcial[2] + .1);
    });
  }

  // Graznido: oscilador cuadrado que baja de tono + ruido, ambos por dos filtros formantes
  function sonarGraznido(salida, retraso) {
    const inicio = contexto.currentTime + retraso;
    const duracion = .28;
    const oscilador = contexto.createOscillator();
    oscilador.type = "square";
    oscilador.frequency.setValueAtTime(420 + Math.random() * 80, inicio);
    oscilador.frequency.exponentialRampToValueAtTime(260, inicio + duracion);
    const volumen = contexto.createGain();
    volumen.gain.setValueAtTime(0, inicio);
    volumen.gain.linearRampToValueAtTime(.22, inicio + .03);
    volumen.gain.exponentialRampToValueAtTime(.001, inicio + duracion);
    [800, 1900].forEach(function (formante) {
      const filtro = contexto.createBiquadFilter();
      filtro.type = "bandpass";
      filtro.frequency.value = formante;
      filtro.Q.value = 4;
      oscilador.connect(filtro).connect(volumen);
    });
    volumen.connect(salida);
    oscilador.start(inicio);
    oscilador.stop(inicio + duracion + .02);
    soplidoFiltrado(salida, inicio, duracion, "bandpass", 1300, 2, .18);
  }

  function sonarCuervo(salida) {
    const graznidos = 2 + Math.floor(Math.random() * 2);
    for (let numero = 0; numero < graznidos; numero++) sonarGraznido(salida, numero * (.42 + Math.random() * .15));
  }

  function sonidoCampana(salida) {
    const primera = setTimeout(function () { sonarCampana(salida); }, 1500);
    const cancelarCampana = repetirAleatorio(12000, 25000, function () { sonarCampana(salida); });
    const cancelarCuervo = repetirAleatorio(15000, 35000, function () { sonarCuervo(salida); });
    return function () { clearTimeout(primera); cancelarCampana(); cancelarCuervo(); };
  }

  // Fuego: crepitar grave continuo (ruido por paso bajo con oleaje lento) + ráfagas de chasquidos
  function sonarChasquido(salida, retraso) {
    soplidoFiltrado(salida, contexto.currentTime + retraso, .015 + Math.random() * .03, "bandpass",
      1800 + Math.random() * 4000, 1.5, .3 + Math.random() * .5);
  }

  function sonidoFuego(salida) {
    const crepitar = fuenteDeRuido();
    const pasoBajo = contexto.createBiquadFilter();
    pasoBajo.type = "lowpass";
    pasoBajo.frequency.value = 260;
    const nivel = contexto.createGain();
    nivel.gain.value = .22;
    const oleaje = contexto.createOscillator();
    oleaje.frequency.value = .35;
    const profundidadOleaje = contexto.createGain();
    profundidadOleaje.gain.value = .08;
    oleaje.connect(profundidadOleaje).connect(nivel.gain);
    crepitar.connect(pasoBajo).connect(nivel).connect(salida);
    crepitar.start();
    oleaje.start();
    const cancelarRafagas = repetirAleatorio(600, 2200, function () {
      const chasquidos = 3 + Math.floor(Math.random() * 6);
      for (let numero = 0; numero < chasquidos; numero++) sonarChasquido(salida, Math.random() * .5);
    });
    return function () {
      cancelarRafagas();
      crepitar.stop();
      oleaje.stop();
    };
  }

  // Órgano: acorde menor grave (fundamental, tercera menor, quinta) que entra y sale despacio
  const FUNDAMENTALES_ORGANO = [55, 43.65, 49, 58.27];
  function sonarAcordeOrgano(salida, fundamental, registro) {
    const inicio = contexto.currentTime;
    const duracion = 13;
    const filtro = contexto.createBiquadFilter();
    filtro.type = "lowpass";
    filtro.frequency.value = 520;
    const volumen = contexto.createGain();
    volumen.gain.setValueAtTime(0, inicio);
    volumen.gain.linearRampToValueAtTime(.3, inicio + 3.5);
    volumen.gain.setValueAtTime(.3, inicio + duracion - 3.5);
    volumen.gain.linearRampToValueAtTime(0, inicio + duracion);
    filtro.connect(volumen).connect(salida);
    const osciladores = [];
    [[1, "sawtooth"], [1.189, "sawtooth"], [1.498, "triangle"], [2, "triangle"]].forEach(function (voz, posicion) {
      const oscilador = contexto.createOscillator();
      oscilador.type = voz[1];
      oscilador.frequency.value = fundamental * voz[0];
      oscilador.detune.value = (posicion - 1.5) * 4;
      const nivelVoz = contexto.createGain();
      nivelVoz.gain.value = voz[1] === "sawtooth" ? .35 : .5;
      oscilador.connect(nivelVoz).connect(filtro);
      oscilador.start(inicio);
      oscilador.stop(inicio + duracion + .1);
      osciladores.push(oscilador);
    });
    registro.push({ osciladores: osciladores, volumen: volumen, filtro: filtro });
  }

  function sonidoOrgano(salida) {
    const acordesVivos = [];
    let numeroAcorde = 0;
    function cambiarAcorde() {
      sonarAcordeOrgano(salida, FUNDAMENTALES_ORGANO[numeroAcorde % FUNDAMENTALES_ORGANO.length], acordesVivos);
      numeroAcorde++;
    }
    cambiarAcorde();
    const temporizador = setInterval(function () { if (tiene("snd")) cambiarAcorde(); }, 10000);
    return function () {
      clearInterval(temporizador);
      acordesVivos.forEach(function (acorde) {
        acorde.osciladores.forEach(function (oscilador) { try { oscilador.stop(); } catch (error) { /* ya parado */ } });
        acorde.filtro.disconnect();
      });
    };
  }

  /* ---------- Sonidos de los finales ---------- */

  // Envoltorio común: cada sonido de final suena por su propia salida (bus) que se desconecta al parar,
  // y registra sus temporizadores/fuentes para cancelarlos. "retrasar" ejecuta algo tras un tiempo si el sonido sigue activo.
  function sonidoDeFinal(salida, arrancar) {
    const bus = contexto.createGain();
    bus.connect(salida);
    const cancelaciones = [];
    function retrasar(milisegundos, accion) {
      const temporizador = setTimeout(function () { if (tiene("snd")) accion(); }, milisegundos);
      cancelaciones.push(function () { clearTimeout(temporizador); });
    }
    arrancar(bus, retrasar, cancelaciones);
    return function () {
      cancelaciones.forEach(function (cancelar) { cancelar(); });
      bus.disconnect();
    };
  }

  // Burbuja de agua: seno corto que sube de tono rápidamente
  function sonarBurbuja(salida, fuerza, graves) {
    const ahora = contexto.currentTime;
    const base = (graves ? 140 : 300) + Math.random() * (graves ? 160 : 500);
    const oscilador = contexto.createOscillator();
    oscilador.type = "sine";
    oscilador.frequency.setValueAtTime(base, ahora);
    oscilador.frequency.exponentialRampToValueAtTime(base * 2.2, ahora + .08);
    const volumen = contexto.createGain();
    volumen.gain.setValueAtTime(0, ahora);
    volumen.gain.linearRampToValueAtTime(.14 * fuerza, ahora + .01);
    volumen.gain.exponentialRampToValueAtTime(.001, ahora + .1);
    oscilador.connect(volumen).connect(salida);
    oscilador.start(ahora);
    oscilador.stop(ahora + .12);
  }

  // Burbujeo que se espacia y se debilita durante "segundos"; devuelve el cancelador
  function burbujeoQueSeApaga(salida, segundos, graves, ritmoInicialMs) {
    const inicio = Date.now();
    let temporizador = null;
    function burbujear() {
      const restante = 1 - (Date.now() - inicio) / 1000 / segundos;
      if (restante <= 0 || !tiene("snd")) return;
      sonarBurbuja(salida, restante, graves);
      temporizador = setTimeout(burbujear, ritmoInicialMs * (1 + (1 - restante) * 6) * (.5 + Math.random()));
    }
    burbujear();
    return function () { clearTimeout(temporizador); };
  }

  // Mausoleo: golpe de losa, eco largo y después silencio con goteo ocasional
  function sonidoMausoleo(salida) {
    return sonidoDeFinal(salida, function (bus, retrasar, cancelaciones) {
      const eco = contexto.createDelay(1.5);
      eco.delayTime.value = .7;
      const realimentacion = contexto.createGain();
      realimentacion.gain.value = .6;
      const tonoEco = contexto.createBiquadFilter();
      tonoEco.type = "lowpass";
      tonoEco.frequency.value = 700;
      eco.connect(tonoEco).connect(realimentacion).connect(eco);
      tonoEco.connect(bus);
      cancelaciones.push(function () { eco.disconnect(); realimentacion.disconnect(); tonoEco.disconnect(); });

      const ahora = contexto.currentTime;
      const oscilador = contexto.createOscillator();
      oscilador.type = "sine";
      oscilador.frequency.setValueAtTime(70, ahora);
      oscilador.frequency.exponentialRampToValueAtTime(28, ahora + .6);
      const volumen = contexto.createGain();
      volumen.gain.setValueAtTime(0, ahora);
      volumen.gain.linearRampToValueAtTime(.9, ahora + .015);
      volumen.gain.exponentialRampToValueAtTime(.001, ahora + 1.4);
      oscilador.connect(volumen);
      volumen.connect(bus);
      volumen.connect(eco);
      oscilador.start(ahora);
      oscilador.stop(ahora + 1.5);
      // Roce de piedra: ruido grave que acompaña al golpe
      soplidoFiltrado(bus, ahora, .5, "lowpass", 380, .7, .5);
      soplidoFiltrado(eco, ahora, .4, "lowpass", 300, .7, .25);

      // Tras el eco, goteo escaso
      retrasar(9000, function () {
        cancelaciones.push(repetirAleatorio(3500, 9000, function () { sonarGota(bus, eco); }));
      });
    });
  }

  // Foso: caída (glissando + soplido), chapoteo y burbujeo oscuro que se apaga
  function sonidoFoso(salida) {
    return sonidoDeFinal(salida, function (bus, retrasar, cancelaciones) {
      const ahora = contexto.currentTime;
      const oscilador = contexto.createOscillator();
      oscilador.type = "triangle";
      oscilador.frequency.setValueAtTime(900, ahora);
      oscilador.frequency.exponentialRampToValueAtTime(60, ahora + 1.6);
      const volumen = contexto.createGain();
      volumen.gain.setValueAtTime(0, ahora);
      volumen.gain.linearRampToValueAtTime(.25, ahora + .1);
      volumen.gain.linearRampToValueAtTime(.2, ahora + 1.5);
      volumen.gain.linearRampToValueAtTime(0, ahora + 1.7);
      oscilador.connect(volumen).connect(bus);
      oscilador.start(ahora);
      oscilador.stop(ahora + 1.8);
      soplidoFiltrado(bus, ahora, 1.6, "bandpass", 1200, .8, .3);
      // Chapoteo: ruido corto con filtro y un golpe sordo
      retrasar(1700, function () {
        const choque = contexto.currentTime;
        soplidoFiltrado(bus, choque, .6, "lowpass", 1100, 1, .6);
        soplidoFiltrado(bus, choque + .08, .35, "bandpass", 500, 1.5, .35);
        sonarGolpeGrave(bus, 0, .6);
      });
      retrasar(2400, function () {
        cancelaciones.push(burbujeoQueSeApaga(bus, 12, true, 250));
      });
    });
  }

  // Veneno: efervescencia suave que se apaga junto a un latido que se frena
  function sonidoVeneno(salida) {
    return sonidoDeFinal(salida, function (bus, retrasar, cancelaciones) {
      cancelaciones.push(burbujeoQueSeApaga(bus, 10, false, 70));
      const nivelLatido = contexto.createGain();
      nivelLatido.gain.value = .9;
      nivelLatido.connect(bus);
      cancelaciones.push(crearLatido(60, true)(nivelLatido));
    });
  }

  // Amanecer: pájaros suaves y un acorde mayor lento
  function sonarPajaro(salida) {
    const notas = 2 + Math.floor(Math.random() * 3);
    const base = 2600 + Math.random() * 1800;
    for (let numero = 0; numero < notas; numero++) {
      const inicio = contexto.currentTime + numero * (.11 + Math.random() * .05);
      const oscilador = contexto.createOscillator();
      oscilador.type = "sine";
      const subida = Math.random() < .5;
      oscilador.frequency.setValueAtTime(base * (subida ? .8 : 1.2), inicio);
      oscilador.frequency.exponentialRampToValueAtTime(base * (subida ? 1.25 : .75), inicio + .09);
      const volumen = contexto.createGain();
      volumen.gain.setValueAtTime(0, inicio);
      volumen.gain.linearRampToValueAtTime(.05, inicio + .015);
      volumen.gain.exponentialRampToValueAtTime(.001, inicio + .1);
      oscilador.connect(volumen).connect(salida);
      oscilador.start(inicio);
      oscilador.stop(inicio + .12);
    }
  }

  function sonidoAmanecer(salida) {
    return sonidoDeFinal(salida, function (bus, retrasar, cancelaciones) {
      const osciladores = [];
      function sonarAcordeMayor() {
        const inicio = contexto.currentTime;
        const duracion = 16;
        const volumen = contexto.createGain();
        volumen.gain.setValueAtTime(0, inicio);
        volumen.gain.linearRampToValueAtTime(.12, inicio + 5);
        volumen.gain.setValueAtTime(.12, inicio + duracion - 5);
        volumen.gain.linearRampToValueAtTime(0, inicio + duracion);
        volumen.connect(bus);
        [261.63, 329.63, 392, 523.25].forEach(function (frecuencia, posicion) {
          const oscilador = contexto.createOscillator();
          oscilador.type = "sine";
          oscilador.frequency.value = frecuencia;
          oscilador.detune.value = (posicion - 1.5) * 3;
          oscilador.connect(volumen);
          oscilador.start(inicio);
          oscilador.stop(inicio + duracion + .1);
          osciladores.push(oscilador);
        });
      }
      sonarAcordeMayor();
      const intervalo = setInterval(function () { if (tiene("snd")) sonarAcordeMayor(); }, 12000);
      cancelaciones.push(function () {
        clearInterval(intervalo);
        osciladores.forEach(function (oscilador) { try { oscilador.stop(); } catch (error) { /* ya parado */ } });
      });
      retrasar(1200, function () { sonarPajaro(bus); });
      cancelaciones.push(repetirAleatorio(700, 2800, function () { sonarPajaro(bus); }));
    });
  }

  // Galope que se aleja: tres cascos por ciclo (ritmo ternario) con volumen decreciente en ~10 s, más viento
  function sonarCasco(salida, retraso, fuerza, cierre) {
    const inicio = contexto.currentTime + retraso;
    soplidoFiltrado(salida, inicio, .09, "lowpass", 260 + 320 * cierre, 1.2, .9 * fuerza);
    const oscilador = contexto.createOscillator();
    oscilador.type = "sine";
    oscilador.frequency.setValueAtTime(130, inicio);
    oscilador.frequency.exponentialRampToValueAtTime(70, inicio + .08);
    const volumen = contexto.createGain();
    volumen.gain.setValueAtTime(0, inicio);
    volumen.gain.linearRampToValueAtTime(.5 * fuerza, inicio + .008);
    volumen.gain.exponentialRampToValueAtTime(.001, inicio + .1);
    oscilador.connect(volumen).connect(salida);
    oscilador.start(inicio);
    oscilador.stop(inicio + .12);
  }

  function sonidoGalope(salida) {
    return sonidoDeFinal(salida, function (bus, retrasar, cancelaciones) {
      const viento = fuenteDeRuido();
      const filtroViento = contexto.createBiquadFilter();
      filtroViento.type = "bandpass";
      filtroViento.frequency.value = 420;
      filtroViento.Q.value = .6;
      const nivelViento = contexto.createGain();
      nivelViento.gain.value = .12;
      const oleaje = contexto.createOscillator();
      oleaje.frequency.value = .2;
      const profundidadOleaje = contexto.createGain();
      profundidadOleaje.gain.value = .06;
      oleaje.connect(profundidadOleaje).connect(nivelViento.gain);
      viento.connect(filtroViento).connect(nivelViento).connect(bus);
      viento.start();
      oleaje.start();
      cancelaciones.push(function () { viento.stop(); oleaje.stop(); });

      const inicio = Date.now();
      let temporizador = null;
      function galopar() {
        const restante = 1 - (Date.now() - inicio) / 10000;
        if (restante <= 0 || !tiene("snd")) return;
        const fuerza = restante * restante;
        const cierre = 1 - restante;
        sonarCasco(bus, 0, fuerza, cierre);
        sonarCasco(bus, .13, fuerza * .8, cierre);
        sonarCasco(bus, .26, fuerza * .9, cierre);
        temporizador = setTimeout(galopar, 520 + cierre * 120);
      }
      galopar();
      cancelaciones.push(function () { clearTimeout(temporizador); });
    });
  }

  // Estaca: golpe seco de madera, suspiro largo con paso bajo descendente, campana limpia y calma
  function sonidoEstaca(salida) {
    return sonidoDeFinal(salida, function (bus, retrasar) {
      const ahora = contexto.currentTime;
      const oscilador = contexto.createOscillator();
      oscilador.type = "sine";
      oscilador.frequency.setValueAtTime(220, ahora);
      oscilador.frequency.exponentialRampToValueAtTime(90, ahora + .08);
      const volumen = contexto.createGain();
      volumen.gain.setValueAtTime(0, ahora);
      volumen.gain.linearRampToValueAtTime(.8, ahora + .005);
      volumen.gain.exponentialRampToValueAtTime(.001, ahora + .18);
      oscilador.connect(volumen).connect(bus);
      oscilador.start(ahora);
      oscilador.stop(ahora + .2);
      soplidoFiltrado(bus, ahora, .08, "bandpass", 1100, 1.5, .7);

      // Suspiro: ruido con paso bajo que baja de 2200 a 150 Hz
      retrasar(900, function () {
        const inicio = contexto.currentTime;
        const duracion = 4;
        const fuente = fuenteDeRuido();
        const filtro = contexto.createBiquadFilter();
        filtro.type = "lowpass";
        filtro.frequency.setValueAtTime(2200, inicio);
        filtro.frequency.exponentialRampToValueAtTime(150, inicio + duracion);
        const nivel = contexto.createGain();
        nivel.gain.setValueAtTime(0, inicio);
        nivel.gain.linearRampToValueAtTime(.35, inicio + .6);
        nivel.gain.linearRampToValueAtTime(0, inicio + duracion);
        fuente.connect(filtro).connect(nivel).connect(bus);
        fuente.start(inicio);
        fuente.stop(inicio + duracion + .05);
      });
      retrasar(5500, function () { sonarCampana(bus); });
    });
  }

  // Catálogo: nombre usado en <body data-sonido="..."> → función que arranca el sonido.
  // Cada función recibe la salida de escena y devuelve una función que lo detiene.
  const SONIDOS_ESCENA = {
    "lobos": sonidoLobos,
    "goteo": sonidoGoteo,
    "latido-rapido": crearLatido(140, false),
    "latido-lento": crearLatido(60, false),
    "latido-apagandose": crearLatido(60, true),
    "verja": sonidoVerja,
    "campana": sonidoCampana,
    "fuego": sonidoFuego,
    "organo": sonidoOrgano,
    "mausoleo": sonidoMausoleo,
    "foso": sonidoFoso,
    "veneno": sonidoVeneno,
    "amanecer": sonidoAmanecer,
    "galope": sonidoGalope,
    "estaca": sonidoEstaca
  };

  function arrancarEscena(nombre) {
    detenerEscena();
    const sonido = SONIDOS_ESCENA[nombre];
    if (!sonido || !contexto) return;
    salidaEscena = contexto.createGain();
    salidaEscena.gain.value = 1.6;
    salidaEscena.connect(salidaMaestra);
    detenerSonidoEscena = sonido(salidaEscena) || function () {};
    escenaActual = nombre;
  }

  // Cancela temporizadores y desconecta la salida; los nodos sueltos terminan solos
  function detenerEscena() {
    if (detenerSonidoEscena) detenerSonidoEscena();
    detenerSonidoEscena = null;
    if (salidaEscena) salidaEscena.disconnect();
    salidaEscena = null;
    escenaActual = null;
  }

  // Crea el AudioContext solo cuando hay un gesto del usuario y el sonido está activado
  function iniciarSonido() {
    if (!tiene("snd")) return;
    if (!contexto) {
      const ConstructorAudio = window.AudioContext || window.webkitAudioContext;
      if (!ConstructorAudio) return;
      contexto = new ConstructorAudio();
      salidaMaestra = contexto.createGain();
      salidaMaestra.gain.value = 0;
      salidaMaestra.connect(contexto.destination);
      // El fondo pasa por su propio volumen: cama muy suave bajo los sonidos de escena
      salidaFondo = contexto.createGain();
      salidaFondo.gain.value = .25;
      salidaFondo.connect(salidaMaestra);
      bufferRuido = crearRuido();
      crearAmbiente();
    }
    contexto.resume();
    salidaMaestra.gain.setTargetAtTime(.6, contexto.currentTime, .5);
    ambienteIniciado = true;
    programarFondo();
    arrancarEscena(document.body.dataset.sonido);
  }

  function silenciarSonido() {
    cancelarFondo();
    detenerEscena();
    ambienteIniciado = false;
    if (!contexto) return;
    salidaMaestra.gain.setTargetAtTime(0, contexto.currentTime, .15);
    setTimeout(function () { if (!tiene("snd")) contexto.suspend(); }, 800);
  }

  // Para la página de prueba: enciende el sonido y suena solo el sonido pedido ("fondo" = sin escena)
  function probarSonido(nombre) {
    if (!tiene("snd")) añadirFicha("snd");
    pintarBotonSonido();
    iniciarSonido();
    arrancarEscena(nombre);
  }

  function pararSonido() {
    quitar("snd");
    silenciarSonido();
    pintarBotonSonido();
  }

  function estadoSonido() {
    return { ambiente: ambienteIniciado, escena: escenaActual };
  }

  function alternarSonido() {
    if (tiene("snd")) {
      quitar("snd");
      silenciarSonido();
    } else {
      añadirFicha("snd");
      iniciarSonido();
    }
    pintarBotonSonido();
  }

  // Si la página carga con sonido activado, espera al primer gesto para arrancar
  function alPrimerGesto() {
    if (tiene("snd") && !ambienteIniciado) iniciarSonido();
  }

  function tono(frecuencia, duracion, forma, volumen, retraso) {
    const oscilador = contexto.createOscillator();
    const envolvente = contexto.createGain();
    const inicio = contexto.currentTime + retraso;
    oscilador.type = forma;
    oscilador.frequency.value = frecuencia;
    envolvente.gain.setValueAtTime(0, inicio);
    envolvente.gain.linearRampToValueAtTime(volumen, inicio + .01);
    envolvente.gain.exponentialRampToValueAtTime(.001, inicio + duracion);
    oscilador.connect(envolvente).connect(contexto.destination);
    oscilador.start(inicio);
    oscilador.stop(inicio + duracion + .05);
  }

  // Efectos cortos: solo suenan si el sonido está activado y el contexto ya existe
  function efectoSonoro(tipo) {
    if (!contexto || !tiene("snd") || contexto.state !== "running") return;
    if (tipo === "objeto") {
      tono(660, .25, "sine", .25, 0);
      tono(990, .35, "sine", .25, .12);
    } else if (tipo === "nota") {
      tono(520, .2, "triangle", .2, 0);
      tono(780, .25, "triangle", .2, .1);
    } else {
      tono(180, .06, "square", .06, 0);
    }
  }

  function alHacerClic(evento) {
    if (evento.target.closest && evento.target.closest("a, button")) efectoSonoro("clic");
  }

  /* ---------- Entrada de página: velo, niebla, zoom y cascada ---------- */

  function prepararEntrada() {
    document.body.appendChild(crear("div", "velo-pagina")).setAttribute("aria-hidden", "true");
    const principal = document.querySelector("main");
    if (principal) {
      const elementos = [];
      Array.prototype.forEach.call(principal.children, function (hijo) {
        if (hijo.classList.contains("escena")) return;
        if (hijo.classList.contains("opciones")) {
          Array.prototype.forEach.call(hijo.children, function (opcion) { elementos.push(opcion); });
        } else {
          elementos.push(hijo);
        }
      });
      elementos.forEach(function (elemento, posicion) {
        elemento.classList.add("cascada");
        elemento.style.setProperty("--n", Math.min(posicion, MAX_CASCADA));
      });
    }
    document.body.classList.add("entrando");
  }

  /* ---------- Arranque ---------- */

  function iniciar() {
    construirBarra();
    construirPaneles();
    parejasPanel.push({ panel: panelInventario, boton: botonInventario }, { panel: panelBloc, boton: botonBloc });
    pintarInventario();
    pintarContador(false);
    pintarBloc();
    pintarBotonSonido();
    reescribirEnlaces();
    prepararEntrada();

    document.addEventListener("click", alPulsarEnlace);
    document.addEventListener("click", alHacerClic);
    document.addEventListener("keydown", alPulsarTecla);
    document.addEventListener("pointerdown", alPrimerGesto);
    document.addEventListener("keydown", alPrimerGesto);
    // Al volver con el botón atrás, la página puede venir de la caché con la niebla puesta
    window.addEventListener("pageshow", function (evento) {
      if (!evento.persisted) return;
      navegando = false;
      document.body.classList.remove("saliendo");
    });
  }

  window.Juego = {
    tiene: tiene,
    dar: dar,
    anotar: anotar,
    quitar: quitar,
    irA: irA,
    registrarFinal: registrarFinal,
    finalesDescubiertos: finalesDescubiertos,
    reiniciar: reiniciar,
    actualizarEnlaces: reescribirEnlaces,
    estadoSonido: estadoSonido,
    probarSonido: probarSonido,
    pararSonido: pararSonido
  };

  iniciar();
})();
