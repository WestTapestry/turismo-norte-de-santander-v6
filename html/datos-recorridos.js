/* ============================================================
   v6 · Recorridos sugeridos por Anteo (uno por municipio, por ahora 8).
   Paradas con ubicación exacta de OpenStreetMap (16/12/2026); textos cortos
   escritos para la página. "carro": esa parada queda lejos del centro y se
   llega en carro o taxi (no entra en el camino a pie).
   La Secretaría de Turismo debe revisar textos y paradas antes de publicar;
   cuando mande sus sitios turísticos, los recorridos se arman con esos datos.
   ============================================================ */
window.RECORRIDOS = {
  "Cúcuta": {
    titulo: ["El centro de Cúcuta a pie", "Downtown Cúcuta on foot"],
    intro: ["Un paseo corto por el corazón de la ciudad: plazas, edificios republicanos y la Torre del Reloj.", "A short walk through the heart of the city: squares, republican-style buildings and the Clock Tower."],
    paradas: [
      { n: "Parque Santander", la: 7.8863, lo: -72.50428, d: ["La plaza principal de Cúcuta, con la estatua del General Santander y frente a la Catedral de San José.", "Cúcuta's main square, with the statue of General Santander, facing San José Cathedral."] },
      { n: "Palacio de la Gobernación", la: 7.88324, lo: -72.50281, d: ["Sede del gobierno de Norte de Santander, un edificio de estilo republicano.", "Seat of the Norte de Santander government, a republican-style building."] },
      { n: "Torre del Reloj", la: 7.88406, lo: -72.50175, d: ["Hoy es un centro cultural y uno de los símbolos de la ciudad.", "Now a cultural center and one of the city's landmarks."] },
      { n: "Parque Colón", la: 7.88485, lo: -72.50081, d: ["Parque arborizado para descansar a la sombra antes de almorzar.", "A leafy park to rest in the shade before lunch."] },
    ],
  },
  "Villa del Rosario": {
    titulo: ["Cuna de la Gran Colombia", "Birthplace of Gran Colombia"],
    intro: ["Aquí nació el General Santander y en 1821 se reunió el Congreso que dio origen a la Gran Colombia.", "General Santander was born here, and in 1821 the Congress that created Gran Colombia met here."],
    paradas: [
      { n: "Museo Casa Natal del General Santander", la: 7.83358, lo: -72.46255, d: ["La casa donde nació Francisco de Paula Santander en 1792, hoy museo.", "The house where Francisco de Paula Santander was born in 1792, now a museum."] },
      { n: "Parque Grancolombiano", la: 7.83047, lo: -72.46268, d: ["Parque histórico que reúne los lugares del Congreso de 1821.", "Historic park that brings together the sites of the 1821 Congress."] },
      { n: "Casa de la Bagatela", la: 7.82973, lo: -72.46339, d: ["Casa colonial que sirvió de sede al gobierno durante el Congreso de 1821.", "Colonial house that served as the seat of government during the 1821 Congress."] },
      { n: "Templo Histórico", la: 7.82949, lo: -72.46261, d: ["Las ruinas del templo donde sesionó el Congreso de Cúcuta y se firmó la Constitución de 1821.", "The ruins of the church where the Congress of Cúcuta met and the 1821 Constitution was signed."] },
    ],
  },
  "Salazar de las Palmas": {
    titulo: ["Salazar, tierra del café", "Salazar, land of coffee"],
    intro: ["Un paseo corto por el pueblo que se conoce como la cuna del café en Colombia.", "A short stroll through the town known as the cradle of coffee in Colombia."],
    paradas: [
      { n: "Parque principal", la: 7.77297, lo: -72.81207, d: ["El centro del pueblo: buen punto para un café de la región.", "The heart of town: a good place for a cup of local coffee."] },
      { n: "Capilla Nuestra Señora de Belén", la: 7.77349, lo: -72.81287, d: ["Pequeña capilla junto al templo principal.", "A small chapel next to the main church."] },
      { n: "Templo San Pablo", la: 7.77373, lo: -72.81389, d: ["La iglesia principal, el gran símbolo de Salazar.", "The main church, Salazar's great landmark."] },
    ],
  },
  "Sardinata": {
    titulo: ["Una vuelta por Sardinata", "A walk around Sardinata"],
    intro: ["El parque principal y su iglesia, para conocer el pueblo sede de la Subregión Norte.", "The main square and its church, to get to know the main town of the Northern Subregion."],
    paradas: [
      { n: "Parque principal", la: 8.08405, lo: -72.80185, d: ["Plaza con los monumentos del pueblo y el letrero “Yo amo Sardinata”.", "Square with the town's monuments and the “I love Sardinata” sign."] },
      { n: "Iglesia de San Martín", la: 8.08451, lo: -72.80158, d: ["La iglesia principal, frente al parque.", "The main church, facing the square."] },
      { n: "Mirador", la: 8.19623, lo: -72.72854, carro: true, d: ["Mirador en las afueras, con vista a las montañas. Se llega en carro.", "Lookout outside town with mountain views. Reached by car."] },
    ],
  },
  "Ocaña": {
    titulo: ["Ocaña histórica", "Historic Ocaña"],
    intro: ["La ciudad de la Convención de 1828: plazas, templos coloniales y museos.", "The city of the 1828 Convention: squares, colonial churches and museums."],
    paradas: [
      { n: "Museo Antón García de Bonilla", la: 8.23836, lo: -73.35332, d: ["Casona colonial con piezas de la historia de Ocaña.", "Colonial mansion with pieces of Ocaña's history."] },
      { n: "Columna de la Libertad de los Esclavos", la: 8.23543, lo: -73.35386, d: ["Monumento a la abolición de la esclavitud, en la Plaza 29 de Mayo.", "Monument to the abolition of slavery, in 29 de Mayo Square."] },
      { n: "Catedral de Santa Ana", la: 8.23462, lo: -73.35388, d: ["La catedral de Ocaña, junto a la plaza principal.", "Ocaña's cathedral, by the main square."] },
      { n: "Complejo Histórico de la Gran Convención", la: 8.23224, lo: -73.35486, d: ["El Templo de San Francisco, donde se reunió la Convención de Ocaña en 1828.", "San Francisco Church, where the Ocaña Convention met in 1828."] },
      { n: "Santuario del Agua de la Virgen", la: 8.21356, lo: -73.38215, carro: true, d: ["Santuario de la devoción a la Virgen de Torcoroma, patrona de Ocaña. Se llega en carro o taxi.", "Shrine of devotion to the Virgin of Torcoroma, Ocaña's patron saint. Reached by car or taxi."] },
    ],
  },
  "La Playa de Belén": {
    titulo: ["La Playa y Los Estoraques", "La Playa and Los Estoraques"],
    intro: ["Pueblo patrimonio de calles blancas y, a pocos pasos, las columnas de roca de Los Estoraques.", "A heritage town of white streets and, a short walk away, the rock columns of Los Estoraques."],
    paradas: [
      { n: "Parque principal", la: 8.21371, lo: -73.2382, d: ["El centro del pueblo, rodeado de casas blancas.", "The heart of town, surrounded by white houses."] },
      { n: "Parroquia San José", la: 8.21403, lo: -73.23799, d: ["La iglesia del pueblo, frente al parque.", "The town church, facing the square."] },
      { n: "Área Natural Única Los Estoraques", la: 8.21982, lo: -73.23666, d: ["Columnas y cuevas de roca formadas por la erosión. Consulta antes si está abierta al público.", "Rock columns and caves shaped by erosion. Check beforehand whether it is open to visitors."] },
    ],
  },
  "Bochalema": {
    titulo: ["Bochalema y sus miradores", "Bochalema and its lookouts"],
    intro: ["Del parque principal a los miradores del pueblo, y una cascada para terminar.", "From the main square to the town's lookouts, with a waterfall to finish."],
    paradas: [
      { n: "Parque El Samán", la: 7.61221, lo: -72.64704, d: ["El parque principal de Bochalema.", "Bochalema's main square."] },
      { n: "Iglesia Sagrado Corazón de Jesús", la: 7.61286, lo: -72.64829, d: ["La iglesia del pueblo.", "The town church."] },
      { n: "Mirador de Cristo Rey", la: 7.61169, lo: -72.65034, d: ["Subida corta con vista sobre el pueblo.", "A short climb with a view over town."] },
      { n: "Mirador de Ini", la: 7.61757, lo: -72.65521, d: ["Otro punto alto para ver el valle.", "Another high point to see the valley."] },
      { n: "Cascada La Peronía", la: 7.61935, lo: -72.68164, carro: true, d: ["Cascada en las afueras: ve en carro y camina el último tramo.", "Waterfall outside town: drive there and walk the last stretch."] },
    ],
  },
  "Pamplona": {
    titulo: ["Pamplona colonial y sus museos", "Colonial Pamplona and its museums"],
    intro: ["Una de las ciudades más antiguas del país (1549): iglesias, casonas y museos en pocas cuadras. Lleva abrigo.", "One of the oldest cities in the country (1549): churches, mansions and museums within a few blocks. Bring a jacket."],
    paradas: [
      { n: "Parque Águeda Gallardo", la: 7.37641, lo: -72.64822, d: ["La plaza principal, nombrada por la heroína del 4 de julio de 1810.", "The main square, named after the heroine of July 4, 1810."] },
      { n: "Catedral Santa Clara", la: 7.37566, lo: -72.64857, d: ["La catedral de Pamplona, a un costado de la plaza.", "Pamplona's cathedral, beside the main square."] },
      { n: "Museo Casa Anzoátegui", la: 7.37437, lo: -72.64898, d: ["Casa donde murió el general José Antonio Anzoátegui en 1819.", "The house where General José Antonio Anzoátegui died in 1819."] },
      { n: "Museo Casa Colonial", la: 7.3773, lo: -72.65142, d: ["Casona colonial con la historia de la ciudad.", "Colonial mansion telling the city's history."] },
      { n: "Museo de Arte Moderno Ramírez Villamizar", la: 7.3769, lo: -72.64765, d: ["Obra del escultor pamplonés Eduardo Ramírez Villamizar.", "Works by Pamplona-born sculptor Eduardo Ramírez Villamizar."] },
      { n: "Capilla del Humilladero", la: 7.37869, lo: -72.64475, d: ["Capilla colonial, una de las más queridas de la ciudad.", "A colonial chapel, one of the city's best-loved."] },
    ],
  },
};
