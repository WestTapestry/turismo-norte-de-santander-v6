/* ============================================================
   v6 · Mi viaje y recorridos sugeridos
   - Mi viaje: lugares guardados en este celular (hoteles, restaurantes y paradas
     de los recorridos). Se ven en la sección "Mi viaje" de la página, se pueden
     abrir en Google Maps y compartir por WhatsApp o con un enlace (?viaje=…).
   - Recorrido de Anteo: en los municipios que tienen uno (datos-recorridos.js)
     aparece una tarjeta con las paradas en orden; se dibuja en el mapa con el
     camino a pie (rutas de OpenStreetMap) y se puede guardar entero.
   ============================================================ */
window.MiViaje = (function () {
  const CLAVE = "mi-viaje";
  const en = () => window.IDIOMA === "en";
  const T = (es, ing) => (en() ? ing : es);
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const R = () => window.RECORRIDOS || {};

  /* ---------- Guardar en el celular ---------- */
  function leer() { try { const v = JSON.parse(localStorage.getItem(CLAVE)); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function escribir(l) { try { localStorage.setItem(CLAVE, JSON.stringify(l)); } catch (e) {} pintarTodo(); }
  const tiene = id => leer().some(x => x.id === id);
  function guardar(item) { const l = leer(); if (!l.some(x => x.id === item.id)) { l.push({ ...item, cuando: Date.now() }); escribir(l); } }
  function quitar(id) { escribir(leer().filter(x => x.id !== id)); }
  function alternar(item) { if (tiene(item.id)) { quitar(item.id); return false; } guardar(item); return true; }

  /* Lo que se guarda de un hotel o restaurante */
  const deNegocio = n => ({ id: n.id, tipo: n.tipo, nombre: n.nombre, municipio: n.municipio, lat: n.aprox ? null : n.lat, lon: n.aprox ? null : n.lon });
  const deParada = (mpio, i) => { const p = R()[mpio].paradas[i]; return { id: `rec-${mpio}-${i}`, tipo: "Parada", nombre: p.n, municipio: mpio, lat: p.la, lon: p.lo }; };

  const CORAZON = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.3A4.2 4.2 0 0 1 12 7.6a4.2 4.2 0 0 1 7.5 2.6c0 5.7-7.5 10.3-7.5 10.3z"/></svg>`;
  function botonHTML(item, clase = "") {
    const si = tiene(item.id);
    return `<button type="button" class="mv-guardar ${clase}${si ? " guardado" : ""}" data-mv="${esc(item.id)}" aria-pressed="${si}">${CORAZON}<span>${si ? T("En mi viaje", "In my trip") : T("Guardar en mi viaje", "Save to my trip")}</span></button>`;
  }
  /* Un botón de guardar ya pintado: conecta su clic */
  function conectar(boton, item) {
    boton?.addEventListener("click", e => {
      e.stopPropagation();
      const si = alternar(item);
      boton.classList.toggle("guardado", si);
      boton.setAttribute("aria-pressed", si);
      boton.querySelector("span").textContent = si ? T("En mi viaje", "In my trip") : T("Guardar en mi viaje", "Save to my trip");
      if (si) { boton.classList.remove("late"); void boton.offsetWidth; boton.classList.add("late"); avisar(T("Guardado en Mi viaje", "Saved to My trip")); }
    });
  }
  let reloj = null;
  function avisar(texto) {
    let t = document.getElementById("mv-aviso");
    if (!t) { t = document.createElement("div"); t.id = "mv-aviso"; t.className = "mv-aviso"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.innerHTML = `${CORAZON}<span>${esc(texto)}</span><a href="#mi-viaje">${T("Ver", "View")}</a>`;
    t.classList.add("visible");
    clearTimeout(reloj); reloj = setTimeout(() => t.classList.remove("visible"), 2600);
  }

  /* ---------- Enlaces ---------- */
  const enlaceMapa = x => x.lat != null ? `https://www.google.com/maps/search/?api=1&query=${x.lat},${x.lon}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(x.nombre + ", " + x.municipio + ", Norte de Santander, Colombia")}`;
  const b64 = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const deB64 = s => decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/"))));
  const enlaceViaje = l => location.origin + location.pathname + "?viaje=" + b64(JSON.stringify(l.map(x => [x.nombre, x.municipio, x.lat, x.lon, x.tipo])));
  function textoWhatsApp(l) {
    const porMpio = agrupar(l);
    let t = T("Mi viaje por Norte de Santander 🧭\n", "My trip around Norte de Santander 🧭\n");
    for (const [m, xs] of porMpio) { t += `\n*${m}*\n`; xs.forEach(x => (t += `• ${x.nombre}: ${enlaceMapa(x)}\n`)); }
    return t;
  }
  const agrupar = l => { const g = new Map(); l.forEach(x => { if (!g.has(x.municipio)) g.set(x.municipio, []); g.get(x.municipio).push(x); }); return g; };

  /* ---------- Sección "Mi viaje" de la página ---------- */
  function iconoTipo(x) {
    if (window.NEGOCIOS?.[x.tipo]) return window.insigniaNegocio(x.tipo, 34);
    return `<span class="mv-parada-ico" aria-hidden="true">${CORAZON}</span>`;
  }
  function pintarSeccion() {
    const caja = document.getElementById("mi-viaje-caja");
    if (!caja) return;
    const l = leer();
    caja.innerHTML = `
      <div class="seccion__titulo">
        <span class="etiqueta">${T("Mi viaje", "My trip")}</span>
        <h2>${T("Los lugares que guardaste", "The places you saved")}</h2>
        <p>${T("Toca el corazón en un hotel, un restaurante o una parada de los recorridos de Anteo para tenerlos aquí. Se guardan en este celular.", "Tap the heart on a hotel, restaurant or stop of Anteo's walks to keep it here. They're saved on this phone.")}</p>
      </div>
      ${l.length ? `
        <div class="mv-grupos">${[...agrupar(l)].map(([m, xs]) => `
          <div class="mv-grupo"><h3>${esc(m)}</h3><ul>${xs.map(x => `
            <li>${iconoTipo(x)}<div><b>${esc(x.nombre)}</b><small>${esc(nombreTipo(x.tipo))}</small></div>
              <a class="mv-mini" target="_blank" rel="noopener" href="${enlaceMapa(x)}">${T("Mapa", "Map")}</a>
              <button type="button" class="mv-mini mv-quitar" data-quitar="${esc(x.id)}" aria-label="${T("Quitar", "Remove")} ${esc(x.nombre)}">×</button>
            </li>`).join("")}</ul></div>`).join("")}
        </div>
        <div class="mv-acciones">
          <a class="boton" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(textoWhatsApp(l))}">${T("Compartir por WhatsApp", "Share on WhatsApp")}</a>
          <button type="button" class="boton boton--claro" data-a="enlace">${T("Copiar enlace de mi viaje", "Copy my trip link")}</button>
          <button type="button" class="enlace-boton" data-a="vaciar">${T("Vaciar la lista", "Clear the list")}</button>
        </div>`
      : `<div class="mv-vacio"><img src="../multimedia/anteo_leyendo_el_mapa.webp" alt="" loading="lazy"><p>${T("Aún no has guardado nada. Entra a un municipio en el mapa y toca el corazón ♥ de lo que te guste.", "You haven't saved anything yet. Open a town on the map and tap the heart ♥ on anything you like.")}</p><a class="boton" href="#mapa">${T("Ir al mapa", "Go to the map")}</a></div>`}`;
    const n = document.getElementById("mv-n-panel");
    if (n) n.textContent = l.length;
  }
  const nombreTipo = t => ({ Hotel: T("Hotel", "Hotel"), Restaurante: T("Restaurante", "Restaurant"), Parada: T("Parada de un recorrido", "Walk stop") }[t] || t);
  function prepararSeccion() {
    const s = document.getElementById("mi-viaje");
    if (!s) return;
    s.addEventListener("click", async e => {
      const q = e.target.closest("[data-quitar]");
      if (q) { quitar(q.dataset.quitar); refrescarBotones(); return; }
      const b = e.target.closest("[data-a]");
      if (!b) return;
      if (b.dataset.a === "vaciar") { if (confirm(T("¿Quitar todos los lugares de Mi viaje?", "Remove all places from My trip?"))) { escribir([]); refrescarBotones(); } }
      else if (b.dataset.a === "enlace") {
        const url = enlaceViaje(leer());
        if (navigator.share && matchMedia("(pointer: coarse)").matches) { try { await navigator.share({ title: T("Mi viaje", "My trip"), url }); return; } catch (err) { if (err.name === "AbortError") return; } }
        try { await navigator.clipboard.writeText(url); b.textContent = T("¡Enlace copiado!", "Link copied!"); setTimeout(pintarSeccion, 1800); }
        catch (err) { prompt(T("Copia este enlace:", "Copy this link:"), url); }
      }
    });
    pintarSeccion();
  }
  /* Los corazones que ya están en pantalla se ponen al día (al quitar desde la lista) */
  function refrescarBotones() {
    document.querySelectorAll(".mv-guardar[data-mv]").forEach(b => {
      const si = tiene(b.dataset.mv);
      b.classList.toggle("guardado", si); b.setAttribute("aria-pressed", si);
      b.querySelector("span").textContent = si ? T("En mi viaje", "In my trip") : T("Guardar en mi viaje", "Save to my trip");
    });
  }
  function pintarTodo() { pintarSeccion(); }

  /* Llegó un viaje compartido (?viaje=…): se ofrece guardarlo */
  function abrirCompartido(token) {
    let l;
    try { l = JSON.parse(deB64(token)).slice(0, 60).map(([nombre, municipio, lat, lon, tipo], i) => ({ id: "comp-" + b64(nombre + municipio).slice(0, 16) + i, nombre: String(nombre), municipio: String(municipio), lat: typeof lat === "number" ? lat : null, lon: typeof lon === "number" ? lon : null, tipo: ["Hotel", "Restaurante", "Parada"].includes(tipo) ? tipo : "Parada" })); }
    catch (e) { return; }
    if (!l.length) return;
    const d = document.createElement("dialog");
    d.className = "dialogo-pasaporte mv-dialogo";
    d.innerHTML = `<button class="cerrar" type="button" aria-label="${T("Cerrar", "Close")}">×</button>
      <img class="pasaporte-anteo" src="../multimedia/anteo_leyendo_el_mapa.webp" alt="">
      <h2>${T("Te compartieron un viaje", "Someone shared a trip with you")}</h2>
      <ul class="mv-compartido">${l.map(x => `<li><b>${esc(x.nombre)}</b> · ${esc(x.municipio)}</li>`).join("")}</ul>
      <div class="pasaporte-acciones"><button type="button" class="boton" data-a="si">${T("Guardar en mi viaje", "Save to my trip")}</button><button type="button" class="boton boton--claro" data-a="no">${T("Ahora no", "Not now")}</button></div>`;
    document.body.appendChild(d);
    d.addEventListener("click", e => {
      const b = e.target.closest("button");
      if (e.target === d || b?.classList.contains("cerrar") || b?.dataset.a === "no") d.close();
      else if (b?.dataset.a === "si") { const ya = leer(); l.forEach(x => { if (!ya.some(y => y.nombre === x.nombre && y.municipio === x.municipio)) ya.push(x); }); escribir(ya); d.close(); location.hash = "mi-viaje"; }
    });
    d.addEventListener("close", () => d.remove());
    d.showModal ? d.showModal() : d.setAttribute("open", "");
  }

  /* =====================================================================
     RECORRIDO DE ANTEO (tarjeta en el panel del municipio)
     ===================================================================== */
  let rutaCache = {}, recActual = null;
  const metros = (a, b) => Math.hypot((a.la - b.la) * 111320, (a.lo - b.lo) * 111320 * Math.cos(a.la * Math.PI / 180));
  /* Camino a pie entre las paradas (sin las que van en carro); si el servicio falla, líneas rectas */
  async function caminoAPie(mpio) {
    if (rutaCache[mpio]) return rutaCache[mpio];
    const ps = R()[mpio].paradas.filter(p => !p.carro);
    let res = null;
    try {
      const coords = ps.map(p => `${p.lo},${p.la}`).join(";");
      const r = await fetch(`https://routing.openstreetmap.de/routed-foot/route/v1/driving/${coords}?overview=full&geometries=geojson`);
      const j = await r.json();
      if (j.code === "Ok") res = { linea: j.routes[0].geometry, m: j.routes[0].distance, recta: false };
    } catch (e) {}
    if (!res) {
      let m = 0; for (let i = 1; i < ps.length; i++) m += metros(ps[i - 1], ps[i]) * 1.3;
      res = { linea: { type: "LineString", coordinates: ps.map(p => [p.lo, p.la]) }, m, recta: true };
    }
    res.min = Math.round(res.m / 75);   // ~4,5 km/h
    return (rutaCache[mpio] = res);
  }
  const km = m => (m < 1000 ? Math.round(m / 50) * 50 + " m" : (m / 1000).toFixed(1).replace(".", en() ? "." : ",") + " km");
  function enlaceGoogleRecorrido(mpio) {
    const ps = R()[mpio].paradas.filter(p => !p.carro);
    const o = ps[0], d = ps[ps.length - 1], w = ps.slice(1, -1).map(p => `${p.la},${p.lo}`).join("|");
    return `https://www.google.com/maps/dir/?api=1&origin=${o.la},${o.lo}&destination=${d.la},${d.lo}${w ? "&waypoints=" + encodeURIComponent(w) : ""}&travelmode=walking`;
  }
  function htmlRecorrido(mpio, info) {
    const r = R()[mpio], color = getComputedStyle(document.documentElement).getPropertyValue("--c-" + (window.MAPA?.municipios.find(m => m.nombre === mpio)?.sub || "")).trim() || "#0e5c36";
    const aPie = r.paradas.filter(p => !p.carro).length;
    return `<div class="rec-cabeza">
        <img src="../multimedia/anteo_indicando_el_camino.webp" alt="" loading="lazy">
        <div><span class="rec-etq">${T("Recorrido de Anteo", "Anteo's walk")}</span><h4>${esc(T(...r.titulo))}</h4>
        <p class="rec-resumen">${r.paradas.length} ${T("paradas", "stops")}${info ? ` · ${km(info.m)} ${T("a pie", "on foot")} · ${T("unos", "about")} ${info.min < 60 ? info.min + " min" : Math.floor(info.min / 60) + " h " + (info.min % 60) + " min"} ${T("caminando", "walking")}` : ""}</p></div>
      </div>
      <p class="rec-intro">${esc(T(...r.intro))}</p>
      <ol class="rec-paradas" style="--color:${color}">${r.paradas.map((p, i) => `
        <li${p.carro ? ' class="carro"' : ""}><span class="rec-num">${i + 1}</span>
          <div><b>${esc(p.n)}</b>${p.carro ? `<em>${T("en carro", "by car")}</em>` : ""}<small>${esc(T(...p.d))}</small>
          ${botonHTML(deParada(mpio, i), "mv-guardar--chico")}</div></li>`).join("")}
      </ol>
      <p class="rec-almuerzo" id="rec-almuerzo"></p>
      <div class="rec-acciones">
        <button type="button" class="boton" data-r="mapa">${T("Ver el recorrido en el mapa", "See the walk on the map")}</button>
        <a class="boton boton--claro" target="_blank" rel="noopener" href="${enlaceGoogleRecorrido(mpio)}">${T("Abrir en Google Maps", "Open in Google Maps")}</a>
        <button type="button" class="enlace-boton" data-r="todo">${T("Guardar todo en Mi viaje", "Save it all to My trip")}</button>
      </div>
      ${aPie < r.paradas.length ? `<p class="rec-nota">${T("Las paradas “en carro” quedan fuera del centro: no entran en el camino a pie.", "Stops marked “by car” are outside the center and aren't part of the walking route.")}</p>` : ""}`;
  }
  /* Restaurante más cercano a la última parada a pie, para almorzar */
  function sugerirAlmuerzo(mpio) {
    const caja = document.getElementById("rec-almuerzo");
    if (!caja) return;
    const ps = R()[mpio].paradas.filter(p => !p.carro), fin = ps[ps.length - 1];
    const rs = (window.HOSPEDAJE_COMIDA || []).filter(n => n.municipio === mpio && n.tipo === "Restaurante" && !n.aprox)
      .map(n => ({ n, m: metros(fin, { la: n.lat, lo: n.lon }) })).sort((a, b) => a.m - b.m);
    if (!rs.length || rs[0].m > 1500) { caja.remove(); return; }
    const { n, m } = rs[0];
    caja.innerHTML = `${window.insigniaNegocio("Restaurante", 28)}<span>${T("Para almorzar al terminar", "For lunch at the end")}: <b>${esc(n.nombre)}</b> · ${T("a", "")} ${km(m)}${en() ? " away" : ""}</span>`;
    caja.querySelector("b").addEventListener("click", () => window.MapaReal?.enfocar(n));
  }
  async function recorrido(mpio) {
    const panel = document.getElementById("panel");
    recActual = mpio;
    window.MapaReal?.quitarRecorrido?.();
    panel?.querySelector(".recorrido")?.remove();
    // Botón "Mi viaje" en el panel (lleva a la sección de la página)
    const etq = panel?.querySelector(".etiqueta-mpio");
    if (etq && !panel.querySelector(".mv-chip")) etq.insertAdjacentHTML("afterend", `<a class="mv-chip" href="#mi-viaje">${CORAZON}<span>${T("Mi viaje", "My trip")}</span><b id="mv-n-panel">${leer().length}</b></a>`);
    if (!R()[mpio] || !panel) return;
    const card = document.createElement("section");
    card.className = "recorrido";
    card.innerHTML = htmlRecorrido(mpio, rutaCache[mpio]);
    (panel.querySelector(".contadores") || panel.lastElementChild).insertAdjacentElement("afterend", card);
    conectarTarjeta(card, mpio);
    sugerirAlmuerzo(mpio);
    const info = await caminoAPie(mpio);
    if (recActual !== mpio || !card.isConnected) return;
    card.querySelector(".rec-resumen").innerHTML = htmlRecorrido(mpio, info).match(/<p class="rec-resumen">([\s\S]*?)<\/p>/)[1];
  }
  function conectarTarjeta(card, mpio) {
    card.querySelectorAll(".mv-guardar[data-mv]").forEach((b, i) => conectar(b, deParada(mpio, i)));
    card.addEventListener("click", async e => {
      const b = e.target.closest("[data-r]");
      if (!b) return;
      if (b.dataset.r === "todo") {
        R()[mpio].paradas.forEach((_, i) => guardar(deParada(mpio, i)));
        refrescarBotones(); avisar(T("Recorrido guardado en Mi viaje", "Walk saved to My trip"));
      } else if (b.dataset.r === "mapa") {
        const info = await caminoAPie(mpio);
        const r = R()[mpio], color = card.querySelector(".rec-paradas").style.getPropertyValue("--color");
        // Si el mapa de calles aún está cargando, se intenta otra vez un momento después
        let ok = window.MapaReal?.mostrarRecorrido?.(r.paradas, info.linea, color);
        if (!ok) { await new Promise(t => setTimeout(t, 1200)); ok = window.MapaReal?.mostrarRecorrido?.(r.paradas, info.linea, color); }
        if (ok) {
          const m = document.getElementById("mapa-real");
          if (m && m.getBoundingClientRect().bottom < 80) m.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    prepararSeccion();
    const v = new URLSearchParams(location.search).get("viaje");
    if (v) {
      const q = new URLSearchParams(location.search); q.delete("viaje");
      history.replaceState(history.state, "", location.pathname + (q.toString() ? "?" + q : "") + location.hash);
      setTimeout(() => abrirCompartido(v), 900);
    }
  });
  document.addEventListener("idioma-cambiado", () => {
    pintarSeccion();
    const card = document.querySelector("#panel .recorrido");
    if (card && recActual) { const nuevo = card.cloneNode(false); nuevo.innerHTML = htmlRecorrido(recActual, rutaCache[recActual]); card.replaceWith(nuevo); conectarTarjeta(nuevo, recActual); sugerirAlmuerzo(recActual); }
    const chip = document.querySelector("#panel .mv-chip span"); if (chip) chip.textContent = T("Mi viaje", "My trip");
  });

  return { leer, guardar, quitar, tiene, botonHTML, conectar, deNegocio, recorrido, refrescarBotones };
})();
