/* ============================================================
   Mapa real del municipio (MapLibre + calles de OpenStreetMap).
   Departamento y subregiones siguen en el croquis SVG; al entrar a un
   municipio, el croquis se acerca y se funde con este mapa, que tiene
   calles, parques y zoom libre. Si no carga, la página sigue funcionando
   con el croquis. v5: teselas propias (mapa-base/), punto azul de
   ubicación y ruta dibujada hasta un lugar.
   Usa funciones de app.js solo cuando se llaman (no al cargar).
   ============================================================ */
window.MapaReal = (function () {
  let mapa = null, cargado = null, fallo = false, visible = false, actual = null;
  let marcadores = {}, enPantalla = {}, zoomMpio = null, cajaMpio = null, pendiente = 0;
  let limitesVista = null, hayRuta = false, marcadorYo = null, marcadorMeta = null, eligiendo = null;
  let marcadorServicio = null, marcadoresRecorrido = [];   // v6: servicio de "Información útil" que se está mirando
  // v6: hospitales, clínicas, policía y bomberos del municipio, siempre en el mapa (se pueden ocultar desde la leyenda)
  let servicios = null, marcadoresSv = [], verServicios = true, popupSv = null;
  const contenedor = () => document.getElementById("mapa-real");
  // En computador la rueda siempre hace zoom (sin Ctrl). En celular el mapa se mueve con un dedo y se acerca con dos
  const tactil = () => matchMedia("(hover: none) and (pointer: coarse)").matches;
  // Espera a que el mapa termine de moverse (o 1,6 s como máximo, por si no había nada que mover)
  const esperarMovimiento = () => new Promise(r => { const t = setTimeout(r, 1600); mapa.once("moveend", () => { clearTimeout(t); r(); }); });

  /* ---------- Geometría: del croquis (unidades del mapa) a longitud/latitud ---------- */
  const rad = Math.PI / 180;
  const aLonLat = ([x, y]) => { const p = MAPA.proyeccion; return [(x - p.tx) / p.escala / rad, (2 * Math.atan(Math.exp((p.ty - y) / p.escala)) - Math.PI / 2) / rad]; };
  const anillos = d => d.split(/(?=M)/).map(s => s.replace(/[MZ]/g, "").split("L").filter(Boolean).map(q => q.split(",").map(Number))).filter(a => a.length > 2);
  const cerrar = a => (a.length && (a[0][0] !== a.at(-1)[0] || a[0][1] !== a.at(-1)[1]) ? [...a, a[0]] : a);
  const dentro = (pt, rs) => { let c = false; for (const a of rs) for (let i = 0, j = a.length - 1; i < a.length; j = i++) { const [xi, yi] = a[i], [xj, yj] = a[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) c = !c; } return c; };
  const cajaDe = rs => { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const a of rs) for (const [x, y] of a) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return [x0, y0, x1, y1]; };
  const multipoligono = rs => ({ type: "MultiPolygon", coordinates: rs.map(a => [cerrar(a.map(aLonLat))]) });
  const vacio = { type: "FeatureCollection", features: [] };

  /* Punto para el nombre de un vecino: dentro del vecino, cerca del municipio elegido y lejos de su borde */
  function puntoEtiqueta(rsV, caja, centro) {
    const [x0, y0, x1, y1] = caja, N = 26, m = 0.035 * Math.max(x1 - x0, y1 - y0);
    let mejor = null, mejorD = Infinity;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const x = x0 + ((x1 - x0) * (i + 0.5)) / N, y = y0 + ((y1 - y0) * (j + 0.5)) / N;
      if (![[x, y], [x - m * 2.2, y], [x + m * 2.2, y], [x, y - m], [x, y + m]].every(p => dentro(p, rsV))) continue;
      const d = Math.hypot(x - centro[0], y - centro[1]);
      if (d < mejorD) { mejorD = d; mejor = [x, y]; }
    }
    return mejor;
  }

  /* ---------- Crear el mapa (una sola vez) ---------- */
  function crear() {
    if (cargado) return cargado;
    cargado = (async () => {
      // ¿Están las teselas propias de Norte de Santander? Si no (p. ej. abierta sin servidor), usa OpenFreeMap en línea
      const propias = await fetch("mapa-base/teselas/5/9/15.pbf", { method: "HEAD" }).then(r => r.ok).catch(() => false);
      return new Promise((ok, mal) => {
      if (!window.maplibregl || !window.estiloMapaReal) { fallo = true; return mal(new Error("MapLibre no cargó")); }
      lienzo.insertAdjacentHTML("afterbegin", `<div class="mapa-real" id="mapa-real" aria-label="Mapa del municipio con calles"></div>`);
      mapa = new maplibregl.Map({
        container: contenedor(), style: estiloMapaReal(!propias), center: [-100, 0], zoom: 6,   /* fuera de la zona de teselas: arranca sin descargar calles */
        attributionControl: { compact: true }, cooperativeGestures: false /* celular: un dedo mueve el mapa */, dragRotate: false, pitchWithRotate: false, touchPitch: false, maxZoom: 18.5,
        locale: {
          "CooperativeGesturesHandler.WindowsHelpText": "Usa Ctrl + la rueda del mouse para acercar el mapa",
          "CooperativeGesturesHandler.MacHelpText": "Usa ⌘ + la rueda del mouse para acercar el mapa",
          "CooperativeGesturesHandler.MobileHelpText": "Usa dos dedos para mover el mapa",
          "NavigationControl.ZoomIn": "Acercar", "NavigationControl.ZoomOut": "Alejar", "NavigationControl.ResetBearing": "Orientar al norte",
          "AttributionControl.ToggleAttribution": "Créditos del mapa", "ScaleControl.Meters": "m", "ScaleControl.Kilometers": "km"
        }
      });
      mapa.touchZoomRotate.disableRotation();
      // Rueda hacia atrás cuando ya está todo alejado → vuelve a la subregión (como un zoom más)
      let rueda = 0, ruedaT = 0;
      contenedor().addEventListener("wheel", e => {
        if (!visible || tactil() || e.deltaY <= 0 || mapa.getZoom() > mapa.getMinZoom() + 0.05) { rueda = 0; return; }
        rueda += e.deltaY * (e.deltaMode === 1 ? 33 : 1);
        clearTimeout(ruedaT); ruedaT = setTimeout(() => (rueda = 0), 400);
        if (rueda > 220) { rueda = 0; volver.click(); }
      }, { passive: true });
      mapa.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");
      // Botón "mi ubicación" junto al + y −
      mapa.addControl({
        onAdd() {
          const c = document.createElement("div");
          c.className = "maplibregl-ctrl maplibregl-ctrl-group";
          c.innerHTML = `<button type="button" class="ctrl-yo" title="Mi ubicación" aria-label="Mostrar mi ubicación"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v3.2M12 18.3v3.2M2.5 12h3.2M18.3 12h3.2"/><circle cx="12" cy="12" r="7.4" fill="none"/></svg></button>`;
          c.querySelector("button").addEventListener("click", () => window.Ubicacion?.centrar());
          return c;
        }, onRemove() {}
      }, "bottom-right");
      mapa.addControl(new maplibregl.ScaleControl({ unit: "metric", maxWidth: 110 }), "bottom-right");
      const t = setTimeout(() => { fallo = true; mal(new Error("El mapa tardó demasiado")); }, 12000);
      mapa.on("error", e => console.warn("Mapa real:", e?.error?.message || e));
      mapa.on("load", () => {
        clearTimeout(t);
        // Créditos recogidos en el botón "i" (si no, quedan detrás de la leyenda)
        contenedor().querySelector(".maplibregl-ctrl-attrib")?.classList.remove("maplibregl-compact-show");
        prepararCapas();
        ok(mapa);
      });
      });
    })();
    return cargado;
  }

  const CAPAS_PUEBLOS = ["nombres-pueblos", "nombres-veredas"];
  let filtrosBase = null;
  function prepararCapas() {
    filtrosBase = Object.fromEntries(CAPAS_PUEBLOS.map(id => [id, mapa.getFilter(id)]));
    const primerNombre = mapa.getStyle().layers.find(l => l.type === "symbol")?.id;
    ["mascara", "vecinos", "foco"].forEach(s => mapa.addSource(s, { type: "geojson", data: vacio }));
    mapa.addSource("vecinos-etq", { type: "geojson", data: vacio });
    mapa.addSource("negocios", { type: "geojson", data: vacio, cluster: true, clusterRadius: 44, clusterMaxZoom: 17,
      clusterProperties: { hoteles: ["+", ["case", ["==", ["get", "tipo"], "Hotel"], 1, 0]] } });
    // Debajo de los nombres de calles: vecinos tenues, velo sobre lo que no es el municipio y su borde
    mapa.addLayer({ id: "vecinos-relleno", type: "fill", source: "vecinos", paint: { "fill-color": ["get", "color"], "fill-opacity": ["case", ["boolean", ["feature-state", "encima"], false], 0.32, 0.16] } }, primerNombre);
    mapa.addLayer({ id: "mascara", type: "fill", source: "mascara", paint: { "fill-color": "#f5f0e3", "fill-opacity": 0.5 } }, primerNombre);
    mapa.addLayer({ id: "vecinos-borde", type: "line", source: "vecinos", paint: { "line-color": "#ffffff", "line-width": 1.5, "line-opacity": 0.9 } }, primerNombre);
    mapa.addLayer({ id: "foco-halo", type: "line", source: "foco", paint: { "line-color": ["get", "color"], "line-width": 9, "line-opacity": 0.18, "line-blur": 3 } }, primerNombre);
    mapa.addLayer({ id: "foco-borde", type: "line", source: "foco", layout: { "line-join": "round" }, paint: { "line-color": ["get", "color"], "line-width": 3 } }, primerNombre);
    // Ruta hasta un lugar: borde blanco + línea (punteada si es a pie)
    mapa.addSource("ruta", { type: "geojson", data: vacio });
    mapa.addLayer({ id: "ruta-borde", type: "line", source: "ruta", layout: { "line-join": "round", "line-cap": "round" }, paint: { "line-color": "#ffffff", "line-width": ["interpolate", ["linear"], ["zoom"], 10, 6, 16, 12] } }, primerNombre);
    mapa.addLayer({ id: "ruta-linea", type: "line", source: "ruta", filter: ["!=", ["get", "modo"], "pie"], layout: { "line-join": "round", "line-cap": "round" }, paint: { "line-color": "#2563eb", "line-width": ["interpolate", ["linear"], ["zoom"], 10, 3.5, 16, 7] } }, primerNombre);
    mapa.addLayer({ id: "ruta-pie", type: "line", source: "ruta", filter: ["==", ["get", "modo"], "pie"], layout: { "line-join": "round", "line-cap": "round" }, paint: { "line-color": "#2563eb", "line-width": ["interpolate", ["linear"], ["zoom"], 10, 3.5, 16, 7], "line-dasharray": [0.1, 1.8] } }, primerNombre);
    // v6: recorrido de Anteo (camino a pie entre las paradas)
    mapa.addSource("recorrido", { type: "geojson", data: vacio });
    mapa.addLayer({ id: "recorrido-borde", type: "line", source: "recorrido", layout: { "line-join": "round", "line-cap": "round" }, paint: { "line-color": "#ffffff", "line-width": ["interpolate", ["linear"], ["zoom"], 12, 6, 17, 11] } }, primerNombre);
    mapa.addLayer({ id: "recorrido-linea", type: "line", source: "recorrido", layout: { "line-join": "round", "line-cap": "round" }, paint: { "line-color": ["get", "color"], "line-width": ["interpolate", ["linear"], ["zoom"], 12, 3, 17, 6], "line-dasharray": [1.2, 1.4] } }, primerNombre);
    // Encima de todo: nombres de los vecinos
    mapa.addLayer({ id: "vecinos-nombres", type: "symbol", source: "vecinos-etq",
      layout: { "text-field": ["get", "texto"], "text-font": ["Noto Sans Bold"], "text-size": 11.5, "text-max-width": 6, "text-line-height": 1.15, "text-allow-overlap": false, "text-padding": 8 },
      paint: { "text-color": "rgba(30,43,36,.55)", "text-halo-color": "rgba(255,255,255,.9)", "text-halo-width": 2 } });
    // Capa invisible para que la fuente agrupada se calcule (los marcadores son HTML)
    mapa.addLayer({ id: "negocios-base", type: "circle", source: "negocios", paint: { "circle-radius": 0, "circle-opacity": 0 } });

    // Vecinos de Norte de Santander: se resaltan al pasar el cursor y llevan a ese municipio
    let encima = null;
    mapa.on("mousemove", "vecinos-relleno", e => {
      const f = e.features[0];
      if (encima !== null) mapa.setFeatureState({ source: "vecinos", id: encima }, { encima: false });
      encima = f.properties.nds ? f.id : null;
      if (encima !== null) mapa.setFeatureState({ source: "vecinos", id: encima }, { encima: true });
      mapa.getCanvas().style.cursor = f.properties.nds ? "pointer" : "";
    });
    mapa.on("mouseleave", "vecinos-relleno", () => {
      if (encima !== null) mapa.setFeatureState({ source: "vecinos", id: encima }, { encima: false });
      encima = null;
      mapa.getCanvas().style.cursor = "";
    });
    mapa.on("click", "vecinos-relleno", e => { if (eligiendo) return; const f = e.features[0]; if (f.properties.nds) entrarMunicipio(f.properties.nombre); });

    // Tocar el mapa (sin arrastrar) cierra la ficha y la lista de un grupo
    mapa.on("click", () => { cerrarFicha(); cerrarGrupo(); });
    mapa.on("zoom", zoomServicios);
    mapa.on("render", () => { if (visible && !pendiente) { pendiente = requestAnimationFrame(() => { pendiente = 0; actualizarMarcadores(); }); } });
  }

  /* ---------- Datos de un municipio ---------- */
  function cargarMunicipio(nombre) {
    const m = MAPA.municipios.find(x => x.nombre === nombre);
    const rsFoco = anillos(dExacto(m)), caja = cajaDe(rsFoco);
    const color = colorSub(m.sub);
    const mundo = [[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]];
    mapa.getSource("foco").setData({ type: "Feature", properties: { color }, geometry: multipoligono(rsFoco) });
    mapa.getSource("mascara").setData({ type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [mundo, ...rsFoco.map(a => cerrar(a.map(aLonLat)).reverse())] } });

    // Vecinos: zona de búsqueda de nombres = el municipio con un margen amplio
    const [x0, y0, x1, y1] = caja, mx = (x1 - x0) * 0.55, my = (y1 - y0) * 0.55;
    const zona = [x0 - mx, y0 - my, x1 + mx, y1 + my], centro = [(x0 + x1) / 2, (y0 + y1) / 2];
    const vecinos = [], etiquetas = [];
    (window.MPIOS_DETALLE?.[nombre]?.vecinos || []).forEach((k, id) => {
      const interno = MAPA.municipios.find(x => x.nombre === k), ext = window.VECINOS_EXTERNOS?.[k];
      const d = interno ? dExacto(interno) : ext?.d;
      if (!d) return;
      const venezuela = ext?.depto === "Venezuela", rs = anillos(d);
      vecinos.push({ type: "Feature", id, properties: { nombre: k, nds: !!interno, color: interno ? colorSub(interno.sub) : venezuela ? "#c9a96a" : "#8f9b94" }, geometry: multipoligono(rs) });
      const [a0, b0, a1, b1] = cajaDe(rs);
      const cajaBusqueda = [Math.max(a0, zona[0]), Math.max(b0, zona[1]), Math.min(a1, zona[2]), Math.min(b1, zona[3])];
      if (cajaBusqueda[2] <= cajaBusqueda[0] || cajaBusqueda[3] <= cajaBusqueda[1]) return;
      const p = puntoEtiqueta(rs, cajaBusqueda, centro);
      if (p) etiquetas.push({ type: "Feature", properties: { texto: interno ? k : venezuela ? `Venezuela\n(${ext.estado})` : `${ext.nombre}\n(${ext.depto})` }, geometry: { type: "Point", coordinates: aLonLat(p) } });
    });
    mapa.getSource("vecinos").setData({ type: "FeatureCollection", features: vecinos });
    const repetidos = vecinos.map(f => (window.VECINOS_EXTERNOS?.[f.properties.nombre]?.nombre) || f.properties.nombre);
    if (repetidos.includes("Cúcuta")) repetidos.push("San José de Cúcuta");
    const nombreMapa = ["coalesce", ["get", "name:es"], ["get", "name:latin"], ["get", "name"]];
    for (const id of CAPAS_PUEBLOS) mapa.setFilter(id, ["all", filtrosBase[id], ["!", ["in", nombreMapa, ["literal", repetidos]]]]);
    mapa.getSource("vecinos-etq").setData({ type: "FeatureCollection", features: etiquetas });

    const [lo0, la1] = aLonLat([x0, y0]), [lo1, la0] = aLonLat([x1, y1]);
    cajaMpio = [[lo0, la0], [lo1, la1]];
    return { caja, m };
  }

  function datosNegocios() {
    limpiarMarcadores();
    const lista = negociosVisibles();
    const exactos = lista.filter(n => !n.aprox);
    mapa.getSource("negocios").setData({ type: "FeatureCollection", features: exactos.map(n => ({ type: "Feature", properties: { i: NEGOCIOS_DATOS.indexOf(n), tipo: n.tipo }, geometry: { type: "Point", coordinates: [n.lon, n.lat] } })) });
    // Los que no tienen ubicación exacta ya no van en el mapa: solo en la lista del panel
  }

  /* ---------- Marcadores HTML (nuestro diseño) ---------- */
  function elementoPin(n) {
    const slug = n.tipo === "Hotel" ? "hotel" : "restaurante", info = NEGOCIOS[n.tipo];
    const el = document.createElement("button");
    el.type = "button";
    el.className = `pin-real pin-real--${slug}`;
    el.dataset.i = NEGOCIOS_DATOS.indexOf(n);
    el.setAttribute("aria-label", `${n.tipo}: ${n.nombre}`);
    el.innerHTML = `<svg viewBox="-23 -68 46 72" aria-hidden="true">
        <ellipse class="pin-real-sombra" cx="0" cy="0" rx="9" ry="3"/>
        <path fill="url(#g-${slug})" stroke="#fff" stroke-width="2.4" d="M0 -2 L-10.4 -30.4 A20 20 0 1 1 10.4 -30.4 Z"/>
        <ellipse fill="#fff" opacity=".28" cx="-5.6" cy="-57" rx="8.4" ry="4.4" transform="rotate(-28 -5.6 -57)"/>
        <circle fill="#fff" cx="0" cy="-46" r="14.8"/>
        <use href="#${info.id}" x="-11.4" y="-58" width="22.8" height="22.8" style="color:${info.color}"/>
      </svg><span class="etq-real">${escapar(n.nombre)}</span>`;
    el.addEventListener("click", e => { e.stopPropagation(); abrirFichaNegocio(n); if (ficha.classList.contains("visible")) mapa.easeTo({ center: [n.lon, n.lat], offset: desplazarPorFicha(), duration: 500 }); });
    return el;
  }
  function elementoGrupo(total, hoteles) {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "grupo-real";
    el.style.setProperty("--h", (hoteles / total) * 100 + "%");
    el.style.setProperty("--tam", Math.round(36 + Math.min(22, Math.log2(total) * 5)) + "px");
    el.setAttribute("aria-label", `${total} lugares: ${hoteles} hoteles y ${total - hoteles} restaurantes`);
    el.innerHTML = `<span class="grupo-real-num">${total}</span><span class="etq-real">${total} lugares · toca para ver</span>`;
    return el;
  }

  function actualizarMarcadores() {
    if (!visible || !mapa.getSource("negocios")) return;
    const nuevos = {};
    for (const f of mapa.querySourceFeatures("negocios")) {
      const p = f.properties, id = p.cluster ? "g" + p.cluster_id : "p" + p.i;
      if (nuevos[id]) continue;
      let mk = marcadores[id];
      if (!mk) {
        if (p.cluster) {
          const el = elementoGrupo(p.point_count, p.hoteles);
          const centro = f.geometry.coordinates;
          el.addEventListener("click", async e => {
            e.stopPropagation();
            const z = await mapa.getSource("negocios").getClusterExpansionZoom(p.cluster_id);
            mapa.easeTo({ center: centro, zoom: Math.min(z + 0.3, 18), duration: 700 });
          });
          mk = new maplibregl.Marker({ element: el, anchor: "center" }).setLngLat(centro);
        } else {
          mk = new maplibregl.Marker({ element: elementoPin(NEGOCIOS_DATOS[p.i]), anchor: "bottom" }).setLngLat(f.geometry.coordinates);
        }
        const el = mk.getElement();
        el.addEventListener("animationend", () => el.classList.add("ya-cayo"), { once: true });
        marcadores[id] = mk;
      }
      nuevos[id] = mk;
      if (!enPantalla[id]) mk.addTo(mapa);
    }
    for (const id in enPantalla) if (!nuevos[id]) enPantalla[id].remove();
    enPantalla = nuevos;
    const activo = document.querySelector(".lista-negocios button.activo");
    document.querySelectorAll(".pin-real").forEach(p => p.classList.toggle("activo", !!activo && p.dataset.i === activo.dataset.i));
  }
  /* ---------- Servicios (salud, policía, bomberos) ----------
     rango 1 se ve siempre; rango 2 desde zoom 13,5; rango 3 desde zoom 15 (en ciudades con muchos) */
  function zoomServicios() {
    const z = mapa.getZoom();
    contenedor()?.setAttribute("data-zsv", z < 13.5 ? "1" : z < 15 ? "2" : "3");
  }
  function quitarServicios() {
    popupSv?.remove(); popupSv = null;
    marcadoresSv.forEach(m => m.remove()); marcadoresSv = [];
  }
  function pintarServicios() {
    quitarServicios();
    if (!visible || !servicios || servicios.nombre !== actual || !verServicios) return;
    for (const x of servicios.items) {
      const el = document.createElement("button");
      el.type = "button";
      el.className = `pin-sv pin-sv--${x.c} rango-${x.rango}${x.aprox ? " aprox" : ""}`;
      el.setAttribute("aria-label", x.n);
      el.innerHTML = window.insigniaNegocio("util-" + x.c, 30) + (x.aprox ? `<span class="pin-sv-aprox" aria-hidden="true">≈</span>` : "") + `<span class="etq-real">${escapar(x.n)}</span>`;
      const mk = new maplibregl.Marker({ element: el, anchor: "center" }).setLngLat([x.lo, x.la]).addTo(mapa);
      el.addEventListener("click", e => { e.stopPropagation(); abrirServicio(x, mk); });
      mk._sv = x;
      marcadoresSv.push(mk);
    }
    zoomServicios();
  }
  function abrirServicio(x, mk) {
    popupSv?.remove();
    document.querySelectorAll(".pin-sv.activo").forEach(e => e.classList.remove("activo"));
    mk.getElement().classList.add("activo");
    popupSv = new maplibregl.Popup({ offset: 20, maxWidth: "280px", className: "popup-sv", focusAfterOpen: false })
      .setLngLat([x.lo, x.la]).setDOMContent(servicios.ficha(x)).addTo(mapa);
    popupSv.on("close", () => mk.getElement().classList.remove("activo"));
  }

  function limpiarMarcadores() {
    Object.values(enPantalla).forEach(m => m.remove());
    marcadores = {}; enPantalla = {};
  }

  /* En celular la ficha queda abajo sobre el mapa: el lugar se centra en la parte que queda libre (arriba) */
  const desplazarPorFicha = () => (innerWidth < 640 && ficha.classList.contains("visible") ? [0, -Math.round(ficha.offsetHeight / 2)] : [0, 0]);

  const relleno = () => {
    const chico = innerWidth < 640;
    return { top: chico ? 70 : 80, bottom: chico ? 110 : 70, left: chico ? 24 : 40, right: chico ? 24 : 40 };
  };

  return {
    disponible: () => !fallo && !!window.maplibregl,
    instancia: () => mapa,   // para revisar el mapa desde la consola
    estaVisible: () => visible,

    /* Funde el croquis (que ya está acercado al municipio) con el mapa real en la misma vista */
    async mostrar(nombre) {
      try { await crear(); } catch (e) { console.warn(e.message); return false; }
      const yaVisible = visible;
      actual = nombre;
      cargarMunicipio(nombre);
      const [lo0, la0] = cajaMpio[0], [lo1, la1] = cajaMpio[1];
      const w = lo1 - lo0, h = la1 - la0;
      mapa.setMaxBounds(null);
      mapa.resize();
      if (yaVisible) {
        mapa.fitBounds(cajaMpio, { padding: relleno(), duration: 1100 });
        await esperarMovimiento();
      } else {
        // Misma vista que el croquis en este momento: el cambio no se nota
        const v = vistaVisible();
        const [a0, b1] = aLonLat([v.x0, v.y0]), [a1, b0] = aLonLat([v.x1, v.y1]);
        mapa.fitBounds([[a0, b0], [a1, b1]], { padding: 0, duration: 0 });
        visible = true;
        contenedor().classList.add("visible");
        svg.classList.add("bajo-mapa");
        mapa.fitBounds(cajaMpio, { padding: relleno(), duration: 650 });
        await esperarMovimiento();
      }
      if (actual !== nombre) return true;
      visible = true;
      zoomMpio = mapa.getZoom();
      limitesVista = { minZoom: Math.max(6, zoomMpio - 0.6), maxBounds: [[lo0 - w * 0.9, la0 - h * 0.9], [lo1 + w * 0.9, la1 + h * 0.9]] };
      if (!hayRuta) aplicarLimites();
      datosNegocios();
      pintarServicios();
      return true;
    },

    /* v6 · Velocidad: arranca MapLibre (y sus ayudantes) antes de que lo necesiten */
    precalentar() {
      if (fallo || !window.maplibregl) return;
      try { maplibregl.prewarm?.(); } catch (e) {}
      crear().catch(() => {});
    },
    /* v6 · Velocidad: mientras el croquis se acerca al municipio, el mapa (todavía invisible)
       ya se ubica allí y va bajando sus calles; al aparecer, casi todo está listo */
    async preparar(nombre) {
      try { await crear(); } catch (e) { return; }
      if (visible || !mapa || !MAPA.municipios.some(x => x.nombre === nombre)) return;
      cargarMunicipio(nombre);
      mapa.resize();
      mapa.fitBounds(cajaMpio, { padding: relleno(), duration: 0 });
    },

    ocultar() {
      if (!mapa) return;
      visible = false;
      actual = null;
      zoomMpio = null;
      limitesVista = null;
      if (hayRuta) { hayRuta = false; mapa.getSource("ruta")?.setData(vacio); marcadorMeta?.remove(); }
      limpiarMarcadores();
      quitarServicios();
      marcadorServicio?.remove(); marcadorServicio = null;
      marcadoresRecorrido.forEach(m => m.remove()); marcadoresRecorrido = []; mapa.getSource("recorrido")?.setData(vacio);
      contenedor()?.classList.remove("visible");
      svg.classList.remove("bajo-mapa");
    },

    actualizar() { if (visible) datosNegocios(); },

    /* Desde la lista: vuela al lugar exacto */
    enfocar(n) {
      if (!visible || n.aprox) return;
      mapa.flyTo({ center: [n.lon, n.lat], zoom: Math.max(mapa.getZoom(), 16.5), offset: desplazarPorFicha(), duration: 1100 });
    },

    /* v6: muestra un servicio de "Información útil" (hospital, policía…) y vuela hasta él */
    mostrarServicio(n) {
      if (!visible || n.aprox || n.lat == null) return false;
      // Si ya está como pin (salud, policía, bomberos): se muestra ese pin con su ficha
      if (!verServicios && servicios?.items.some(x => "util-" + x.f === n.id)) { verServicios = true; pintarServicios(); servicios.alCambiar?.(true); }
      const mk = marcadoresSv.find(m => "util-" + m._sv.f === n.id);
      if (mk) {
        marcadorServicio?.remove(); marcadorServicio = null;
        mapa.flyTo({ center: [n.lon, n.lat], zoom: Math.max(mapa.getZoom(), 16.5), duration: 1100 });
        abrirServicio(mk._sv, mk);
        return true;
      }
      marcadorServicio?.remove();
      const el = document.createElement("div");
      el.className = "pin-servicio";
      el.title = n.nombre;
      el.innerHTML = window.insigniaNegocio(n.tipo, 40);
      marcadorServicio = new maplibregl.Marker({ element: el, anchor: "center" }).setLngLat([n.lon, n.lat]).addTo(mapa);
      mapa.flyTo({ center: [n.lon, n.lat], zoom: Math.max(mapa.getZoom(), 16.5), duration: 1100 });
      return true;
    },
    quitarServicio() { marcadorServicio?.remove(); marcadorServicio = null; },

    /* v6: hospitales, clínicas, policía y bomberos del municipio como pines fijos.
       items: [{c, n, la, lo, rango, aprox}], ficha(x) → elemento con la ficha, alCambiar(ver) avisa si se muestran */
    ponerServicios(nombre, items, ficha, alCambiar) {
      servicios = { nombre, items, ficha, alCambiar };
      if (mapa && visible && actual === nombre) pintarServicios();
    },
    verServicios(ver) {
      verServicios = ver;
      if (mapa) pintarServicios();
    },
    serviciosVisibles: () => verServicios,

    /* v6: recorrido de Anteo: paradas numeradas + camino a pie; encuadra todo */
    mostrarRecorrido(paradas, linea, color) {
      if (!visible) return false;
      this.quitarRecorrido();
      mapa.getSource("recorrido")?.setData({ type: "Feature", properties: { color: color || "#0e5c36" }, geometry: linea });
      paradas.forEach((p, i) => {
        const el = document.createElement("div");
        el.className = "pin-parada" + (p.carro ? " carro" : "");
        el.style.setProperty("--color", color || "#0e5c36");
        el.style.animationDelay = i * 90 + "ms";
        el.textContent = i + 1;
        el.title = p.n;
        marcadoresRecorrido.push(new maplibregl.Marker({ element: el, anchor: "center" }).setLngLat([p.lo, p.la]).addTo(mapa));
      });
      // Se encuadra el camino a pie (las paradas "en carro" quedan fuera del centro; se ven al alejar)
      const pts = paradas.filter(p => !p.carro).map(p => [p.lo, p.la]).concat(linea?.coordinates || []);
      const c = pts.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [180, 90, -180, -90]);
      soltarLimites();
      mapa.fitBounds([[c[0], c[1]], [c[2], c[3]]], { padding: relleno(), maxZoom: 17, duration: 1100 });
      return true;
    },
    quitarRecorrido() { if (!mapa) return; marcadoresRecorrido.forEach(m => m.remove()); marcadoresRecorrido = []; mapa.getSource("recorrido")?.setData(vacio); if (limitesVista && !hayRuta) aplicarLimites(); },

    /* ---------- Punto azul: dónde está la persona ---------- */
    ponerYo(pos) {
      if (!mapa) return;
      if (!marcadorYo) {
        const el = document.createElement("div");
        el.className = "punto-yo";
        el.innerHTML = '<span class="punto-yo-halo"></span><span class="punto-yo-centro"></span>';
        el.title = "Estás aquí";
        marcadorYo = new maplibregl.Marker({ element: el, anchor: "center" });
      }
      marcadorYo.setLngLat([pos.lon, pos.lat]).addTo(mapa);
      marcadorYo.getElement().style.setProperty("--precision", Math.min(120, Math.max(18, pos.precision || 30)) + "px");
    },
    quitarYo() { marcadorYo?.remove(); },

    /* Espera a que la persona toque el mapa y devuelve ese punto (o null si cancela con Esc) */
    elegirPunto() {
      if (!visible) return Promise.resolve(null);
      this.cancelarEleccion();
      contenedor().classList.add("eligiendo");
      return new Promise(ok => {
        const alClic = e => terminar({ lat: e.lngLat.lat, lon: e.lngLat.lng });
        const tecla = e => { if (e.key === "Escape") terminar(null); };
        const terminar = p => { mapa.off("click", alClic); removeEventListener("keydown", tecla); contenedor().classList.remove("eligiendo"); eligiendo = null; ok(p); };
        mapa.on("click", alClic);
        addEventListener("keydown", tecla);
        eligiendo = terminar;
      });
    },
    cancelarEleccion() { if (eligiendo) eligiendo(null); },
    centrarEn(pos) {
      if (!visible) return false;
      // Si está lejos del municipio, se sueltan los límites para poder llegar hasta el punto
      if (!hayRuta && limitesVista && !dentroDe(limitesVista.maxBounds, [pos.lon, pos.lat])) soltarLimites();
      mapa.flyTo({ center: [pos.lon, pos.lat], zoom: Math.max(mapa.getZoom(), 15), duration: 1100 });
      return true;
    },

    /* ---------- Ruta: se dibuja en el mapa; mientras haya ruta, el mapa se puede mover libremente ---------- */
    mostrarRuta(linea, modo, desde, hasta, tapa = 0) {
      if (!visible) return false;
      hayRuta = true;
      soltarLimites();
      // La línea arranca en el punto azul y termina en el lugar (el servicio la ajusta a la vía más cercana)
      linea = { type: "LineString", coordinates: [desde, ...linea.coordinates, hasta] };
      mapa.getSource("ruta").setData({ type: "Feature", properties: { modo }, geometry: linea });
      // Bandera en el lugar de llegada (aunque su marcador quede dentro de un grupo)
      if (!marcadorMeta) {
        const el = document.createElement("div");
        el.className = "meta-ruta";
        el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4"/><path d="M6 4.5h11l-2.4 3.6L17 11.7H6" /></svg>';
        marcadorMeta = new maplibregl.Marker({ element: el, anchor: "bottom-left", offset: [-7, 0] });
      }
      marcadorMeta.setLngLat(hasta).addTo(mapa);
      const pts = [...linea.coordinates, desde, hasta];
      const caja = pts.reduce((c, [x, y]) => [Math.min(c[0], x), Math.min(c[1], y), Math.max(c[2], x), Math.max(c[3], y)], [180, 90, -180, -90]);
      // "tapa": alto de la tarjeta de la ruta (arriba en computador, abajo en celular), para que no tape el camino
      const chico = innerWidth < 640;
      mapa.fitBounds([[caja[0], caja[1]], [caja[2], caja[3]]], { padding: { top: chico ? 95 : Math.max(90, tapa + 30), bottom: chico ? Math.max(120, tapa + 24) : 95, left: chico ? 30 : 60, right: chico ? 30 : 60 }, maxZoom: 16.5, duration: 1100 });
      return true;
    },
    /* Mientras la persona avanza: redibuja solo lo que falta (sin mover la cámara). coords = null borra la línea */
    actualizarRuta(coords, modo) {
      if (!visible || !hayRuta) return false;
      mapa.getSource("ruta").setData(coords?.length > 1 ? { type: "Feature", properties: { modo }, geometry: { type: "LineString", coordinates: coords } } : vacio);
      return true;
    },
    quitarRuta() {
      if (!mapa || !hayRuta) return;
      hayRuta = false;
      mapa.getSource("ruta")?.setData(vacio);
      marcadorMeta?.remove();
      if (visible && limitesVista) { aplicarLimites(); mapa.fitBounds(cajaMpio, { padding: relleno(), duration: 900 }); }
    }
  };
  function aplicarLimites() { mapa.setMinZoom(limitesVista.minZoom); mapa.setMaxBounds(limitesVista.maxBounds); }
  function soltarLimites() { mapa.setMaxBounds(null); mapa.setMinZoom(5); }
  function dentroDe(b, [x, y]) { return x >= b[0][0] && x <= b[1][0] && y >= b[0][1] && y <= b[1][1]; }
})();

/* v6 · Velocidad: cuando la sección del mapa está por verse, MapLibre arranca en segundo plano
   (en el celular es lo que más tarda); así al tocar un municipio el mapa ya existe */
(function () {
  const sec = document.getElementById("mapa");
  if (!sec || !("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver(es => {
    if (!es.some(e => e.isIntersecting)) return;
    io.disconnect();
    const ya = () => window.MapaReal.precalentar();
    window.requestIdleCallback ? requestIdleCallback(ya, { timeout: 1500 }) : setTimeout(ya, 300);
  }, { rootMargin: "500px" });
  io.observe(sec);
  // Respaldo: un momento después de cargar la página arranca igual (ya no baja calles, solo prepara MapLibre)
  addEventListener("load", () => setTimeout(() => window.MapaReal.precalentar(), 1200));
})();

/* v6 · Velocidad: las calles (teselas), las letras del mapa y MapLibre quedan guardadas en el
   celular (sw.js); la segunda vez el mapa sale al instante, aunque la señal sea mala */
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(e => console.warn("sw:", e.message)));
}
