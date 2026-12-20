/* ============================================================
   v6 · Información útil de cada municipio
   Sección plegable dentro del panel del municipio:
   - Líneas de emergencia (se tocan y llaman).
   - Datos del pueblo: altura, clima, km desde Cúcuta.
   - Servicios por tipo (salud, policía, bomberos, droguerías, cajeros, gasolina,
     transporte, migración, alcaldía, plaza de mercado), con llamar, verlo en el
     mapa y "Cómo llegar". Lo exacto viene de OpenStreetMap (datos/utiles/*.json);
     si un pueblo no tiene centro de salud, policía o alcaldía en el mapa, se
     muestran igual "en el casco urbano" con búsqueda en Google Maps.
   ============================================================ */
window.InfoUtil = (function () {
  const D = window.DATOS_UTILES;
  const en = () => window.IDIOMA === "en";
  const T = (es, ing) => (en() ? ing : es);
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ---------- Tipos de servicio, con su ícono (se suman al registro de íconos de la página) ---------- */
  const TIPOS = {
    salud:      { es: "Hospitales y clínicas", en: "Hospitals and clinics", color: "#d33c4a", grad: ["#f0707a", "#b8253a"] },
    eps:        { es: "EPS e IPS (citas)", en: "EPS and IPS (appointments)", color: "#0f8a84", grad: ["#3fc2b9", "#0b6c67"] },
    policia:    { es: "Policía", en: "Police", color: "#2a4f8f", grad: ["#5b84cf", "#1f3b72"] },
    bomberos:   { es: "Bomberos", en: "Fire station", color: "#e2582b", grad: ["#ff9454", "#c8401c"] },
    farmacia:   { es: "Droguerías", en: "Pharmacies", color: "#1f9a6e", grad: ["#4fcf9b", "#167a55"] },
    dinero:     { es: "Cajeros y bancos", en: "ATMs and banks", color: "#a87d0c", grad: ["#f2c64a", "#a87d0c"] },
    gasolina:   { es: "Gasolina", en: "Gas stations", color: "#56636c", grad: ["#8d9aa3", "#45525a"] },
    transporte: { es: "Transporte", en: "Transport", color: "#6c4bb4", grad: ["#9c7ee0", "#563a99"] },
    migracion:  { es: "Migración", en: "Immigration", color: "#0e7f9a", grad: ["#3fb5cf", "#0b6a80"] },
    alcaldia:   { es: "Alcaldía", en: "Town hall", color: "#0e5c36", grad: ["#3f9e4d", "#0b4a2b"] },
    mercado:    { es: "Plaza de mercado", en: "Market", color: "#c97a1c", grad: ["#f2a64a", "#b0640f"] },
  };
  const SUBTIPO_EN = {
    "Hospital": "Hospital", "Clínica": "Clinic", "EPS": "EPS office (health insurer)", "IPS": "Medical center for appointments", "Centro de salud": "Health center", "Clínica o centro de salud": "Clinic or health center", "Droguería": "Pharmacy",
    "Policía": "Police", "Bomberos": "Fire station", "Banco": "Bank", "Cajero automático": "ATM", "Estación de servicio": "Gas station",
    "Terminal de transporte": "Bus terminal", "Aeropuerto": "Airport", "Plaza de mercado": "Market", "Alcaldía": "Town hall", "Migración": "Immigration office",
  };
  const DIBUJOS = {
    salud: `<path fill="currentColor" d="M19 7h10v12h12v10H29v12H19V29H7V19h12z"/>`,
    eps: `<rect fill="currentColor" x="9" y="7" width="30" height="36" rx="4"/><rect fill="var(--acento,#ffffff)" x="17" y="3.5" width="14" height="7" rx="2.5"/><path fill="var(--acento,#ffffff)" d="M21.5 17h5v5.5H32v5h-5.5V33h-5v-5.5H16v-5h5.5z"/>`,
    policia: `<path fill="currentColor" d="M24 4l16 6v11c0 11-7 19-16 23C15 40 8 32 8 21V10z"/><path fill="var(--acento,#f4c21b)" d="M24 14l2.6 5.4 5.9.8-4.3 4.1 1 5.9L24 27.4l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z"/>`,
    bomberos: `<path fill="currentColor" d="M25 3c1.5 7.5 12 12 12 24a13 13 0 0 1-26 0c0-6.5 3.5-10.5 6.5-13 0 5 2.5 7.5 5 7.5C20 14 25 9 25 3z"/><path fill="var(--acento,#ffe2a0)" d="M24 27c3 2.5 6 5 6 9a6 6 0 0 1-12 0c0-3 2-5 3.5-6 0 2 1 3 2 3-.3-2.3.5-4 .5-6z"/>`,
    farmacia: `<path fill="currentColor" d="M12.7 35.3a8.5 8.5 0 0 1 0-12L23.3 12.7a8.5 8.5 0 0 1 12 12L24.7 35.3a8.5 8.5 0 0 1-12 0z"/><path fill="var(--acento,#e9fff5)" d="M18 18l12 12-5.3 5.3a8.5 8.5 0 0 1-12-12z" opacity=".9"/>`,
    dinero: `<rect fill="currentColor" x="5" y="12" width="38" height="25" rx="4.5"/><circle fill="var(--acento,#fff6d5)" cx="24" cy="24.5" r="6.5"/><rect fill="var(--acento,#fff6d5)" x="9" y="16" width="5" height="3" rx="1.5" opacity=".8"/><rect fill="var(--acento,#fff6d5)" x="34" y="30" width="5" height="3" rx="1.5" opacity=".8"/>`,
    gasolina: `<path fill="currentColor" d="M9 9a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3v32H9z"/><rect fill="var(--acento,#ffffff)" x="13" y="10" width="12" height="9" rx="1.5" opacity=".85"/><path fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M29 18h4a3 3 0 0 1 3 3v12a2.5 2.5 0 0 0 5 0V16l-5-5"/><rect fill="currentColor" x="6" y="39" width="26" height="4" rx="2"/>`,
    transporte: `<rect fill="currentColor" x="8" y="6" width="32" height="32" rx="6"/><rect fill="var(--acento,#ffffff)" x="12" y="11" width="24" height="12" rx="2" opacity=".85"/><circle fill="var(--acento,#ffffff)" cx="15" cy="31" r="2.6"/><circle fill="var(--acento,#ffffff)" cx="33" cy="31" r="2.6"/><rect fill="currentColor" x="11" y="37" width="6" height="6" rx="2"/><rect fill="currentColor" x="31" y="37" width="6" height="6" rx="2"/>`,
    migracion: `<rect fill="currentColor" x="10" y="5" width="28" height="38" rx="4"/><circle fill="none" stroke="var(--acento,#ffffff)" stroke-width="2.4" cx="24" cy="20" r="7.5"/><path fill="none" stroke="var(--acento,#ffffff)" stroke-width="2" d="M16.5 20h15M24 12.5c-3 4-3 11 0 15M24 12.5c3 4 3 11 0 15"/><rect fill="var(--acento,#ffffff)" x="16" y="33" width="16" height="3" rx="1.5"/>`,
    alcaldia: `<path fill="currentColor" d="M24 4l19 10H5z"/><rect fill="currentColor" x="7" y="38" width="34" height="5" rx="1.5"/><g fill="currentColor"><rect x="10" y="17" width="5" height="19"/><rect x="21.5" y="17" width="5" height="19"/><rect x="33" y="17" width="5" height="19"/></g><circle fill="var(--acento,#f4c21b)" cx="24" cy="11" r="2.4"/>`,
    mercado: `<path fill="currentColor" d="M6 12l4-7h28l4 7v3a4.5 4.5 0 0 1-9 0 4.5 4.5 0 0 1-9 0 4.5 4.5 0 0 1-9 0 4.5 4.5 0 0 1-9 0z"/><rect fill="currentColor" x="9" y="21" width="30" height="20" rx="2" opacity=".8"/><circle fill="var(--acento,#ffe2a0)" cx="19" cy="31" r="4"/><circle fill="var(--acento,#ffe2a0)" cx="29" cy="31" r="4"/>`,
  };
  const tipoDe = c => "util-" + c;   // nombre del tipo en el registro de íconos de la página
  (function registrar() {
    if (!window.NEGOCIOS) return;
    let simbolos = "";
    for (const [c, t] of Object.entries(TIPOS)) {
      window.NEGOCIOS[tipoDe(c)] = { id: "ico-u-" + c, plural: t.es, color: t.color, grad: t.grad };
      simbolos += `<symbol id="ico-u-${c}" viewBox="0 0 48 48">${DIBUJOS[c]}</symbol>`;
    }
    document.body.insertAdjacentHTML("afterbegin", `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true">${simbolos}</svg>`);
    const css = Object.entries(TIPOS).map(([c, t]) => `.insignia--u-${c}{background:linear-gradient(160deg,${t.grad[0]},${t.grad[1]})}`).join("");
    document.head.insertAdjacentHTML("beforeend", `<style>${css}</style>`);
  })();
  const ins = (c, tam) => window.insigniaNegocio(tipoDe(c), tam);

  /* ---------- Datos de cada municipio (se descargan una vez) ---------- */
  const cache = {};
  async function cargar(nombre) {
    if (cache[nombre]) return cache[nombre];
    const archivo = window.LIMITES_INDICE?.municipios?.[nombre]?.archivo;
    let lista = [];
    if (archivo) {
      try { const r = await fetch(`datos/utiles/${archivo}.json?v=20261220d`); if (r.ok) lista = await r.json(); } catch (e) {}
    }
    // Lo básico que todo municipio tiene en su casco urbano, aunque no esté en el mapa
    const hay = c => lista.some(x => x.c === c);
    const extra = [];
    if (!hay("salud")) extra.push({ c: "salud", s: "Centro de salud", n: D.redSalud[nombre] ? `${D.redSalud[nombre]} · ${nombre}` : `Centro de salud de ${nombre}`, aprox: 1 });
    if (!hay("policia")) extra.push({ c: "policia", s: "Policía", n: `Estación de Policía de ${nombre}`, aprox: 1 });
    if (!hay("alcaldia")) extra.push({ c: "alcaldia", s: "Alcaldía", n: `Alcaldía de ${nombre}`, aprox: 1 });
    lista = [...lista, ...extra].map((x, i) => ({ ...x, i, municipio: nombre }));
    return (cache[nombre] = lista);
  }

  /* Objeto con la forma que esperan "Cómo llegar" y el mapa */
  const comoLugar = x => ({ tipo: tipoDe(x.c), nombre: x.n, lat: x.la, lon: x.lo, municipio: x.municipio, id: "util-" + x.f, aprox: !!x.aprox });
  const tel = t => "tel:" + String(t).replace(/[^\d+#*]/g, "").replace(/#/g, "%23");
  const buscarGoogle = x => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(x.n + ", " + x.municipio + ", Norte de Santander, Colombia")}`;
  const pisoTermico = alt => alt < 1000 ? T("cálido", "warm") : alt < 2000 ? T("templado", "mild") : alt < 3000 ? T("frío", "cool") : T("de páramo", "páramo (very cold)");

  let actual = null, lista = [], filtro = null, abierto = false, todos = false;
  const POCOS = 12;   // en ciudades grandes se muestran primero los más cercanos (o los primeros) y un botón "Ver todos"
  const metros = (a, b) => Math.hypot((a.lat - b.la) * 111320, (a.lon - b.lo) * 111320 * Math.cos(a.lat * Math.PI / 180));
  const distancia = m => (m < 1000 ? Math.round(m / 10) * 10 + " m" : (m / 1000).toFixed(m < 10000 ? 1 : 0).replace(".", en() ? "." : ",") + " km");

  function htmlBase(nombre, sub) {
    const cab = window.CABECERAS?.[nombre], alt = cab?.[2], km = D.kmDesdeCucuta[nombre];
    const ref = D.referencia[sub];
    const consejos = [...(D.consejos[sub] || []), ...D.generales];
    const cuentas = {};
    lista.forEach(x => (cuentas[x.c] = (cuentas[x.c] || 0) + 1));
    return `
      <summary>
        <span class="iu-cruz" aria-hidden="true">${ins("salud", 30)}</span>
        <span><b>${T("Información útil", "Useful information")}</b><small>${T("Emergencias, salud, policía, cajeros, gasolina y más", "Emergencies, health, police, ATMs, gas and more")}</small></span>
      </summary>
      <div class="iu-cuerpo">
        <p class="iu-titulo">${T("Líneas de emergencia (gratis, 24 horas)", "Emergency lines (free, 24 hours)")}</p>
        <div class="iu-emergencias">
          ${D.emergencias.map(e => `<a class="iu-linea${e.principal ? " principal" : ""}" href="${tel(e.num)}"><b>${esc(e.num)}</b><span>${T(e.es, e.en)}</span></a>`).join("")}
        </div>
        <ul class="iu-datos">
          ${alt != null ? `<li><b>${alt.toLocaleString(en() ? "en-US" : "es-CO")} m</b><span>${T("de altura · clima", "above sea level ·")} ${pisoTermico(alt)}${en() ? " climate" : ""}</span></li>` : ""}
          ${km ? `<li><b>${km} km</b><span>${T("desde Cúcuta por carretera", "from Cúcuta by road")}</span></li>` : ""}
          ${ref ? `<li class="ancho"><b>${T("Hospital de referencia", "Main hospital")}</b><span>${esc(ref.nombre)} · ${esc(ref.lugar)}</span></li>` : ""}
        </ul>
        <p class="iu-titulo">${T("¿Qué necesitas?", "What do you need?")}</p>
        <div class="iu-tipos">
          ${Object.keys(TIPOS).filter(c => cuentas[c]).map(c => `<button type="button" data-c="${c}" aria-pressed="${filtro === c}" style="--tipo:${TIPOS[c].color}">${ins(c, 26)}<span>${T(TIPOS[c].es, TIPOS[c].en)}</span><small>${cuentas[c]}</small></button>`).join("")}
        </div>
        <ul class="iu-lista" id="iu-lista"></ul>
        <ul class="iu-consejos">${consejos.map(([es, ing]) => `<li>${esc(T(es, ing))}</li>`).join("")}</ul>
        <p class="aviso">${T("Servicios de OpenStreetMap y red pública de salud del departamento (diciembre de 2026). Los que dicen “en el casco urbano” no tienen ubicación exacta todavía. Teléfonos y horarios pueden cambiar.", "Services from OpenStreetMap and the department's public health network (December 2026). Those marked “in the town center” don't have an exact location yet. Phones and hours may change.")}</p>
      </div>`;
  }

  function pintarLista() {
    const ul = document.getElementById("iu-lista");
    if (!ul) return;
    let ver = filtro ? lista.filter(x => x.c === filtro) : [];
    const yo = window.Ubicacion?.pos;
    if (yo && yo.lat != null) ver = ver.map(x => ({ ...x, m: x.aprox ? Infinity : metros(yo, x) })).sort((a, b) => a.m - b.m);
    const total = ver.length, cortar = !todos && total > POCOS + 3;
    if (cortar) ver = ver.slice(0, POCOS);
    ul.innerHTML = ver.map(x => {
      const sub = en() ? SUBTIPO_EN[x.s] || x.s : x.s;
      const detalle = [isFinite(x.m) ? T(`a ${distancia(x.m)}`, `${distancia(x.m)} away`) : "", sub, x.u ? T("urgencias", "emergency room") : "", x.cj ? T("con cajero", "with ATM") : "", x.aprox ? T("en el casco urbano", "in the town center") : ""].filter(Boolean).join(" · ");
      return `<li data-i="${x.i}">
        ${ins(x.c, 34)}
        <div class="iu-info"><b>${esc(x.n)}</b><small>${esc(detalle)}</small>${x.d ? `<small>${esc(x.d)}</small>` : ""}${x.h ? `<small>${T("Horario", "Hours")}: ${esc(x.h)}</small>` : ""}</div>
        <div class="iu-acciones">
          ${x.t ? `<a class="iu-btn" href="${tel(x.t)}" aria-label="${T("Llamar a", "Call")} ${esc(x.n)}">${T("Llamar", "Call")}</a>` : ""}
          ${x.aprox ? `<a class="iu-btn" target="_blank" rel="noopener" href="${buscarGoogle(x)}">${T("Buscar en Google Maps", "Search on Google Maps")}</a>`
                    : `<button type="button" class="iu-btn" data-a="mapa">${T("Ver en el mapa", "See on map")}</button><button type="button" class="iu-btn iu-btn--fuerte" data-a="ruta">${T("Cómo llegar", "Directions")}</button>`}
        </div>
      </li>`;
    }).join("") + (cortar ? `<li class="iu-mas"><button type="button" class="iu-btn" data-a="todos">${T(`Ver todos (${total})`, `See all (${total})`)}</button><small>${yo ? T("Primero los más cercanos a ti", "Closest to you first") : T("Toca “Cerca de mí” para ver primero los más cercanos", "Tap “Near me” to see the closest first")}</small></li>` : "");
  }

  /* ---------- Pines de salud, policía y bomberos en el mapa ---------- */
  const EN_MAPA = ["salud", "eps", "policia", "bomberos"];
  function itemsMapa(nombre, sub) {
    const cab = window.CABECERAS?.[nombre];
    const todos = lista.filter(x => EN_MAPA.includes(x.c));
    const muchos = todos.length > 15;   // Cúcuta, Los Patios, Villa del Rosario…: se van mostrando al acercar
    return todos.map(x => {
      let la = x.la, lo = x.lo;
      // Sin ubicación exacta: cerca del parque principal, marcado como aproximado
      if (x.aprox) { if (!cab) return null; la = cab[0] + (x.c === "salud" ? -0.0005 : 0.0005); lo = cab[1] + (x.c === "salud" ? 0.0008 : -0.0008); }
      const principal = x.u || x.aprox || x.c === "bomberos";   // urgencias, bomberos y los del casco urbano: siempre
      // Siempre: urgencias y hospitales. Al acercar: clínicas, EPS y policía; luego las IPS
      const rango = !muchos || principal || x.s === "Hospital" ? 1 : (x.s === "Clínica" || x.s === "EPS" || x.c === "policia") ? 2 : 3;
      return { ...x, la, lo, rango };
    }).filter(Boolean);
  }
  function fichaMapa(x) {
    const div = document.createElement("div");
    div.className = "sv-ficha";
    div.style.setProperty("--tipo", TIPOS[x.c].color);
    const sub = en() ? SUBTIPO_EN[x.s] || x.s : x.s;
    const detalle = [sub, x.u ? T("urgencias", "emergency room") : ""].filter(Boolean).join(" · ");
    div.innerHTML = `
      <div class="sv-cab">${ins(x.c, 36)}<div><b>${esc(x.n)}</b><small>${esc(detalle)}</small></div></div>
      ${x.aprox ? `<p class="sv-aprox">${T("Ubicación aproximada: queda en el casco urbano, pero aún no está marcada en el mapa. Pregunta en el parque principal o búscala en Google Maps.", "Approximate location: it's in the town center but isn't marked on the map yet. Ask at the main square or search on Google Maps.")}</p>` : ""}
      ${x.d ? `<p>${esc(x.d)}</p>` : ""}
      ${x.h ? `<p>${T("Horario", "Hours")}: ${esc(x.h)}</p>` : ""}
      ${x.c === "eps" ? `<p class="sv-nota">${x.s === "EPS" ? T("Oficina de afiliados: trámites, autorizaciones y asignación de citas.", "Members' office: paperwork, authorizations and booking appointments.") : T("Citas de medicina general. Lleva tu documento y el carné o número de tu EPS.", "General practice appointments. Bring your ID and your EPS details.")} ${T("Para una urgencia ve a un hospital o clínica.", "For an emergency go to a hospital or clinic.")}</p>` : ""}
      <div class="sv-acciones">
        ${x.t ? `<a class="iu-btn" href="${tel(x.t)}">${T("Llamar", "Call")}</a>` : ""}
        ${x.aprox ? `<a class="iu-btn iu-btn--fuerte" target="_blank" rel="noopener" href="${buscarGoogle(x)}">${T("Buscar en Google Maps", "Search on Google Maps")}</a>`
                  : `<button type="button" class="iu-btn iu-btn--fuerte" data-a="ruta">${T("Cómo llegar", "Directions")}</button>`}
      </div>
      <a class="sv-123" href="${tel(123)}">${T("Emergencia: llama gratis al <b>123</b>", "Emergency: call <b>123</b> for free")}</a>`;
    div.querySelector('[data-a="ruta"]')?.addEventListener("click", () => window.Rutas?.trazar(comoLugar(x)));
    return div;
  }
  /* Botón en la leyenda del mapa para mostrar u ocultar estos pines */
  function botonLeyenda() {
    const ley = document.getElementById("leyenda-neg");
    if (!ley) return;
    let b = ley.querySelector(".leyenda-sv");
    if (!b) {
      b = document.createElement("button");
      b.type = "button";
      b.className = "leyenda-sv";
      b.addEventListener("click", () => { const ver = !window.MapaReal.serviciosVisibles(); window.MapaReal.verServicios(ver); marcarLeyenda(ver); });
      ley.appendChild(b);
    }
    b.innerHTML = `${ins("salud", 26)}${ins("policia", 26)}<span class="lsv-txt">${T("Salud y policía", "Health and police")}</span><i aria-hidden="true"></i>`;
    marcarLeyenda(window.MapaReal?.serviciosVisibles?.() !== false);
  }
  function marcarLeyenda(ver) {
    const b = document.querySelector("#leyenda-neg .leyenda-sv");
    if (!b) return;
    b.setAttribute("aria-pressed", ver);
    b.title = ver ? T("Ocultar salud y policía del mapa", "Hide health and police from the map") : T("Mostrar salud y policía en el mapa", "Show health and police on the map");
  }

  async function mostrar(nombre) {
    const panel = document.getElementById("panel");
    const sub = (window.MAPA?.municipios || []).find(m => m.nombre === nombre)?.sub;
    actual = nombre; filtro = null;
    window.MapaReal?.quitarServicio?.();
    lista = await cargar(nombre);
    if (actual !== nombre || !panel) return;
    window.MapaReal?.ponerServicios?.(nombre, itemsMapa(nombre, sub), fichaMapa, marcarLeyenda);
    botonLeyenda();
    panel.querySelector(".info-util")?.remove();
    const det = document.createElement("details");
    det.className = "info-util";
    det.open = abierto;
    det.dataset.sub = sub || "";
    det.innerHTML = htmlBase(nombre, sub);
    (panel.querySelector(".recorrido") || panel.querySelector(".contadores") || panel.lastElementChild).insertAdjacentElement("afterend", det);
    det.addEventListener("toggle", () => { abierto = det.open; });
    det.addEventListener("click", e => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.c) {
        filtro = filtro === b.dataset.c ? null : b.dataset.c; todos = false;
        det.querySelectorAll(".iu-tipos button").forEach(x => x.setAttribute("aria-pressed", x.dataset.c === filtro));
        pintarLista();
        return;
      }
      if (b.dataset.a === "todos") { todos = true; pintarLista(); return; }
      const li = b.closest("li[data-i]"), x = li && lista[+li.dataset.i];
      if (!x) return;
      if (b.dataset.a === "mapa") verEnMapa(x, li);
      else if (b.dataset.a === "ruta") window.Rutas?.trazar(comoLugar(x));
    });
  }
  function verEnMapa(x, li) {
    document.querySelectorAll(".iu-lista li.activo").forEach(e => e.classList.remove("activo"));
    li?.classList.add("activo");
    if (!window.MapaReal?.mostrarServicio?.(comoLugar(x))) return;
    // En el celular el mapa queda arriba del panel: se sube hasta verlo
    const m = document.getElementById("mapa-real");
    if (m && m.getBoundingClientRect().bottom < 80) m.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  document.addEventListener("idioma-cambiado", () => {
    botonLeyenda();
    const det = document.querySelector("#panel .info-util");
    if (!det || !actual) return;
    det.innerHTML = htmlBase(actual, det.dataset.sub);
    pintarLista();
  });

  return { mostrar, cargar, TIPOS, itemsMapa: n => itemsMapa(n, (window.MAPA?.municipios || []).find(m => m.nombre === n)?.sub) };
})();
