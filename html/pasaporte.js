/* ============================================================
   v6 · Pasaporte de Anteo (diseño PROVISIONAL: se cambiará por la
   propuesta que elija el autor; la lógica de aquí se conserva).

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
   ============================================================ */
window.Pasaporte = (function () {
  const CLAVE = "pasaporte-anteo", METADATO = "PasaporteAnteo";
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
  const fechaBonita = iso => { const [a, m, d] = iso.split("-").map(Number); return `${d} ${MESES[en() ? "en" : "es"][m - 1]} ${a}`; };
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
  /* Dibuja un sello (círculo con el color de la subregión y la cara de Anteo) */
  function dibujarSello(c, x, y, r, id, fecha, cara) {
    c.save();
    if (fecha) {
      c.fillStyle = color(id); c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
      c.strokeStyle = "rgba(255,255,255,.85)"; c.lineWidth = r * 0.06; c.setLineDash([r * 0.12, r * 0.08]);
      c.beginPath(); c.arc(x, y, r * 0.86, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
      if (cara) { c.save(); c.beginPath(); c.arc(x, y - r * 0.08, r * 0.5, 0, Math.PI * 2); c.fillStyle = "#fff"; c.fill(); c.clip(); c.drawImage(cara, x - r * 0.5, y - r * 0.58, r, r); c.restore(); }
      c.fillStyle = "#fff"; c.textAlign = "center"; c.font = `800 ${r * 0.17}px Nunito, sans-serif`;
      c.fillText(fechaBonita(fecha).toUpperCase(), x, y + r * 0.66);
    } else {
      c.strokeStyle = "#cfc4a6"; c.lineWidth = r * 0.05; c.setLineDash([r * 0.14, r * 0.1]);
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
      c.fillStyle = "#cfc4a6"; c.textAlign = "center"; c.font = `800 ${r * 0.6}px "Baloo 2", sans-serif`; c.fillText("?", x, y + r * 0.2);
    }
    c.restore();
  }
  function lineas(c, texto, ancho) {
    const pal = texto.split(" "), out = []; let l = "";
    for (const p of pal) { const t = l ? l + " " + p : p; if (c.measureText(t).width > ancho && l) { out.push(l); l = p; } else l = t; }
    if (l) out.push(l);
    return out;
  }
  /* Crea la imagen (1080 × 1350). "destacado": el sello recién ganado, en grande */
  async function crearImagen(destacado) {
    const p = leer(), W = 1080, H = 1350;
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const c = cv.getContext("2d");
    await document.fonts?.ready;
    const cara = await cargarImg("../multimedia/anteo_cara.webp").catch(() => null);
    const anteo = await cargarImg("../multimedia/anteo_celebrando.webp").catch(() => null);
    // Fondo
    c.fillStyle = "#fbf7ec"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#0e5c36"; c.fillRect(0, 0, W, 210);
    c.fillStyle = "#f4c21b"; c.fillRect(0, 210, W, 10);
    c.fillStyle = "#fff"; c.textAlign = "left";
    c.font = '800 70px "Baloo 2", sans-serif'; c.fillText(T("Pasaporte de Anteo", "Anteo's Passport"), 60, 112);
    c.font = "700 34px Nunito, sans-serif"; c.fillStyle = "rgba(255,255,255,.85)";
    c.fillText(T("Norte de Santander · Turismo por subregiones", "Norte de Santander · Tourism by subregion"), 60, 165);
    if (anteo) c.drawImage(anteo, W - 250, 22, 200, 200);
    let y0 = 270;
    if (destacado && p.sellos[destacado]) {
      // Sello grande
      dibujarSello(c, W / 2, y0 + 190, 180, destacado, p.sellos[destacado], cara);
      c.fillStyle = "#083d24"; c.textAlign = "center"; c.font = '800 52px "Baloo 2", sans-serif';
      lineas(c, nombreSub(destacado), 900).forEach((l, i) => c.fillText(l, W / 2, y0 + 440 + i * 56));
      c.fillStyle = "#5d6b63"; c.font = "700 32px Nunito, sans-serif";
      c.fillText(T("Sede: ", "Main town: ") + sedeSub(destacado), W / 2, y0 + 500 + (lineas(c, nombreSub(destacado), 900).length - 1) * 56);
      y0 += 590;
    } else y0 += 20;
    // Los 6 sellos en pequeño
    const r = destacado ? 62 : 120, cols = destacado ? 6 : 3, paso = destacado ? 160 : 320;
    const x0 = W / 2 - ((cols - 1) * paso) / 2;
    ORDEN.forEach((id, i) => {
      const x = x0 + (i % cols) * paso, y = y0 + r + Math.floor(i / cols) * (r * 2 + 110);
      dibujarSello(c, x, y, r, id, p.sellos[id], cara);
      if (!destacado) {
        c.fillStyle = "#083d24"; c.textAlign = "center"; c.font = '800 28px "Baloo 2", sans-serif';
        lineas(c, nombreSub(id).replace(/ \(.+\)/, ""), 290).slice(0, 2).forEach((l, k) => c.fillText(l, x, y + r + 40 + k * 30));
      }
    });
    // Progreso
    const n = cuantos(p);
    c.fillStyle = "#0e5c36"; c.textAlign = "left"; c.font = '800 46px "Baloo 2", sans-serif';
    c.fillText(n === 6 ? T("¡Pasaporte completo! 6 de 6", "Passport complete! 6 of 6") : T(`${n} de 6 sellos`, `${n} of 6 stamps`), 60, H - 150);
    c.fillStyle = "#5d6b63"; c.font = "700 26px Nunito, sans-serif";
    lineas(c, T("Guarda esta imagen: con ella recuperas tus sellos en este mismo celular.", "Keep this image: it restores your stamps on this same phone."), 640).forEach((l, i) => c.fillText(l, 60, H - 100 + i * 32));
    // QR con el enlace de respaldo (por si la imagen pierde el metadato al enviarla).
    // La librería del QR se carga solo ahora (no pesa al abrir la página)
    if (!window.qrcode) await new Promise(ok => { const s = document.createElement("script"); s.src = "qrcode.js"; s.onload = s.onerror = ok; document.head.appendChild(s); });
    try {
      const q = qrcode(0, "L"); q.addData(enlace(p)); q.make();
      const m = q.getModuleCount(), lado = 230, t = lado / m, qx = W - lado - 60, qy = H - lado - 50;
      c.fillStyle = "#fff"; c.fillRect(qx - 12, qy - 12, lado + 24, lado + 24);
      c.fillStyle = "#083d24";
      for (let a = 0; a < m; a++) for (let b = 0; b < m; b++) if (q.isDark(a, b)) c.fillRect(qx + b * t, qy + a * t, Math.ceil(t), Math.ceil(t));
    } catch (e) { console.warn("QR del pasaporte:", e); }
    const blob = await new Promise(ok => cv.toBlob(ok, "image/png"));
    const png = new Uint8Array(await blob.arrayBuffer());
    return new Blob([conMetadato(png, METADATO, empacar(p))], { type: "image/png" });
  }
  async function descargarImagen(destacado) {
    const blob = await crearImagen(destacado);
    const nombre = "pasaporte-anteo" + (destacado ? "-" + destacado : "") + ".png";
    const archivo = new File([blob], nombre, { type: "image/png" });
    // En el celular: menú de compartir (guardar en fotos, enviar como documento…). Si no se puede, descarga normal
    if (navigator.canShare?.({ files: [archivo] }) && matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ files: [archivo], title: T("Pasaporte de Anteo", "Anteo's Passport") }); return; } catch (e) { if (e.name === "AbortError") return; }
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = nombre;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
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
    if (!d) { d = document.createElement("dialog"); d.id = "dialogo-pasaporte"; d.className = "dialogo-pasaporte"; document.body.appendChild(d); }
    d.className = "dialogo-pasaporte " + clase;
    d.innerHTML = `<button class="cerrar" type="button" aria-label="${T("Cerrar", "Close")}">×</button>` + html;
    d.querySelector(".cerrar").addEventListener("click", () => d.close());
    d.addEventListener("click", e => { if (e.target === d) d.close(); }, { once: true });
    if (!d.open) d.showModal();
    return d;
  }
  function selloHTML(id, fecha, grande) {
    return `<div class="sello ${fecha ? "ganado" : "vacio"} ${grande ? "sello--grande" : ""}" style="--color:${color(id)}">
      ${fecha ? `<img src="../multimedia/anteo_cara.webp" alt=""><small>${esc(fechaBonita(fecha))}</small>` : "<span>?</span>"}
    </div>`;
  }
  function felicitar(id, yaLoTenia) {
    const p = leer(), n = cuantos(p);
    const d = dialogo(`
      ${selloHTML(id, p.sellos[id], true)}
      <h2>${yaLoTenia ? T("Ya tienes este sello", "You already have this stamp") : n === 6 ? T("¡Pasaporte completo!", "Passport complete!") : T("¡Nuevo sello!", "New stamp!")}</h2>
      <p><b>${esc(nombreSub(id))}</b> · ${T("sede", "main town")} ${esc(sedeSub(id))}</p>
      <p class="pasaporte-progreso">${n === 6 ? T("Conseguiste los 6 sellos de Norte de Santander. ¡Eres un explorador de verdad!", "You got all 6 stamps of Norte de Santander. You're a true explorer!") : T(`Llevas ${n} de 6 sellos. Busca a Anteo en las otras sedes.`, `You have ${n} of 6 stamps. Find Anteo in the other main towns.`)}</p>
      <div class="pasaporte-acciones">
        <button type="button" class="boton" data-a="imagen">${T("Guardar mi sello (imagen)", "Save my stamp (image)")}</button>
        <button type="button" class="boton boton--claro" data-a="enlace">${T("Guardar enlace de respaldo", "Save backup link")}</button>
      </div>
      <p class="pasaporte-nota">${T("Guarda la imagen o el enlace: si el navegador borra tus datos, con ellos recuperas tus sellos en este celular.", "Keep the image or the link: if your browser clears its data, they restore your stamps on this phone.")}</p>
      <a class="enlace-boton" href="#pasaporte" data-a="ver">${T("Ver mi pasaporte", "See my passport")}</a>`, "dialogo-pasaporte--sello");
    d.querySelector('[data-a="imagen"]').addEventListener("click", e => descargarImagen(id));
    d.querySelector('[data-a="enlace"]').addEventListener("click", e => compartirEnlace(e.currentTarget));
    d.querySelector('[data-a="ver"]').addEventListener("click", () => d.close());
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
    const caja = document.getElementById("pasaporte-sellos");
    if (!caja) return;
    const p = leer(), n = cuantos(p);
    caja.innerHTML = ORDEN.map(id => `<li>${selloHTML(id, p.sellos[id])}<b>${esc(nombreSub(id).replace(/ \(.+\)/, ""))}</b><small>${p.sellos[id] ? esc(sedeSub(id)) + " · " + esc(fechaBonita(p.sellos[id])) : T("Escanea a Anteo en ", "Scan Anteo in ") + esc(sedeSub(id))}</small></li>`).join("");
    document.getElementById("pasaporte-progreso").innerHTML = `<b>${n}</b> ${T("de 6 sellos", "of 6 stamps")}<span class="barra"><span style="width:${(n / 6) * 100}%"></span></span>`;
    document.querySelectorAll("[data-pasaporte-necesita]").forEach(b => (b.disabled = n === 0));
  }
  function prepararSeccion() {
    const s = document.getElementById("pasaporte");
    if (!s) return;
    s.querySelector('[data-a="imagen"]').addEventListener("click", () => descargarImagen(null));
    s.querySelector('[data-a="enlace"]').addEventListener("click", e => compartirEnlace(e.currentTarget));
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
  const llegada = { sub: params.get("subregion"), qr: params.get("qr") === "1", sello: params.get("sello"), pasaporte: params.get("pasaporte") };
  function limpiarDireccion() {
    const q = new URLSearchParams(location.search);
    ["sello", "pasaporte"].forEach(k => q.delete(k));
    const s = q.toString();
    history.replaceState(history.state, "", location.pathname + (s ? "?" + s : "") + location.hash);
  }
  document.addEventListener("DOMContentLoaded", () => {
    prepararSeccion();
    limpiarDireccion();
    // 1) Llegó escaneando el QR de una sede con su código de sello
    if (llegada.qr && ORDEN.includes(llegada.sub) && llegada.sello === codigoSello(llegada.sub)) {
      const p = leer(), ya = !!p.sellos[llegada.sub];
      if (!ya) { p.sellos[llegada.sub] = hoy(); guardar(p); }
      pintarSeccion();
      setTimeout(() => felicitar(llegada.sub, ya), 1400);   // después de la entrada al mapa
    }
    // 2) Abrió un enlace de respaldo
    else if (llegada.pasaporte) {
      setTimeout(() => { try { resultadoImportar(importarToken(llegada.pasaporte)); } catch (e) { resultadoImportar(0, e); } pintarSeccion(); }, 800);
    }
  });
  document.addEventListener("idioma-cambiado", pintarSeccion);

  return { leer, huella, codigoSello, empacar, desempacar, crearImagen, leerMetadato, importarArchivo, importarToken, descargarImagen, felicitar, pintarSeccion };
})();
