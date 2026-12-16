/* ============================================================
   v6 · Información útil (datos fijos). Investigación del 16/12/2026.
   - Los servicios con ubicación exacta (hospitales, policía, droguerías, cajeros,
     gasolina, terminales…) están en datos/utiles/<municipio>.json, sacados de
     OpenStreetMap; se descargan solo al abrir cada municipio.
   - Aquí van: líneas de emergencia nacionales, la E.S.E. (red pública de salud)
     que atiende cada municipio, el hospital de referencia de cada subregión,
     los km por carretera desde Cúcuta y consejos por subregión.
   Fuentes: Policía Nacional y CRC (líneas), red de prestadores del Fomag para
   Norte de Santander (oct. 2025), sitio de la E.S.E. Hospital Regional Norte,
   Cancillería (horario del Puente Simón Bolívar, 2024) y cálculo de rutas de
   OpenStreetMap (km). La Secretaría de Turismo debe validarlo antes de publicar.
   ============================================================ */
window.DATOS_UTILES = {
  emergencias: [
    { num: "123", es: "Emergencias", en: "Emergencies", principal: true },
    { num: "119", es: "Bomberos", en: "Fire department" },
    { num: "132", es: "Cruz Roja", en: "Red Cross" },
    { num: "144", es: "Defensa Civil", en: "Civil Defense" },
    { num: "#767", es: "Policía de Carreteras", en: "Highway police" },
    { num: "155", es: "Orientación a mujeres", en: "Women's helpline" },
  ],

  /* E.S.E. pública que atiende cada municipio (red de prestadores Fomag 2025 y E.S.E. Hospital Regional Norte) */
  redSalud: {
    "Cúcuta": "E.S.E. IMSALUD", "Villa del Rosario": "E.S.E. Hospital Jorge Cristo Sahium", "Los Patios": "E.S.E. Hospital Local de Los Patios",
    "El Zulia": "E.S.E. Hospital Juan Luis Londoño", "San Cayetano": "E.S.E. Hospital Regional Centro", "Puerto Santander": "E.S.E. Hospital Regional Norte",
    "Salazar de las Palmas": "E.S.E. Hospital Regional Centro", "Arboledas": "E.S.E. Hospital Regional Centro", "Gramalote": "E.S.E. Hospital Regional Centro",
    "Lourdes": "E.S.E. Hospital Regional Centro", "Villa Caro": "E.S.E. Hospital Regional Centro",
    "Sardinata": "E.S.E. Hospital Regional Norte", "Bucarasica": "E.S.E. Hospital Regional Norte", "El Tarra": "E.S.E. Hospital Regional Norte", "Tibú": "E.S.E. Hospital Regional Norte",
    "Ocaña": "E.S.E. Hospital Emiro Quintero Cañizares", "Hacarí": "E.S.E. Hospital Emiro Quintero Cañizares", "San Calixto": "E.S.E. Hospital Emiro Quintero Cañizares",
    "Ábrego": "E.S.E. Hospital Regional Noroccidental", "Convención": "E.S.E. Hospital Regional Noroccidental", "El Carmen": "E.S.E. Hospital Regional Noroccidental",
    "Teorama": "E.S.E. Hospital Regional Noroccidental", "Cáchira": "E.S.E. Hospital Regional Occidente", "La Esperanza": "E.S.E. Hospital Regional Occidente",
    "La Playa de Belén": "E.S.E. Hospital Isabel Celis Yáñez",
    "Chinácota": "E.S.E. Hospital Regional Suroriental", "Bochalema": "E.S.E. Hospital Regional Suroriental", "Durania": "E.S.E. Hospital Regional Suroriental",
    "Labateca": "E.S.E. Hospital Regional Suroriental", "Ragonvalia": "E.S.E. Hospital Regional Suroriental", "Toledo": "E.S.E. Hospital Regional Suroriental",
    "Herrán": "E.S.E. Joaquín Emiro Escobar", "Pamplona": "E.S.E. Hospital San Juan de Dios de Pamplona",
  },

  /* Hospital de referencia de cada subregión (el de mayor complejidad cercano) */
  referencia: {
    metropolitana: { nombre: "Hospital Universitario Erasmo Meoz", lugar: "Cúcuta" },
    centro: { nombre: "E.S.E. Hospital Regional Centro", lugar: "Gramalote" },
    norte: { nombre: "E.S.E. Hospital Regional Norte", lugar: "Tibú" },
    occidente: { nombre: "E.S.E. Hospital Emiro Quintero Cañizares", lugar: "Ocaña" },
    suroriente: { nombre: "E.S.E. Hospital Regional Suroriental", lugar: "Chinácota" },
    pamplona: { nombre: "E.S.E. Hospital San Juan de Dios", lugar: "Pamplona" },
  },

  /* Km por carretera desde Cúcuta hasta el casco urbano (rutas de OpenStreetMap) */
  kmDesdeCucuta: {"Cúcuta":0,"Ábrego":170,"Arboledas":77,"Bochalema":48,"Bucarasica":90,"Cácota":107,"Cáchira":132,"Chinácota":45,"Cucutilla":95,"Durania":50,"El Zulia":14,"Gramalote":47,"Hacarí":224,"Herrán":87,"Labateca":111,"La Esperanza":183,"Los Patios":11,"Lourdes":68,"Mutiscua":104,"Ocaña":199,"Pamplona":77,"Pamplonita":67,"Puerto Santander":58,"Ragonvalia":63,"Salazar de las Palmas":54,"San Calixto":242,"San Cayetano":21,"Santiago":31,"Sardinata":72,"Santo Domingo de Silos":122,"Villa Caro":101,"Villa del Rosario":11,"Chitagá":122,"Convención":235,"El Carmen":243,"Teorama":237,"Tibú":115,"Toledo":96,"El Tarra":185,"La Playa de Belén":221},

  /* Consejos por subregión (además de los generales) */
  consejos: {
    metropolitana: [
      ["Frontera con Venezuela: para cruzar necesitas tu documento y pasar por Migración Colombia (CENAF de La Parada, en Villa del Rosario). El Puente Simón Bolívar atiende de 5:00 a. m. a 8:00 p. m. Confirma el horario antes de ir.",
       "Border with Venezuela: to cross you need your ID or passport and to go through Migración Colombia (CENAF at La Parada, Villa del Rosario). The Simón Bolívar Bridge is open 5:00 a.m. to 8:00 p.m. Check the hours before you go."],
      ["Aeropuerto Internacional Camilo Daza (CUC), en Cúcuta.", "Camilo Daza International Airport (CUC), in Cúcuta."],
    ],
    occidente: [["Aeropuerto Aguas Claras (OCV), en Ocaña.", "Aguas Claras Airport (OCV), in Ocaña."]],
    pamplona: [["Clima frío de montaña: lleva abrigo e impermeable, sobre todo de noche.", "Cold mountain weather: bring a jacket and a raincoat, especially at night."]],
  },
  generales: [
    ["Para llamar a un teléfono fijo desde el celular marca 607 + el número.", "To call a landline from a mobile phone dial 607 + the number."],
    ["Antes de salir a carretera, pregunta por el estado de las vías en la línea #767.", "Before a road trip, check road conditions by calling #767."],
  ],
};
