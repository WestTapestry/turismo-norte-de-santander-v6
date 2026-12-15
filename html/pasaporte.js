/* ============================================================
   v6 · Pasaporte de Anteo

   - Un sello por subregión: se gana al escanear el código QR de Anteo
     en la sede (?subregion=<id>&qr=1&sello=<código>). El código "sello"
     evita que baste con escribir la dirección a mano.
   - Los sellos se guardan en este navegador (localStorage), sin cuentas.
   - Respaldo para no perderlos (p. ej. Safari borra lo guardado si no
     se visita la página en ~7 días):
       · imagen PNG con el pasaporte guardado DENTRO del archivo
         (metadato "PasaporteAnteo") y en un QR dibujado en la imagen;
       · enlace ?pasaporte=<datos firmados>.
   - Contra compartirlos masivamente: cada respaldo lleva la "huella" del
     celular donde se ganaron los sellos (modelo/navegador, pantalla,
     núcleos, zona horaria; se calcula aquí y nunca se envía). Al
     importar, la huella debe coincidir con la del celular actual.
     Sin servidor no es infalible: sirve para un premio simbólico.

   Dos diseños en prueba (el autor elegirá uno):
     · p02 "Los bolsillos de Anteo" (parches bordados en su morral)
     · p03 "Correo de montaña" (estampillas y matasellos)
   Se cambia con los botones de la sección o con ?diseno=p02 / ?diseno=p03.
   Las piezas están en multimedia/pasaporte/ y se colocan con las medidas
   de las fichas técnicas (coordenadas sobre un lienzo de 1080 px de ancho).
   ============================================================ */
