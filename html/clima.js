/* ============================================================
   v6 · Clima de hoy en el municipio elegido
   - Se pide solo al entrar a un municipio, para su casco urbano
     (datos-cabeceras.js), al servicio gratuito Open-Meteo (sin clave).
     No se envía nada de la persona: solo las coordenadas del pueblo.
   - Muestra un iconito con la temperatura dentro del botón "← Subregión"
     y, en el saludo de Anteo, una frase al azar según la temperatura
     (frases-clima.js) + un complemento según el pronóstico de las
     próximas 6 horas (lluvia, tormenta, niebla, viento, sol fuerte…).
   - Se guarda 20 minutos por municipio para no pedirlo a cada rato.
   ============================================================ */
window.Clima = (function () {
  const MINUTOS = 20, cache = {};
  let actual = null;   // { nombre, datos, azar: [r1, r2] }

  const ICONOS = {
    sol: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.6" fill="#f4c21b"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" stroke="#f4a62a" stroke-width="2" stroke-linecap="round"/></svg>',
    luna: '<svg viewBox="0 0 24 24"><path d="M19.5 14.6A8 8 0 0 1 9.4 4.5a8 8 0 1 0 10.1 10.1z" fill="#ffe7a3" stroke="#e0b94a" stroke-width="1.4"/></svg>',
    solNube: '<svg viewBox="0 0 24 24"><circle cx="9" cy="9" r="3.8" fill="#f4c21b"/><path d="M9 2.4v1.8M2.4 9h1.8M4.3 4.3l1.3 1.3M13.7 4.3l-1.3 1.3" stroke="#f4a62a" stroke-width="1.8" stroke-linecap="round"/><path d="M8 19.5h9.5a3.6 3.6 0 0 0 .3-7.2 5 5 0 0 0-9.5 1.2A3 3 0 0 0 8 19.5z" fill="#fff" stroke="#9fb0c4" stroke-width="1.5"/></svg>',
    nube: '<svg viewBox="0 0 24 24"><path d="M6.5 19h11a4 4 0 0 0 .4-8 5.6 5.6 0 0 0-10.7 1.4A3.4 3.4 0 0 0 6.5 19z" fill="#eef2f7" stroke="#8a9bb0" stroke-width="1.6"/></svg>',
    lluvia: '<svg viewBox="0 0 24 24"><path d="M6.5 15h11a4 4 0 0 0 .4-8 5.6 5.6 0 0 0-10.7 1.4A3.4 3.4 0 0 0 6.5 15z" fill="#eef2f7" stroke="#8a9bb0" stroke-width="1.6"/><path d="M8.5 17.5l-1 3M12.5 17.5l-1 3M16.5 17.5l-1 3" stroke="#2563eb" stroke-width="1.8" stroke-linecap="round"/></svg>',
    tormenta: '<svg viewBox="0 0 24 24"><path d="M6.5 14h11a4 4 0 0 0 .4-8 5.6 5.6 0 0 0-10.7 1.4A3.4 3.4 0 0 0 6.5 14z" fill="#dfe5ee" stroke="#6f7f94" stroke-width="1.6"/><path d="M12.8 13.5l-2.6 4.2h2.8l-1.6 4" fill="none" stroke="#f4a62a" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    niebla: '<svg viewBox="0 0 24 24"><path d="M3.5 9h17M5.5 13h13M3.5 17h17" stroke="#8a9bb0" stroke-width="2" stroke-linecap="round"/></svg>'
  };
  const esLluvia = c => (c >= 51 && c <= 67) || (c >= 80 && c <= 82);
  const esTormenta = c => c >= 95;
  function icono(d) {
    const c = d.codigo;
    if (esTormenta(c)) return ICONOS.tormenta;
    if (esLluvia(c)) return ICONOS.lluvia;
    if (c === 45 || c === 48) return ICONOS.niebla;
    if (c === 3) return ICONOS.nube;
    if (c === 2) return d.esDia ? ICONOS.solNube : ICONOS.nube;
    return d.esDia ? ICONOS.sol : ICONOS.luna;
  }

  /* ---------- Pedir el clima ---------- */
  async function pedir(nombre) {
    const c = window.CABECERAS?.[nombre];
    if (!c) throw new Error("sin cabecera");
    const g = cache[nombre];
    if (g && Date.now() - g.hora < MINUTOS * 60000) return g.datos;
    const url = "https://api.open-meteo.com/v1/forecast?latitude=" + c[0] + "&longitude=" + c[1] + "&elevation=" + c[2] +
      "&current=temperature_2m,apparent_temperature,weather_code,is_day,wind_speed_10m" +
      "&hourly=precipitation_probability,weather_code&daily=temperature_2m_max,temperature_2m_min,uv_index_max" +
      "&timezone=America%2FBogota&forecast_days=2";
    const r = await fetch(url);
    if (!r.ok) throw new Error("HTTP " + r.status);
    const j = await r.json();
    const ahora = j.current, h = j.hourly;
    // Próximas 6 horas, desde la hora actual (horas de Colombia)
    const i0 = Math.max(0, h.time.findIndex(t => t >= ahora.time.slice(0, 13) + ":00"));
    const prox = h.time.slice(i0 + 1, i0 + 7).map((t, k) => ({ hora: +t.slice(11, 13), prob: h.precipitation_probability[i0 + 1 + k] ?? 0, codigo: h.weather_code[i0 + 1 + k] }));
    const datos = {
      temp: ahora.temperature_2m, sens: ahora.apparent_temperature, codigo: ahora.weather_code, esDia: !!ahora.is_day,
      viento: ahora.wind_speed_10m, max: j.daily.temperature_2m_max[0], min: j.daily.temperature_2m_min[0], uv: j.daily.uv_index_max[0], prox
    };
    cache[nombre] = { hora: Date.now(), datos };
    return datos;
  }

  /* ---------- Qué decir ---------- */
  function rango(d) {
    if (d.temp >= 35 || d.sens >= 38) return "extremo";
    if (d.temp >= 29) return "caluroso";
    if (d.temp >= 24) return "calido";
    if (d.temp >= 18) return "templado";
    if (d.temp >= 13) return "fresco";
    if (d.temp >= 8) return "frio";
    return "helado";
  }
  /* Situación del pronóstico (la más importante primero). Devuelve { clave, hora, prob } o null */
  function situacion(d, azar) {
    const tormenta = d.prox.find(p => esTormenta(p.codigo) && p.prob >= 40);
    const segura = d.prox.find(p => p.prob >= 60);
    const maxP = d.prox.reduce((m, p) => (p.prob > m.prob ? p : m), { prob: 0 });
    if (esTormenta(d.codigo)) return { clave: "tormentaYa" };
    if (esLluvia(d.codigo)) return { clave: "lloviendo" };
    if (tormenta) return { clave: "tormenta", hora: tormenta.hora, prob: tormenta.prob };
    if (segura) return { clave: "lluviaSegura", hora: segura.hora, prob: segura.prob };
    if (d.codigo === 45 || d.codigo === 48) return { clave: "niebla" };
    if (maxP.prob >= 30) return { clave: "lluviaPosible", hora: maxP.hora, prob: maxP.prob };
    if (d.viento >= 30) return { clave: "viento" };
    if (d.esDia && d.uv >= 8 && d.codigo <= 2) return { clave: "solFuerte" };
    if (!d.esDia) return { clave: "noche" };
    if (d.codigo === 3) return { clave: "nublado" };
    if (d.codigo <= 1 || azar < 0.5) return { clave: "despejado" };
    return null;
  }
  const grados = (n, en) => Math.round(n) + " °C";
  function textoHora(h, en) {
    const h12 = h % 12 || 12;
    return en ? h12 + (h < 12 ? " a.m." : " p.m.") : h12 + (h < 12 ? " a. m." : " p. m.");
  }
  function frase(nombre, d, azar, en) {
    const L = en ? "en" : "es";
    const lista = FRASES_CLIMA[L][rango(d)], s = situacion(d, azar[2]);
    let t = lista[Math.floor(azar[0] * lista.length)];
    if (s) { const cs = COMPLEMENTOS_CLIMA[L][s.clave]; t += " " + cs[Math.floor(azar[1] * cs.length)]; }
    return t.replaceAll("{mpio}", nombre).replaceAll("{temp}", grados(d.temp)).replaceAll("{sens}", grados(d.sens))
      .replaceAll("{max}", grados(d.max)).replaceAll("{min}", grados(d.min))
      .replaceAll("{hora}", s?.hora != null ? textoHora(s.hora, en) : "").replaceAll("{prob}", (s?.prob ?? 0) + " %")
      .replace(/(m\.)\./g, "$1");   // "4 p. m.." → "4 p. m."
  }

  /* ---------- Pintar ---------- */
  function pintar() {
    if (!actual || typeof mpioActivo === "undefined" || actual.nombre !== mpioActivo) return;
    const { nombre, datos: d, azar } = actual, en = window.IDIOMA === "en";
    // 1) Iconito + temperatura en el botón "← Subregión"
    const volver = document.getElementById("volver");
    if (volver?.classList.contains("visible")) {
      let chip = volver.querySelector(".clima-chip");
      if (!chip) { chip = document.createElement("span"); chip.className = "clima-chip"; volver.appendChild(chip); }
      chip.innerHTML = icono(d) + "<b>" + Math.round(d.temp) + "°</b>";
      chip.title = (en ? "Now in " : "Ahora en ") + nombre + ": " + grados(d.temp);
    }
    // 2) Frase de Anteo en el saludo del municipio
    const burbuja = document.querySelector("#panel .saludo-anteo p");
    if (burbuja) {
      let caja = burbuja.querySelector(".clima-anteo");
      if (!caja) { caja = document.createElement("span"); caja.className = "clima-anteo"; burbuja.appendChild(caja); }
      const dato = en
        ? `Now ${grados(d.temp)} · feels like ${grados(d.sens)} · high ${Math.round(d.max)}° / low ${Math.round(d.min)}°`
        : `Ahora ${grados(d.temp)} · se siente como ${grados(d.sens)} · máx. ${Math.round(d.max)}° / mín. ${Math.round(d.min)}°`;
      caja.innerHTML = `<span class="clima-dato">${icono(d)}<small>${escapar(dato)}</small></span><span class="clima-frase">${escapar(frase(nombre, d, azar, en))}</span>`;
      caja.setAttribute("translate", "no");
    }
  }

  async function mostrar(nombre) {
    try {
      const datos = await pedir(nombre);
      // Frase nueva cada vez que se entra al municipio; al cambiar de idioma se mantiene la "misma" (mismo sorteo)
      actual = { nombre, datos, azar: [Math.random(), Math.random(), Math.random()] };
      pintar();
    } catch (e) { console.warn("Clima:", e.message); }
  }
  // Al cambiar de idioma se vuelve a escribir la frase en el idioma nuevo
  document.addEventListener("idioma-cambiado", pintar);

  return { mostrar, pedir, rango, situacion, frase, olvidar: () => { actual = null; } };
})();