window.Pasaporte = (function () {
  const CLAVE = "pasaporte-anteo", METADATO = "PasaporteAnteo", CLAVE_DISENO = "pasaporte-anteo-diseno";
  const SAL = "anteo·nds·2026·oso-de-anteojos";
  const ORDEN = ["metropolitana", "centro", "norte", "occidente", "suroriente", "pamplona"];
  const en = () => window.IDIOMA === "en";
  const T = (es, ing) => (en() ? ing : es);

  /* ---------- Utilidades ---------- */
  // Hash corto (cyrb53) en base 36
  function hash(str, semilla = 0) {
    let h1 = 0xdeadbeef ^ semilla, h2 = 0x41c6ce57 ^ semilla;
    for (let i = 0, ch; i < str.length; i++) { ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }
  const b64 = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const deB64 = s => decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/"))));
  const hoy = () => { const d = new Date(Date.now() - 5 * 3600000); return d.toISOString().slice(0, 10); };   // fecha de Colombia
  const nombreSub = id => (window.SUBREGIONES_PASAPORTE?.[id] || SUBREGIONES?.[id])?.nombre || id;
  const sedeSub = id => SUBREGIONES?.[id]?.sede || "";
  const color = id => getComputedStyle(document.documentElement).getPropertyValue("--c-" + id).trim() || "#0e5c36";
  const MESES = { es: ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"], en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] };
  // "12 dic 2026" en español, "Dec 12, 2026" en inglés
  const fechaBonita = iso => { const [a, m, d] = iso.split("-").map(Number); return en() ? `${MESES.en[m - 1]} ${d}, ${a}` : `${d} ${MESES.es[m - 1]} ${a}`; };
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* Código que va en el QR de cada sede (el mismo cálculo está en qr.html) */
  const codigoSello = id => hash(SAL + "|sello|" + id).slice(0, 7);

  /* Huella del celular: datos que no cambian al girar la pantalla ni al actualizar el navegador */
  function huella() {
    const ua = navigator.userAgent
      .replace(/\d+([._]\d+)+/g, "")             // números de versión (Chrome/120.0.1, OS 17_1…)
      .replace(/(Android|Windows NT|Mac OS X|CPU (iPhone )?OS)\s*[\d._]*/g, "$1")
      .replace(/\s+/g, " ");
    const w = Math.min(screen.width, screen.height), h = Math.max(screen.width, screen.height);
    const zona = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    return hash([ua, w + "x" + h, navigator.hardwareConcurrency || 0, navigator.maxTouchPoints || 0, navigator.platform || "", zona].join("|"), 7);
  }

  /* ---------- Guardar y leer ---------- */
  function leer() {
    try { const p = JSON.parse(localStorage.getItem(CLAVE)); if (p && p.sellos) return p; } catch (e) {}
    return { v: 1, sellos: {} };
  }
  function guardar(p) {
    try { localStorage.setItem(CLAVE, JSON.stringify(p)); } catch (e) {}
    // Pide al navegador que no borre estos datos por falta de espacio (si lo permite)
    navigator.storage?.persist?.().catch(() => {});
  }
  const cuantos = p => ORDEN.filter(id => p.sellos[id]).length;

  /* Datos del respaldo: sellos + huella + firma */
  function empacar(p) {
    const s = {};
    ORDEN.forEach(id => { if (p.sellos[id]) s[id] = p.sellos[id]; });
    const cuerpo = JSON.stringify({ v: 1, h: huella(), s });
    return b64(cuerpo) + "." + hash(SAL + cuerpo, 3);
  }
  /* Devuelve { sellos } o lanza un error con mensaje claro */
  function desempacar(token) {
    const [cuerpo64, firma] = String(token || "").trim().split(".");
    let cuerpo;
    try { cuerpo = deB64(cuerpo64); } catch (e) { throw new Error(T("Ese respaldo está incompleto o dañado.", "That backup is incomplete or damaged.")); }
    if (!firma || hash(SAL + cuerpo, 3) !== firma) throw new Error(T("Ese respaldo fue modificado: no se puede usar.", "That backup was modified: it can't be used."));
    const d = JSON.parse(cuerpo);
    if (d.h !== huella()) throw Object.assign(new Error(T("Este sello se ganó en otro celular. Los sellos de Anteo solo valen en el celular con el que se escanearon los códigos.", "This stamp was earned on another phone. Anteo's stamps only count on the phone that scanned the codes.")), { otroEquipo: true });
    return { sellos: d.s || {} };
  }
  /* Une los sellos importados con los que ya hay. Devuelve cuántos son nuevos */
  function unir(sellos) {
    const p = leer(); let nuevos = 0;
    for (const id of ORDEN) {
      const f = sellos[id];
      if (!f || !/^\d{4}-\d{2}-\d{2}$/.test(f)) continue;
      if (!p.sellos[id]) { p.sellos[id] = f; nuevos++; }
      else if (f < p.sellos[id]) p.sellos[id] = f;   // se queda la fecha más antigua
    }
    guardar(p);
    return nuevos;
  }
  const enlace = p => location.origin + location.pathname + "?pasaporte=" + empacar(p);

  /* ---------- Imagen PNG con el pasaporte adentro ---------- */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = b => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  /* Mete un bloque de texto (tEXt) en el PNG, justo antes del final (IEND) */
  function conMetadato(png, clave, texto) {
    const datos = new TextEncoder().encode(clave + "\0" + texto);
    const tipo = new TextEncoder().encode("tEXt");
    const bloque = new Uint8Array(12 + datos.length), v = new DataView(bloque.buffer);
    v.setUint32(0, datos.length);
    bloque.set(tipo, 4); bloque.set(datos, 8);
    const crcDe = new Uint8Array(4 + datos.length); crcDe.set(tipo); crcDe.set(datos, 4);
    v.setUint32(8 + datos.length, crc32(crcDe));
    const fin = png.length - 12;   // el bloque IEND mide 12 bytes
    const out = new Uint8Array(png.length + bloque.length);
    out.set(png.subarray(0, fin)); out.set(bloque, fin); out.set(png.subarray(fin), fin + bloque.length);
    return out;
  }
  /* Busca el metadato del pasaporte en un PNG */
  function leerMetadato(buf) {
    const b = new Uint8Array(buf), v = new DataView(buf);
    const firmaPng = [137, 80, 78, 71, 13, 10, 26, 10];
    if (!firmaPng.every((x, i) => b[i] === x)) return null;
    for (let i = 8; i + 8 <= b.length;) {
      const largo = v.getUint32(i), tipo = String.fromCharCode(...b.subarray(i + 4, i + 8));
      if (tipo === "tEXt" || tipo === "iTXt") {
        const txt = new TextDecoder().decode(b.subarray(i + 8, i + 8 + largo));
        const [clave, ...resto] = txt.split("\0");
        if (clave === METADATO) return resto.join("\0").replace(/^\0*/, "").replace(/^[^\w-]*/, "");
      }
      if (tipo === "IEND") break;
      i += 12 + largo;
    }
    return null;
  }
  const cargarImg = src => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = src; });
  function lineas(c, texto, ancho) {
    const pal = texto.split(" "), out = []; let l = "";
    for (const p of pal) { const t = l ? l + " " + p : p; if (c.measureText(t).width > ancho && l) { out.push(l); l = p; } else l = t; }
    if (l) out.push(l);
    return out;
  }

  /* =====================================================================
     LOS DOS DISEÑOS
     Coordenadas en píxeles de las fichas técnicas (lienzos de 1080 de ancho)
     ===================================================================== */
  const DIR = "../multimedia/pasaporte/";
  const DISENOS = {
    p02: {
      nombre: ["Los bolsillos de Anteo", "Anteo's pockets"],
      simbolos: {
        metropolitana: ["Torre del Reloj de Cúcuta", "Cúcuta Clock Tower"], centro: ["Rama de café", "Coffee branch"],
        norte: ["Mazorca de cacao", "Cacao pod"], occidente: ["Los Estoraques", "Los Estoraques"],
        suroriente: ["Mora", "Blackberry"], pamplona: ["Frailejón", "Frailejón"],
      },
      coleccion: { alto: 2640, lado: 324, cajas: { metropolitana: [123, 422], centro: [633, 422], norte: [123, 1044], occidente: [633, 1044], suroriente: [123, 1666], pamplona: [633, 1666] } },
      respaldo: {
        lado: 190, cajas: { metropolitana: [145, 365], centro: [445, 365], norte: [745, 365], occidente: [145, 746], suroriente: [445, 746], pamplona: [745, 746] },
        texto: [-31, 188, 252, 126], titulo: [90, 107, 900, 196], qr: [340, 1280, 400],
        letraTitulo: '"Baloo 2", sans-serif', colorTitulo: "#ffffff", colorProgreso: "#f4c21b", nota: [1748, 28],
      },
    },
    p03: {
      nombre: ["Correo de montaña", "Mountain mail"],
      simbolos: {
        metropolitana: ["Templo Histórico de Villa del Rosario", "Historic Temple of Villa del Rosario"], centro: ["Taza de café con cerezas de café", "Coffee cup with coffee cherries"],
        norte: ["Guacamaya verde", "Green macaw"], occidente: ["Columna de la Libertad de los Esclavos de Ocaña", "Ocaña's Monument to the Emancipation of Enslaved People"],
        suroriente: ["Antigua estación del ferrocarril de Bochalema", "Former Bochalema railway station"], pamplona: ["Trucha arcoíris", "Rainbow trout"],
      },
      coleccion: { alto: 2640, lado: 270, cajas: { metropolitana: [126, 405], centro: [126, 722], norte: [126, 1039], occidente: [126, 1356], suroriente: [126, 1673], pamplona: [126, 1990] } },
      respaldo: {
        lado: 198, cajas: { metropolitana: [135, 361], centro: [441, 361], norte: [747, 361], occidente: [135, 743], suroriente: [441, 743], pamplona: [747, 743] },
        texto: [-30, 205, 258, 120], titulo: [79, 92, 922, 220], qr: [340, 1380, 400],
        letraTitulo: "Fraunces, Georgia, serif", colorTitulo: "#083d24", colorProgreso: "#ad3929", nota: [1836, 25],
      },
    },
  };
  function diseno() {
    let d = null;
    try { d = localStorage.getItem(CLAVE_DISENO); } catch (e) {}
    return DISENOS[d] ? d : "p02";
  }
  function elegirDiseno(d) {
    if (!DISENOS[d]) return;
    try { localStorage.setItem(CLAVE_DISENO, d); } catch (e) {}
    pintarSeccion(); pintarLibro();
  }
  const simbolo = (d, id) => T(...DISENOS[d].simbolos[id]);

  /* Ayudas para colocar piezas: posición en % de un lienzo W × H y tamaño de letra relativo al ancho */
  const box = (x, y, w, h, W, H) => `left:${(100 * x / W).toFixed(3)}%;top:${(100 * y / H).toFixed(3)}%;width:${(100 * w / W).toFixed(3)}%;` + (h != null ? `height:${(100 * h / H).toFixed(3)}%;` : "");
  const letra = (n, W) => `font-size:calc(100cqw * ${(n / W).toFixed(5)});`;
  // Texto centrado verticalmente en "yc"
  const texto = (cls, x, yc, w, W, H, tam, contenido) => `<span class="pt ${cls}" style="${box(x, yc, w, null, W, H)}${letra(tam, W)}">${contenido}</span>`;
  // "Salazar de las Palmas" no cabe en una línea del matasellos: se parte después de "de"
  const sedePartida = s => (s.length > 14 ? esc(s).replace(/^(\S+ de) /, "$1<br>") : esc(s));

  /* Matasellos de P03 (tinta + sede + fecha) en la caja x, y, lado de un lienzo W × H */
  function matasellos(id, f, x, y, lado, W, H, clase = "") {
    const k = lado / 1024, largo = sedeSub(id).length > 14;
    return `<span class="pc-matasellos ${clase}" style="${box(x, y, lado, lado, W, H)}">
      <img src="${DIR}p03_matasellos.webp" alt="">
      <span class="ms-sede${largo ? " ms-sede--largo" : ""}" style="${letra((largo ? 75 : 95) * k, W)}">${sedePartida(sedeSub(id))}</span>
      <span class="ms-fecha" style="${letra(81 * k, W)}">${esc(fechaBonita(f))}</span>
    </span>`;
  }
  /* Etiqueta de tela con la fecha (P02) */
  function etiqueta(f, x, y, lado, W, H, clase = "") {
    return `<span class="pc-etiqueta ${clase}" style="${box(x, y, lado, lado, W, H)}">
      <img src="${DIR}p02_etiqueta_fecha.webp" alt=""><span class="et-fecha" style="${letra((en() ? 108 : 124) * lado / 1024, W)}">${esc(fechaBonita(f))}</span>
    </span>`;
  }
  const selloImg = (d, id, x, y, lado, W, H, clase = "") =>
    `<img class="pc-sello ${clase}" src="${DIR}${d}_sello_${id}.webp" alt="${esc(simbolo(d, id))}" style="${box(x, y, lado, lado, W, H)}">`;

  /* ---------- Colección (las páginas con los 6 espacios) ---------- */
  function coleccionP02(p) {
    const C = DISENOS.p02.coleccion, W = 1080, H = C.alto, n = cuantos(p);
    let h = `<img class="pc-fondo" src="${DIR}p02_coleccion_fondo.webp" alt="" width="1080" height="2640">`;
    h += texto("pc-titulo izq", 206, 284, 475, W, H, 68, T("Mis parches", "My patches"));
    h += texto("pc-contador", 662, 284, 260, W, H, 50, T(`${n} de 6`, `${n} of 6`));
    for (const id of ORDEN) {
      const [x, y] = C.cajas[id], f = p.sellos[id];
      if (f) h += selloImg("p02", id, x, y, C.lado, W, H);
      // Nombres largos: Occidente va en dos líneas (se sube un poco) y una sede larga se achica para caber en una línea
      const dosLineas = /\(/.test(nombreSub(id)), sede = sedeSub(id);
      h += texto("pc-sub", x - 26, y + (dosLineas ? 346 : 360), 376, W, H, 36, esc(nombreSub(id)));
      h += texto("pc-sede", x - 23, y + (dosLineas ? 424 : 418), 371, W, H, sede.length > 16 ? 31 : 39, esc(sede));
      h += f ? etiqueta(f, x + 40, y + 366, 244, W, H) : texto("pc-pendiente", x - 26, y + 480, 376, W, H, 35, T("Pendiente", "Pending"));
    }
    h += `<button type="button" class="pc-accion" data-a="imagen" ${n ? "" : "disabled"} style="${box(126, 2320, 828, 176, W, H)}${letra(48, W)}">${T("Guardar respaldo", "Save backup")}</button>`;
    return h;
  }
  function coleccionP03(p) {
    const C = DISENOS.p03.coleccion, W = 1080, H = C.alto, n = cuantos(p);
    let h = `<img class="pc-fondo" src="${DIR}p03_coleccion_fondo.webp" alt="" width="1080" height="2640">`;
    h += texto("pc-titulo izq", 126, 293, 648, W, H, 72, T("Mis estampillas", "My stamps"));
    h += texto("pc-contador", 774, 296, 240, W, H, 48, T(`${n} de 6`, `${n} of 6`));
    for (const id of ORDEN) {
      const [x, y] = C.cajas[id], f = p.sellos[id];
      const tx = f ? 513 : 435, tw = f ? 466 : 530;
      if (f) h += selloImg("p03", id, x, y, C.lado, W, H) + matasellos(id, f, 309, y + 69, 246, W, H);
      h += texto("pc-sub izq", tx, y + 52, tw, W, H, 40, esc(nombreSub(id)));
      h += texto("pc-sede izq", tx, y + 124, tw, W, H, sedeSub(id).length > 16 ? 39 : 47, esc(sedeSub(id)));
      h += f ? texto("pc-fecha izq", 579, y + 222, 400, W, H, 38, esc(fechaBonita(f)))
             : texto("pc-pendiente izq", 435, y + 223, 530, W, H, 38, T("Pendiente", "Pending"));
    }
    h += `<button type="button" class="pc-accion" data-a="imagen" ${n ? "" : "disabled"} style="${box(111, 2327, 892, 190, W, H)}${letra(48, W)}">${T("Guardar respaldo", "Save backup")}</button>`;
    return h;
  }

  /* ---------- Premio (6 de 6) ---------- */
  function premioHTML(d) {
    if (d === "p02") return `<div class="pas-premio pas-premio--p02">
      <h3>${T("¡Completaste las 6 subregiones!", "You visited all 6 subregions!")}</h3>
      <p class="pas-premio__sub">${T("Explorador de Norte de Santander", "Norte de Santander Explorer")} · ${T("Tu morral está completo", "Your backpack is complete")}</p>
      <img class="pas-premio__img" src="${DIR}p02_premio.webp" alt="${T("Anteo muestra su morral con los 6 parches", "Anteo shows his backpack with all 6 patches")}">
      <div class="pas-premio__oso">
        <img src="${DIR}p02_parche_oso.webp" alt="${T("Parche especial: oso de anteojos del Parque Nacional Natural Tamá", "Bonus patch: spectacled bear of Tamá National Natural Park")}">
        <p><b>${T("Parche especial del PNN Tamá", "Tamá National Natural Park bonus patch")}</b>${T("Cuidemos los bosques del Tamá, hogar del oso de anteojos.", "Let's protect the forests of Tamá, home of the spectacled bear.")}</p>
      </div>
    </div>`;
    return `<div class="pas-premio pas-premio--p03">
      <h3>${T("¡Completaste las 6 subregiones!", "You visited all 6 subregions!")}</h3>
      <p class="pas-premio__sub">${T("Explorador de Norte de Santander", "Norte de Santander Explorer")} · ${T("Tu postal está completa", "Your postcard is complete")}</p>
      <img class="pas-premio__img" src="${DIR}p03_premio.webp" alt="${T("Postal con las 6 estampillas de Norte de Santander", "Postcard with the 6 stamps of Norte de Santander")}">
    </div>`;
  }

  /* ---------- Portada (la tarjeta de la sección) ---------- */
  function anteoHTML() {
    // Safari/iPhone no muestra la transparencia del WebM: ahí va el WebP animado (como en la portada de la página)
    const esSafari = /^((?!chrome|android|crios|fxios|edg).)*safari/i.test(navigator.userAgent);
    const video = document.createElement("video");
    if (esSafari || !video.canPlayType('video/webm; codecs="vp9"'))
      return `<img class="pp-anteo" src="../multimedia/anteo_saludando_sin_fondo.webp" alt="" loading="lazy">`;
    return `<video class="pp-anteo" autoplay loop muted playsinline poster="../multimedia/anteo_saludando_sin_fondo_cuadro.webp" aria-hidden="true"><source src="../multimedia/anteo_saludando_sin_fondo.webm" type="video/webm"></video>`;
  }
  function portadaHTML(d, p) {
    const n = cuantos(p), idioma = en() ? "en" : "es";
    const titulo = T("Pasaporte de Anteo · Norte de Santander", "Anteo's Passport · Norte de Santander");
    if (d === "p02") return `<div class="pas-portada pas-portada--p02">
        ${anteoHTML()}
        <img class="pp-titulo" src="${DIR}p02_titulo_${idioma}.webp" alt="${titulo}">
        <img class="pp-bolsillo" src="${DIR}p02_portada_bolsillo.webp" alt="">
        <p class="pp-progreso">${T("Mi morral", "My backpack")} · <b>${n}/6</b></p>
        <button type="button" class="pp-boton" data-a="abrir">${T("Abrir el morral", "Open the backpack")} <span aria-hidden="true">→</span></button>
      </div>`;
    return `<div class="pas-portada pas-portada--p03">
        <img class="pp-titulo" src="${DIR}p03_titulo_${idioma}.webp" alt="${titulo}">
        ${anteoHTML()}
        <p class="pp-progreso">${T("Mis estampillas", "My stamps")} · <b>${n}/6</b></p>
        <button type="button" class="pp-boton" data-a="abrir">${T("Ver mi colección", "View my collection")} <span aria-hidden="true">→</span></button>
      </div>`;
  }
  function selectorHTML(d) {
    return `<div class="pas-diseno" role="group" aria-label="${T("Diseño del pasaporte", "Passport design")}">
      <span>${T("Prueba de diseño", "Design test")}</span>
      ${Object.keys(DISENOS).map(k => `<button type="button" data-diseno="${k}" aria-pressed="${k === d}">${T(...DISENOS[k].nombre)}</button>`).join("")}
    </div>`;
  }

  /* Abre una ventana <dialog>; en navegadores viejos sin showModal() se muestra igual */
  function mostrar(d) {
    if (!d.close) d.close = () => d.removeAttribute("open");
    if (d.open) return;
    if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", "");
  }

  /* ---------- Libro: ventana con la colección completa ---------- */
  function abrirLibro() {
    let d = document.getElementById("pasaporte-libro");
    if (!d) {
      d = document.createElement("dialog");
      d.id = "pasaporte-libro";
      document.body.appendChild(d);
      d.addEventListener("click", e => {
        if (e.target === d) return d.close();
        const b = e.target.closest("[data-a]");
        if (!b || b.disabled) return;
        if (b.dataset.a === "imagen") descargarImagen(null, b);
        else if (b.dataset.a === "enlace") compartirEnlace(b);
        else if (b.dataset.a === "cerrar") d.close();
      });
    }
    pintarLibro();
    mostrar(d);
    d.scrollTop = 0;
  }
  function pintarLibro() {
    const d = document.getElementById("pasaporte-libro");
    if (!d) return;
    const p = leer(), n = cuantos(p), dis = diseno();
    d.className = "pas-libro pas-libro--" + dis;
    d.setAttribute("aria-label", T("Pasaporte de Anteo", "Anteo's Passport"));
    d.innerHTML = `<div class="pas-libro__barra"><b>${T("Pasaporte de Anteo", "Anteo's Passport")}</b>
        <button class="cerrar" type="button" data-a="cerrar" aria-label="${T("Cerrar", "Close")}">×</button></div>
      <div class="pas-coleccion pas-coleccion--${dis}">${dis === "p02" ? coleccionP02(p) : coleccionP03(p)}</div>
      ${n === 6 ? premioHTML(dis) : ""}
      <div class="pas-libro__pie">
        <button type="button" class="boton boton--claro" data-a="enlace" ${n ? "" : "disabled"}>${T("Guardar enlace de respaldo", "Save backup link")}</button>
        <p>${n ? T("Guarda la imagen o el enlace: si el navegador borra tus datos, con ellos recuperas tus sellos en este celular.", "Keep the image or the link: if your browser clears its data, they restore your stamps on this phone.")
               : T("Aún no tienes sellos. Busca a Anteo en las 6 sedes y escanea su código QR.", "You don't have any stamps yet. Find Anteo in the 6 main towns and scan his QR code.")}</p>
      </div>`;
  }

  /* ---------- Respaldo: imagen PNG de 1080 × 1920 con el diseño elegido ---------- */
  async function crearImagen() {
    const p = leer(), dis = diseno(), R = DISENOS[dis].respaldo, W = 1080, H = 1920, n = cuantos(p);
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const c = cv.getContext("2d");
    await Promise.all(['700 60px "Baloo 2"', "700 60px Fraunces", "700 24px Nunito", "800 24px Nunito"].map(f => document.fonts?.load(f))).catch(() => {});
    const [fondo, ...sellos] = await Promise.all([
      cargarImg(`${DIR}${dis}_respaldo_fondo.webp`).catch(() => null),
      ...ORDEN.map(id => (p.sellos[id] ? cargarImg(`${DIR}${dis}_sello_${id}.webp`).catch(() => null) : null)),
    ]);
    c.fillStyle = "#fbf7ec"; c.fillRect(0, 0, W, H);
    if (fondo) c.drawImage(fondo, 0, 0, W, H);
    c.textAlign = "center"; c.textBaseline = "middle";
    // Título y progreso
    const [tx, ty, tw, th] = R.titulo;
    c.fillStyle = R.colorTitulo; c.font = `700 64px ${R.letraTitulo}`;
    c.fillText(T("Pasaporte de Anteo", "Anteo's Passport"), tx + tw / 2, ty + th * 0.4);
    c.fillStyle = R.colorProgreso; c.font = "800 36px Nunito, sans-serif";
    c.fillText(n === 6 ? T("¡Completo! · Norte de Santander", "Complete! · Norte de Santander") : T(`${n} de 6 sellos · Norte de Santander`, `${n} of 6 stamps · Norte de Santander`), tx + tw / 2, ty + th * 0.76);
    // Sellos y su texto (subregión, sede, fecha)
    ORDEN.forEach((id, i) => {
      const [x, y] = R.cajas[id], f = p.sellos[id];
      if (sellos[i]) c.drawImage(sellos[i], x, y, R.lado, R.lado);
      const [dx, dy, ew, eh] = R.texto, ex = x + dx, ey = y + dy;
      c.font = "700 24px Nunito, sans-serif";
      const sub = lineas(c, nombreSub(id).replace(/ \(.+\)/, ""), ew - 10).slice(0, 2);
      const filas = [...sub.map(t => [t, "#1e2b24", 700]), [sedeSub(id), "#0e5c36", 800], [f ? fechaBonita(f) : T("Pendiente", "Pending"), f ? "#1e2b24" : "#7a6a4f", 700]];
      const y0 = ey + eh / 2 - ((filas.length - 1) * 27) / 2;
      filas.forEach(([t, col, peso], k) => { c.fillStyle = col; c.font = `${peso} 24px Nunito, sans-serif`; c.fillText(t, ex + ew / 2, y0 + k * 27); });
    });
    // QR con el enlace de respaldo (por si la imagen pierde el metadato al enviarla),
    // dentro del cuadro blanco reservado, con margen blanco y módulos de tamaño entero.
    // La librería del QR se carga solo ahora (no pesa al abrir la página)
    if (!window.qrcode) await new Promise(ok => { const s = document.createElement("script"); s.src = "qrcode.js"; s.onload = s.onerror = ok; document.head.appendChild(s); });
    try {
      const q = qrcode(0, "L"); q.addData(enlace(p)); q.make();
      const [qx, qy, ql] = R.qr, m = q.getModuleCount(), t = Math.floor(ql / (m + 8)), lado = t * m;
      const ox = qx + Math.floor((ql - lado) / 2), oy = qy + Math.floor((ql - lado) / 2);
      c.fillStyle = "#fff"; c.fillRect(qx, qy, ql, ql);
      c.fillStyle = "#083d24";
      for (let a = 0; a < m; a++) for (let b = 0; b < m; b++) if (q.isDark(a, b)) c.fillRect(ox + b * t, oy + a * t, t, t);
    } catch (e) { console.warn("QR del pasaporte:", e); }
    c.fillStyle = "#083d24"; c.font = `800 ${R.nota[1]}px Nunito, sans-serif`;
    c.fillText(T("Escanea este código para recuperar tus sellos", "Scan this code to restore your stamps"), W / 2, R.nota[0]);
    const blob = await new Promise(ok => cv.toBlob(ok, "image/png"));
    const png = new Uint8Array(await blob.arrayBuffer());
    return new Blob([conMetadato(png, METADATO, empacar(p))], { type: "image/png" });
  }
  async function descargarImagen(_destacado, boton) {
    if (boton) boton.classList.add("trabajando");
    try {
      const blob = await crearImagen();
      const nombre = "pasaporte-anteo.png";
      const archivo = new File([blob], nombre, { type: "image/png" });
      // En el celular: menú de compartir (guardar en fotos, enviar como documento…). Si no se puede, descarga normal
      if (navigator.canShare?.({ files: [archivo] }) && matchMedia("(pointer: coarse)").matches) {
        try { await navigator.share({ files: [archivo], title: T("Pasaporte de Anteo", "Anteo's Passport") }); return; } catch (e) { if (e.name === "AbortError") return; }
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = nombre;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    } finally { if (boton) boton.classList.remove("trabajando"); }
  }
  async function compartirEnlace(boton) {
    const url = enlace(leer());
    const texto = T("Mi Pasaporte de Anteo (respaldo para recuperar mis sellos)", "My Anteo Passport (backup to restore my stamps)");
    if (navigator.share && matchMedia("(pointer: coarse)").matches) { try { await navigator.share({ title: texto, url }); return; } catch (e) { if (e.name === "AbortError") return; } }
    try { await navigator.clipboard.writeText(url); avisar(boton, T("¡Enlace copiado!", "Link copied!")); }
    catch (e) { prompt(T("Copia este enlace:", "Copy this link:"), url); }
  }
  function avisar(boton, texto) {
    if (!boton) return;
    const antes = boton.innerHTML;
    boton.textContent = texto; boton.classList.add("hecho");
    setTimeout(() => { boton.innerHTML = antes; boton.classList.remove("hecho"); }, 2000);
  }

  /* ---------- Importar (imagen o enlace) ---------- */
  function tokenDeTexto(t) {
    t = String(t || "").trim();
    const m = t.match(/[?&]pasaporte=([\w.-]+)/);
    if (m) return m[1];
    if (/^[\w-]+\.[\w]+$/.test(t)) return t;
    return null;
  }
  async function importarArchivo(file) {
    const buf = await file.arrayBuffer();
    let token = leerMetadato(buf);
    // Sin metadato (p. ej. la imagen se envió como foto por WhatsApp): se intenta leer el QR dibujado
    if (!token && "BarcodeDetector" in window) {
      try {
        const det = new BarcodeDetector({ formats: ["qr_code"] });
        const res = await det.detect(await createImageBitmap(file));
        for (const r of res) { token = tokenDeTexto(r.rawValue); if (token) break; }
      } catch (e) {}
    }
    if (!token) throw new Error(T("En esa imagen no encontré un sello de Anteo. Usa la imagen que descargaste de esta página (si la enviaste por WhatsApp, mándala como documento) o abre el enlace de respaldo.", "I couldn't find an Anteo stamp in that image. Use the image you downloaded from this page (if you sent it on WhatsApp, send it as a document) or open the backup link."));
    return importarToken(token);
  }
  function importarToken(token) {
    const { sellos } = desempacar(token);
    return unir(sellos);
  }

  /* ---------- Ventana (sello nuevo, importación, errores) ---------- */
  function dialogo(html, clase = "") {
    let d = document.getElementById("dialogo-pasaporte");
    if (!d) { d = document.createElement("dialog"); d.id = "dialogo-pasaporte"; document.body.appendChild(d); }
    d.className = "dialogo-pasaporte " + clase;
    d.innerHTML = `<button class="cerrar" type="button" aria-label="${T("Cerrar", "Close")}">×</button>` + html;
    d.querySelector(".cerrar").addEventListener("click", () => d.close());
    d.addEventListener("click", e => { if (e.target === d) d.close(); }, { once: true });
    mostrar(d);
    return d;
  }
  /* Escena animada del sello recién ganado (tiempos de las fichas técnicas) */
  function escenaHTML(dis, id, f) {
    if (dis === "p02") {
      const W = 420, H = 460;
      return `<div class="pas-sellar pas-sellar--p02" style="aspect-ratio:${W}/${H}">
        <span class="ps-parche" style="${box(48, 0, 324, 324, W, H)}">
          <img src="${DIR}p02_sello_${id}.webp" alt="${esc(simbolo(dis, id))}">
          <svg class="ps-costura" viewBox="0 0 1024 1024" aria-hidden="true"><polygon pathLength="1" points="273,100 751,100 958,512 751,924 273,924 66,512" stroke="${color(id)}"/></svg>
        </span>
        ${etiqueta(f, 88, 290, 244, W, H, "ps-etiqueta")}
      </div>`;
    }
    const W = 460, H = 340;
    return `<div class="pas-sellar pas-sellar--p03" style="aspect-ratio:${W}/${H}">
      ${selloImg("p03", id, 30, 20, 270, W, H, "ps-estampilla")}
      ${matasellos(id, f, 213, 89, 246, W, H, "ps-matasellos")}
    </div>`;
  }
  function felicitar(id, yaLoTenia) {
    const p = leer(), n = cuantos(p), dis = diseno();
    const titulo = yaLoTenia ? T("Ya tienes este sello", "You already have this stamp")
      : n === 6 ? T("¡Pasaporte completo!", "Passport complete!")
      : dis === "p02" ? T("¡Parche ganado!", "Patch earned!") : T("¡Estampilla ganada!", "Stamp earned!");
    const d = dialogo(`
      ${escenaHTML(dis, id, p.sellos[id])}
      <div class="ps-titulo"><img class="ps-anteo" src="../multimedia/anteo_pulgar_arriba.webp" alt=""><h2>${titulo}</h2></div>
      <p><b>${esc(nombreSub(id))}</b> · ${T("sede", "main town")} ${esc(sedeSub(id))}</p>
      <p class="pasaporte-progreso">${n === 6 ? T("Conseguiste los 6 sellos de Norte de Santander. ¡Eres un explorador de verdad!", "You got all 6 stamps of Norte de Santander. You're a true explorer!") : T(`Llevas ${n} de 6 sellos. Busca a Anteo en las otras sedes.`, `You have ${n} of 6 stamps. Find Anteo in the other main towns.`)}</p>
      ${n === 6 ? premioHTML(dis) : ""}
      <div class="pasaporte-acciones">
        <button type="button" class="boton" data-a="ver">${dis === "p02" ? T("Ver mi morral", "See my backpack") : T("Ver mi colección", "See my collection")}</button>
        <button type="button" class="boton boton--claro" data-a="imagen">${T("Guardar respaldo (imagen)", "Save backup (image)")}</button>
      </div>
      <button type="button" class="enlace-boton" data-a="enlace">${T("Guardar enlace de respaldo", "Save backup link")}</button>
      <p class="pasaporte-nota">${T("Guarda la imagen o el enlace: si el navegador borra tus datos, con ellos recuperas tus sellos en este celular.", "Keep the image or the link: if your browser clears its data, they restore your stamps on this phone.")}</p>`,
      "dialogo-pasaporte--sello dialogo-pasaporte--" + dis);
    d.querySelector('[data-a="imagen"]').addEventListener("click", e => descargarImagen(id, e.currentTarget));
    d.querySelector('[data-a="enlace"]').addEventListener("click", e => compartirEnlace(e.currentTarget));
    d.querySelector('[data-a="ver"]').addEventListener("click", () => { d.close(); abrirLibro(); });
  }
  function resultadoImportar(nuevos, error) {
    if (error) {
      dialogo(`<img class="pasaporte-anteo" src="../multimedia/anteo_pensando.webp" alt=""><h2>${error.otroEquipo ? T("Ese sello no es de este celular", "That stamp isn't from this phone") : T("No pude importar el sello", "I couldn't import the stamp")}</h2><p>${esc(error.message)}</p>`, "dialogo-pasaporte--error");
      return;
    }
    const n = cuantos(leer());
    dialogo(`<img class="pasaporte-anteo" src="../multimedia/anteo_pulgar_arriba.webp" alt="">
      <h2>${nuevos ? T(`¡Recuperaste ${nuevos} ${nuevos === 1 ? "sello" : "sellos"}!`, `You restored ${nuevos} ${nuevos === 1 ? "stamp" : "stamps"}!`) : T("Ya tenías esos sellos", "You already had those stamps")}</h2>
      <p>${T(`Tu pasaporte tiene ${n} de 6 sellos.`, `Your passport has ${n} of 6 stamps.`)}</p>`, "dialogo-pasaporte--ok");
  }

  /* ---------- Sección "Pasaporte de Anteo" ---------- */
  function pintarSeccion() {
    const p = leer(), dis = diseno(), n = cuantos(p);
    // Botón del encabezado (siempre visible, también en el celular)
    const bn = document.getElementById("boton-pasaporte-n"), bb = document.getElementById("boton-pasaporte");
    if (bn) bn.textContent = n + "/6";
    if (bb) bb.setAttribute("aria-label", T(`Mi pasaporte: ${n} de 6 sellos`, `My passport: ${n} of 6 stamps`));
    const caja = document.getElementById("pasaporte-portada");
    if (!caja) return;
    caja.innerHTML = portadaHTML(dis, p);
    const sel = document.getElementById("pasaporte-diseno");
    if (sel) sel.innerHTML = selectorHTML(dis);
  }
  function prepararSeccion() {
    document.getElementById("boton-pasaporte")?.addEventListener("click", abrirLibro);
    const s = document.getElementById("pasaporte");
    if (!s) return;
    s.addEventListener("click", e => {
      const b = e.target.closest("[data-a], [data-diseno]");
      if (!b) return;
      if (b.dataset.diseno) elegirDiseno(b.dataset.diseno);
      else if (b.dataset.a === "abrir") abrirLibro();
    });
    const archivo = s.querySelector("#pasaporte-archivo");
    s.querySelector('[data-a="importar"]').addEventListener("click", () => archivo.click());
    archivo.addEventListener("change", async () => {
      const f = archivo.files[0]; archivo.value = "";
      if (!f) return;
      try { resultadoImportar(await importarArchivo(f)); } catch (e) { resultadoImportar(0, e); }
      pintarSeccion();
    });
    s.querySelector("#pasaporte-pegar").addEventListener("submit", e => {
      e.preventDefault();
      const campo = e.currentTarget.querySelector("input"), token = tokenDeTexto(campo.value);
      try {
        if (!token) throw new Error(T("Pega el enlace completo de respaldo de tu pasaporte.", "Paste the full backup link of your passport."));
        resultadoImportar(importarToken(token)); campo.value = "";
      } catch (err) { resultadoImportar(0, err); }
      pintarSeccion();
    });
    pintarSeccion();
  }

  /* ---------- Al abrir la página ---------- */
  // Se leen ya (antes de que el mapa reescriba la dirección)
  const params = new URLSearchParams(location.search);
  const llegada = { sub: params.get("subregion"), qr: params.get("qr") === "1", sello: params.get("sello"), pasaporte: params.get("pasaporte"), diseno: params.get("diseno") };
  if (DISENOS[llegada.diseno]) { try { localStorage.setItem(CLAVE_DISENO, llegada.diseno); } catch (e) {} }
  function limpiarDireccion() {
    const q = new URLSearchParams(location.search);
    ["sello", "pasaporte", "diseno"].forEach(k => q.delete(k));
    const s = q.toString();
    history.replaceState(history.state, "", location.pathname + (s ? "?" + s : "") + location.hash);
  }
  // 1) Llegó escaneando el QR de una sede con su código de sello: el sello se guarda YA, antes de pintar nada,
  //    para que ningún fallo de la parte visual impida ganarlo
  let selloNuevo = null;
  if (llegada.qr && ORDEN.includes(llegada.sub) && llegada.sello === codigoSello(llegada.sub)) {
    const p = leer(), ya = !!p.sellos[llegada.sub];
    if (!ya) { p.sellos[llegada.sub] = hoy(); guardar(p); }
    selloNuevo = { id: llegada.sub, ya };
  }
  document.addEventListener("DOMContentLoaded", () => {
    try { prepararSeccion(); } catch (e) { console.error("Pasaporte:", e); }
    limpiarDireccion();
    if (selloNuevo) {
      setTimeout(() => {   // después de la entrada al mapa
        try { felicitar(selloNuevo.id, selloNuevo.ya); }
        catch (e) { console.error("Pasaporte:", e); alert(T("¡Ganaste el sello de ", "You earned the stamp of ") + nombreSub(selloNuevo.id) + "!"); }
      }, 1400);
    }
    // 2) Abrió un enlace de respaldo
    else if (llegada.pasaporte) {
      setTimeout(() => { try { resultadoImportar(importarToken(llegada.pasaporte)); } catch (e) { resultadoImportar(0, e); } pintarSeccion(); }, 800);
    }
  });
  document.addEventListener("idioma-cambiado", () => { pintarSeccion(); pintarLibro(); });

  return { leer, huella, codigoSello, empacar, desempacar, crearImagen, leerMetadato, importarArchivo, importarToken, descargarImagen, felicitar, pintarSeccion, abrirLibro, elegirDiseno };
})();
