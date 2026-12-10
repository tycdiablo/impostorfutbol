/* =========================================================================
 *  IMPOSTOR FÚTBOL PRO — Base de datos de categorías
 *  Este archivo lo usan tanto el servidor (Node) como el navegador.
 *  Cada categoría: id, nombre, emoji, grupo y lista de palabras ("|").
 * ========================================================================= */
(function (root) {
  'use strict';

  const GROUPS = {
    jugadores: { name: 'Jugadores', emoji: '⚽' },
    paises: { name: 'Por país', emoji: '🌎' },
    idolos: { name: 'Ídolos de clubes', emoji: '🏟️' },
    clubes: { name: 'Clubes', emoji: '🛡️' },
    torneos: { name: 'Selecciones y torneos', emoji: '🏆' },
    cultura: { name: 'Cultura futbolera', emoji: '📺' },
    juegos: { name: 'Juegos y otros deportes', emoji: '🎮' },
    cotidiano: { name: 'Vida cotidiana', emoji: '🏠' },
    colegio: { name: 'Colegio', emoji: '🏫' }
  };

  const RAW = [
    // ---------------------------------------------------------------- JUGADORES
    ['leyendas', 'Leyendas eternas', '👑', 'jugadores', 'Los más grandes de la historia',
      `Diego Maradona|Pelé|Johan Cruyff|Alfredo Di Stéfano|Franz Beckenbauer|Ferenc Puskás|Eusébio|Garrincha|Lev Yashin|George Best|
      Bobby Charlton|Michel Platini|Marco van Basten|Gerd Müller|Zico|Sócrates|Romário|Ronaldo Nazário|Zinedine Zidane|Ronaldinho|
      Roberto Baggio|Paolo Maldini|Franco Baresi|Lothar Matthäus|Karl-Heinz Rummenigge|Thierry Henry|Kaká|Rivaldo|Andrea Pirlo|Xavi Hernández|
      Andrés Iniesta|Iker Casillas|Gianluigi Buffon|Fabio Cannavaro|Roberto Carlos|Cafú|Mario Kempes|Daniel Passarella|Gabriel Batistuta|Juan Román Riquelme|
      Enzo Francescoli|Hugo Sánchez|Carlos Valderrama|Elías Figueroa|Iván Zamorano|Hristo Stoichkov|Gheorghe Hagi|Dennis Bergkamp|Ruud Gullit|Frank Rijkaard|
      Eric Cantona|Kenny Dalglish|Bobby Moore|Gary Lineker|Alan Shearer|Steven Gerrard|Frank Lampard|Ryan Giggs|Paul Scholes|David Beckham|
      Raúl González|Luís Figo|Rui Costa|Pavel Nedvěd|Andriy Shevchenko|George Weah|Roger Milla|Samuel Eto'o|Didier Drogba|Zlatan Ibrahimović|
      Francesco Totti|Alessandro Del Piero|Javier Zanetti|Carles Puyol|Philipp Lahm|Miroslav Klose|Oliver Kahn|Peter Schmeichel|Wayne Rooney`],

    ['cracks', 'Cracks actuales', '🔥', 'jugadores', 'Las estrellas de hoy',
      `Lionel Messi|Cristiano Ronaldo|Kylian Mbappé|Erling Haaland|Vinícius Júnior|Jude Bellingham|Mohamed Salah|Kevin De Bruyne|Harry Kane|Robert Lewandowski|
      Lamine Yamal|Pedri|Gavi|Rodri|Bukayo Saka|Phil Foden|Jamal Musiala|Florian Wirtz|Lautaro Martínez|Julián Álvarez|
      Federico Valverde|Rodrygo|Antoine Griezmann|Son Heung-min|Bruno Fernandes|Bernardo Silva|Martin Ødegaard|Declan Rice|Virgil van Dijk|Rúben Dias|
      Achraf Hakimi|Theo Hernández|Joško Gvardiol|William Saliba|Ronald Araújo|Antonio Rüdiger|Alphonso Davies|Trent Alexander-Arnold|Jules Koundé|Éder Militão|
      Thibaut Courtois|Alisson Becker|Ederson|Marc-André ter Stegen|Gianluigi Donnarumma|Emiliano Martínez|Mike Maignan|Jan Oblak|Victor Osimhen|Khvicha Kvaratskhelia|
      Rafael Leão|Ousmane Dembélé|Raphinha|Alexis Mac Allister|Enzo Fernández|Rodrigo De Paul|Cole Palmer|Nico Williams|Dani Olmo|Federico Chiesa|
      Nicolò Barella|Hakan Çalhanoğlu|Darwin Núñez|Luis Díaz|Kai Havertz|Joshua Kimmich|Leroy Sané|Aurélien Tchouaméni|Eduardo Camavinga|Frenkie de Jong|
      Alessandro Bastoni|Marcus Thuram|Viktor Gyökeres|Alexander Isak|Ollie Watkins|Bryan Mbeumo|Michael Olise|Xavi Simons|Désiré Doué|Kenan Yıldız`],

    ['arqueros', 'Arqueros', '🧤', 'jugadores', 'Los dueños del arco',
      `Lev Yashin|Gianluigi Buffon|Iker Casillas|Oliver Kahn|Peter Schmeichel|Manuel Neuer|Thibaut Courtois|Alisson Becker|Ederson|Jan Oblak|
      Marc-André ter Stegen|Emiliano Martínez|Gianluigi Donnarumma|Mike Maignan|Hugo Lloris|David de Gea|Petr Čech|Edwin van der Sar|Víctor Valdés|José Luis Chilavert|
      René Higuita|Jorge Campos|Guillermo Ochoa|Claudio Bravo|Fernando Muslera|Sergio Goycochea|Ubaldo Fillol|Hugo Gatti|Carlos Navarro Montoya|Oscar Córdoba|
      Dino Zoff|Walter Zenga|Gordon Banks|Peter Shilton|David Seaman|Sepp Maier|Andoni Zubizarreta|Santiago Cañizares|Taffarel|Dida|
      Júlio César|Rogério Ceni|Fabien Barthez|Keylor Navas|Yann Sommer|Wojciech Szczęsny|André Onana|Yassine Bounou|Diego Alves|Sergio Romero|
      Franco Armani|Agustín Marchesín|Gerónimo Rulli|Walter Benítez|David Ospina|Unai Simón|David Raya|Jordan Pickford|Aaron Ramsdale|Bono`],

    ['jovenes', 'Jóvenes promesas', '🌱', 'jugadores', 'Los cracks del futuro (y del presente)',
      `Lamine Yamal|Pau Cubarsí|Endrick|Arda Güler|Warren Zaïre-Emery|Kobbie Mainoo|Alejandro Garnacho|Franco Mastantuono|Claudio Echeverri|Kenan Yıldız|
      Désiré Doué|Florian Wirtz|Jamal Musiala|Xavi Simons|Mathys Tel|Rico Lewis|Cole Palmer|Michael Olise|Savinho|Estêvão|
      Vitor Roque|Nico Paz|Valentín Barco|Fermín López|Marc Casadó|Dean Huijsen|Jorrel Hato|Leny Yoro|Rasmus Højlund|Benjamin Šeško|
      Youssoufa Moukoko|Gavi|Pedri|Jobe Bellingham|Adam Wharton|Archie Gray|Kendry Páez|Facundo Buonanotte|Thiago Almada|Giuliano Simeone`],

    ['mujeres', 'Estrellas del fútbol femenino', '⭐', 'jugadores', 'Las cracks de la historia y de hoy',
      `Alexia Putellas|Aitana Bonmatí|Marta|Megan Rapinoe|Alex Morgan|Sam Kerr|Ada Hegerberg|Mia Hamm|Abby Wambach|Birgit Prinz|
      Homare Sawa|Christine Sinclair|Carli Lloyd|Formiga|Cristiane|Wendie Renard|Lucy Bronze|Beth Mead|Lauren James|Mary Earps|
      Alessia Russo|Leah Williamson|Chloe Kelly|Pernille Harder|Caroline Graham Hansen|Fridolina Rolfö|Asisat Oshoala|Linda Caicedo|Salma Paralluelo|Jenni Hermoso|
      Irene Paredes|Mapi León|Lieke Martens|Vivianne Miedema|Kadidiatou Diani|Marie-Antoinette Katoto|Trinity Rodman|Sophia Smith|Estefanía Banini|Yamila Rodríguez`],

    ['mundialistas_ar', 'Campeones del mundo 2022', '🇦🇷', 'jugadores', 'La Scaloneta en Qatar',
      `Lionel Messi|Emiliano Martínez|Franco Armani|Gerónimo Rulli|Nahuel Molina|Gonzalo Montiel|Cristian Romero|Nicolás Otamendi|Lisandro Martínez|Germán Pezzella|
      Juan Foyth|Nicolás Tagliafico|Marcos Acuña|Rodrigo De Paul|Enzo Fernández|Alexis Mac Allister|Leandro Paredes|Guido Rodríguez|Exequiel Palacios|Alejandro Gómez|
      Ángel Di María|Thiago Almada|Julián Álvarez|Lautaro Martínez|Paulo Dybala|Ángel Correa|Lionel Scaloni`],

    // ---------------------------------------------------------------- POR PAÍS
    ['argentinos', 'Jugadores argentinos', '🇦🇷', 'paises', 'Cracks de la albiceleste',
      `Lionel Messi|Diego Maradona|Mario Kempes|Gabriel Batistuta|Juan Román Riquelme|Carlos Tevez|Sergio Agüero|Gonzalo Higuaín|Ángel Di María|Javier Mascherano|
      Juan Sebastián Verón|Hernán Crespo|Pablo Aimar|Ariel Ortega|Claudio Caniggia|Jorge Valdano|Jorge Burruchaga|Daniel Passarella|Oscar Ruggeri|Ubaldo Fillol|
      Javier Zanetti|Walter Samuel|Roberto Ayala|Diego Simeone|Fernando Redondo|Juan Pablo Sorín|Martín Palermo|Esteban Cambiasso|Diego Milito|
      Ezequiel Lavezzi|Paulo Dybala|Lautaro Martínez|Julián Álvarez|Enzo Fernández|Alexis Mac Allister|Rodrigo De Paul|Emiliano Martínez|Cristian Romero|Nicolás Otamendi|
      Lisandro Martínez|Nahuel Molina|Marcos Acuña|Nicolás Tagliafico|Leandro Paredes|Giovani Lo Celso|Alejandro Garnacho|Thiago Almada|Ángel Correa|Lucas Biglia|
      Fernando Gago|Éver Banega|Marcos Rojo|Martín Demichelis|Pablo Zabaleta|Sergio Romero|Franco Armani|Alejandro Gómez|Mauro Icardi|Carlos Bianchi|
      Alfredo Di Stéfano|Omar Sívori|René Houseman|Norberto Alonso|Ricardo Bochini|Marcelo Gallardo|Matías Almeyda|Claudio López|Facundo Medina|
      Nicolás Burdisso|Gabriel Heinze|Maxi Rodríguez|Rodrigo Palacio|Pablo Piatti|Erik Lamela|Franco Mastantuono|Valentín Carboni|Nico Paz|Giuliano Simeone`],

    ['brasilenos', 'Jugadores brasileños', '🇧🇷', 'paises', 'Jogo bonito',
      `Pelé|Garrincha|Zico|Sócrates|Romário|Ronaldo Nazário|Ronaldinho|Rivaldo|Kaká|Roberto Carlos|
      Cafú|Neymar|Vinícius Júnior|Rodrygo|Raphinha|Casemiro|Marquinhos|Thiago Silva|Dani Alves|Marcelo|
      Alisson Becker|Ederson|Gabriel Jesus|Richarlison|Roberto Firmino|Philippe Coutinho|Fernandinho|Fabinho|Bruno Guimarães|Lucas Paquetá|
      Endrick|Éder Militão|Gabriel Martinelli|Antony|Savinho|Estêvão|Adriano|Robinho|Juninho Pernambucano|Bebeto|
      Dunga|Taffarel|Jairzinho|Rivelino|Tostão|Careca|Falcão|Júlio César|Lúcio|
      Juan|Gilberto Silva|Emerson|Denílson|Elano|Hulk|Willian|Oscar|David Luiz|Alex Sandro|
      Rafinha|Douglas Costa|Pato|Fred|Diego Ribas|Gabigol|Arrascaeta|Hernanes|Ganso|Rogério Ceni`],

    ['espanoles', 'Jugadores españoles', '🇪🇸', 'paises', 'La Roja y su tiki-taka',
      `Iker Casillas|Xavi Hernández|Andrés Iniesta|Sergio Ramos|Carles Puyol|Gerard Piqué|Sergio Busquets|Xabi Alonso|David Villa|Fernando Torres|
      Raúl González|Fernando Hierro|Cesc Fàbregas|David Silva|Jordi Alba|Dani Carvajal|Juan Mata|Santi Cazorla|Pedro Rodríguez|Isco|
      Marco Asensio|Álvaro Morata|Koke|Saúl Ñíguez|Rodri|Pedri|Gavi|Lamine Yamal|Nico Williams|Dani Olmo|
      Mikel Merino|Fabián Ruiz|Martín Zubimendi|Pau Cubarsí|Unai Simón|David Raya|Marc Cucurella|Robin Le Normand|Aymeric Laporte|Ferran Torres|
      Ansu Fati|Mikel Oyarzabal|Álex Grimaldo|Pedro Porro|Dani Parejo|Joaquín|Jesús Navas|Víctor Valdés|Pepe Reina|David de Gea|
      Emilio Butragueño|Michel|Luis Enrique|Pep Guardiola|Andoni Zubizarreta|Fernando Morientes|Carlos Marchena|Joan Capdevila|Marcos Senna|
      Luis Suárez Miramontes|Amancio|Paco Gento|José Ángel Iribar|Santillana|Juanito|Míchel Salgado|Guti|Ricardo Zamora|Kubala`],

    ['uruguayos', 'Jugadores uruguayos', '🇺🇾', 'paises', 'Garra charrúa',
      `Luis Suárez|Edinson Cavani|Diego Forlán|Enzo Francescoli|Diego Godín|Federico Valverde|Darwin Núñez|Ronald Araújo|José María Giménez|Rodrigo Bentancur|
      Fernando Muslera|Sergio Rochet|Lucas Torreira|Manuel Ugarte|Giorgian de Arrascaeta|Nicolás de la Cruz|Facundo Pellistri|Matías Viña|Mathías Olivera|Martín Cáceres|
      Diego Lugano|Álvaro Recoba|Paolo Montero|Rubén Sosa|Obdulio Varela|Alcides Ghiggia|Juan Alberto Schiaffino|Pedro Rocha|Fernando Morena|Antonio Alzamendi|
      Gustavo Poyet|Marcelo Zalayeta|Cristian Rodríguez|Egidio Arévalo Ríos|Maxi Pereira|Christian Stuani|Abel Hernández|Gastón Ramírez|Sebastián Abreu|Nahitan Nández`],

    ['colombianos', 'Jugadores colombianos', '🇨🇴', 'paises', 'Café y gambeta',
      `Carlos Valderrama|René Higuita|Faustino Asprilla|Freddy Rincón|Radamel Falcao|James Rodríguez|Juan Guillermo Cuadrado|Luis Díaz|David Ospina|Davinson Sánchez|
      Yerry Mina|Jhon Córdoba|Mario Yepes|Iván Ramiro Córdoba|Óscar Córdoba|Leonel Álvarez|Adolfo Valencia|Víctor Aristizábal|Juan Pablo Ángel|Hamilton Ricard|
      Jackson Martínez|Carlos Bacca|Duván Zapata|Luis Muriel|Teófilo Gutiérrez|Juan Fernando Quintero|Wílmar Barrios|Jefferson Lerma|Richard Ríos|Jhon Arias|
      Daniel Muñoz|Camilo Vargas|Andrés Escobar|Willington Ortiz|Arnoldo Iguarán|Abel Aguilar|Fredy Guarín|Macnelly Torres|Dorlan Pabón|Jhon Durán`],

    ['chilenos', 'Jugadores chilenos', '🇨🇱', 'paises', 'La Roja de todos',
      `Alexis Sánchez|Arturo Vidal|Claudio Bravo|Gary Medel|Charles Aránguiz|Eduardo Vargas|Mauricio Isla|Jean Beausejour|Marcelo Díaz|Gonzalo Jara|
      Jorge Valdivia|Iván Zamorano|Marcelo Salas|Elías Figueroa|Carlos Caszely|Humberto Suazo|Matías Fernández|Mark González|David Pizarro|Ben Brereton Díaz|
      Erick Pulgar|Guillermo Maripán|Paulo Díaz|Darío Osorio|Marcelino Núñez|Fabián Orellana|Mauricio Pinilla|Marcos González|Leonel Sánchez|Iván Morales`],

    ['mexicanos', 'Jugadores mexicanos', '🇲🇽', 'paises', 'El Tri',
      `Hugo Sánchez|Rafael Márquez|Javier Hernández Chicharito|Guillermo Ochoa|Jorge Campos|Cuauhtémoc Blanco|Andrés Guardado|Carlos Vela|Hirving Lozano|Raúl Jiménez|
      Héctor Herrera|Edson Álvarez|Santiago Giménez|Jared Borgetti|Luis Hernández|Claudio Suárez|Pável Pardo|Gerardo Torrado|Giovani dos Santos|Jonathan dos Santos|
      Miguel Layún|Carlos Salcido|Ricardo Osorio|Oribe Peralta|Jesús Corona|Alexis Vega|Orbelín Pineda|César Montes|Luis Chávez|Julián Quiñones|
      Blas Pérez|Antonio Carbajal|Luis García|Alberto García Aspe|Ramón Ramírez|Francisco Palencia|Omar Bravo|Adolfo Bautista|Carlos Hermosillo|Zague`],

    ['franceses', 'Jugadores franceses', '🇫🇷', 'paises', 'Les Bleus',
      `Zinedine Zidane|Michel Platini|Thierry Henry|Kylian Mbappé|Antoine Griezmann|Karim Benzema|Paul Pogba|N'Golo Kanté|Hugo Lloris|Raphaël Varane|
      Lilian Thuram|Marcel Desailly|Laurent Blanc|Didier Deschamps|Fabien Barthez|Patrick Vieira|Claude Makélélé|Robert Pirès|David Trezeguet|Franck Ribéry|
      Eric Cantona|Jean-Pierre Papin|Youri Djorkaeff|Bixente Lizarazu|Emmanuel Petit|Christian Karembeu|Olivier Giroud|Blaise Matuidi|Samuel Umtiti|Lucas Hernández|
      Theo Hernández|Benjamin Pavard|Jules Koundé|Dayot Upamecano|William Saliba|Ibrahima Konaté|Aurélien Tchouaméni|Eduardo Camavinga|Adrien Rabiot|Ousmane Dembélé|
      Kingsley Coman|Marcus Thuram|Randal Kolo Muani|Mike Maignan|Michael Olise|Bradley Barcola|Warren Zaïre-Emery|Désiré Doué|Rayan Cherki|Nicolas Anelka|
      Samir Nasri|Florent Malouda|Sylvain Wiltord|Just Fontaine|Raymond Kopa|Jean Tigana|Alain Giresse|Dimitri Payet|Hatem Ben Arfa|Moussa Sissoko`],

    ['ingleses', 'Jugadores ingleses', '🏴', 'paises', 'Los Three Lions',
      `Bobby Charlton|Bobby Moore|Gordon Banks|Geoff Hurst|Kevin Keegan|Gary Lineker|Paul Gascoigne|Alan Shearer|David Beckham|Michael Owen|
      Steven Gerrard|Frank Lampard|Wayne Rooney|John Terry|Rio Ferdinand|Ashley Cole|Paul Scholes|Sol Campbell|David Seaman|Peter Shilton|
      Harry Kane|Jude Bellingham|Bukayo Saka|Phil Foden|Declan Rice|Raheem Sterling|Marcus Rashford|Jack Grealish|Cole Palmer|Jordan Henderson|
      Kyle Walker|John Stones|Harry Maguire|Jordan Pickford|Trent Alexander-Arnold|Mason Mount|Kobbie Mainoo|Ollie Watkins|Ivan Toney|Jadon Sancho|
      Jamie Carragher|Jamie Vardy|Theo Walcott|Peter Crouch|Joe Cole|Robbie Fowler|Teddy Sheringham|Stuart Pearce|Tony Adams|Ian Wright|
      Stanley Matthews|Jimmy Greaves|Glenn Hoddle|Bryan Robson|Chris Waddle|Daniel Sturridge|Dele Alli|Kieran Trippier|Conor Gallagher|Eberechi Eze`],

    ['italianos', 'Jugadores italianos', '🇮🇹', 'paises', 'La Azzurra',
      `Paolo Maldini|Franco Baresi|Roberto Baggio|Alessandro Del Piero|Francesco Totti|Andrea Pirlo|Gianluigi Buffon|Fabio Cannavaro|Alessandro Nesta|Gennaro Gattuso|
      Dino Zoff|Paolo Rossi|Gianni Rivera|Giuseppe Meazza|Gigi Riva|Christian Vieri|Filippo Inzaghi|Luca Toni|Daniele De Rossi|Giorgio Chiellini|
      Leonardo Bonucci|Marco Materazzi|Gianluca Zambrotta|Fabio Grosso|Alessandro Costacurta|Giuseppe Bergomi|Walter Zenga|Roberto Mancini|Gianluca Vialli|Salvatore Schillaci|
      Giuseppe Signori|Antonio Di Natale|Mario Balotelli|Antonio Cassano|Ciro Immobile|Lorenzo Insigne|Marco Verratti|Jorginho|Federico Chiesa|Nicolò Barella|
      Gianluigi Donnarumma|Alessandro Bastoni|Federico Dimarco|Sandro Tonali|Gianluca Scamacca|Mateo Retegui|Riccardo Calafiori|Davide Frattesi|Giacomo Raspadori|Moise Kean|
      Claudio Gentile|Marco Tardelli|Gaetano Scirea|Carlo Ancelotti|Demetrio Albertini|Roberto Donadoni|Simone Perrotta|Mauro Camoranesi|Angelo Peruzzi|Francesco Acerbi`],

    ['alemanes', 'Jugadores alemanes', '🇩🇪', 'paises', 'Die Mannschaft',
      `Franz Beckenbauer|Gerd Müller|Lothar Matthäus|Karl-Heinz Rummenigge|Jürgen Klinsmann|Rudi Völler|Oliver Kahn|Michael Ballack|Miroslav Klose|Philipp Lahm|
      Bastian Schweinsteiger|Manuel Neuer|Thomas Müller|Toni Kroos|Mesut Özil|Mario Götze|Marco Reus|Mats Hummels|Jérôme Boateng|Sami Khedira|
      Per Mertesacker|Lukas Podolski|André Schürrle|İlkay Gündoğan|Joshua Kimmich|Leon Goretzka|Leroy Sané|Serge Gnabry|Kai Havertz|Jamal Musiala|
      Florian Wirtz|Antonio Rüdiger|Marc-André ter Stegen|Niclas Füllkrug|Jonathan Tah|David Raum|Robert Andrich|Timo Werner|Julian Brandt|Benedikt Höwedes|
      Sepp Maier|Paul Breitner|Uwe Seeler|Berti Vogts|Andreas Brehme|Thomas Häßler|Matthias Sammer|Oliver Bierhoff|Jens Lehmann|Torsten Frings`],

    ['portugueses', 'Jugadores portugueses', '🇵🇹', 'paises', 'A Seleção das Quinas',
      `Cristiano Ronaldo|Eusébio|Luís Figo|Rui Costa|Deco|Pepe|Ricardo Carvalho|Nani|Ricardo Quaresma|João Moutinho|
      Bruno Fernandes|Bernardo Silva|Rúben Dias|João Cancelo|Rafael Leão|João Félix|Diogo Jota|Diogo Costa|Nuno Mendes|Vitinha|
      João Neves|Gonçalo Ramos|Pedro Neto|Rúben Neves|William Carvalho|Raphaël Guerreiro|Fernando Couto|Paulo Futre|Vítor Baía|Ricardo|
      Simão Sabrosa|Nuno Gomes|Pauleta|Maniche|Costinha|Tiago Mendes|Hélder Postiga|Fábio Coentrão|José Fonte|Gonçalo Inácio`],

    ['neerlandeses', 'Jugadores neerlandeses', '🇳🇱', 'paises', 'La Naranja Mecánica',
      `Johan Cruyff|Marco van Basten|Ruud Gullit|Frank Rijkaard|Dennis Bergkamp|Johan Neeskens|Ruud Krol|Johnny Rep|Ronald Koeman|Clarence Seedorf|
      Edgar Davids|Patrick Kluivert|Edwin van der Sar|Jaap Stam|Frank de Boer|Ronald de Boer|Marc Overmars|Ruud van Nistelrooy|Arjen Robben|Robin van Persie|
      Wesley Sneijder|Rafael van der Vaart|Mark van Bommel|Nigel de Jong|Dirk Kuyt|Klaas-Jan Huntelaar|Giovanni van Bronckhorst|Virgil van Dijk|Frenkie de Jong|Matthijs de Ligt|
      Memphis Depay|Georginio Wijnaldum|Cody Gakpo|Xavi Simons|Denzel Dumfries|Nathan Aké|Stefan de Vrij|Tijjani Reijnders|Ryan Gravenberch|Jeremie Frimpong`],

    ['africanos', 'Estrellas africanas', '🌍', 'paises', 'Cracks del continente africano',
      `George Weah|Roger Milla|Samuel Eto'o|Didier Drogba|Yaya Touré|Kolo Touré|Jay-Jay Okocha|Nwankwo Kanu|Michael Essien|Abedi Pelé|
      Mohamed Salah|Sadio Mané|Riyad Mahrez|Achraf Hakimi|Victor Osimhen|Pierre-Emerick Aubameyang|Hakim Ziyech|Yassine Bounou|Kalidou Koulibaly|Édouard Mendy|
      André Onana|Thomas Partey|Mohammed Kudus|Ademola Lookman|Serhou Guirassy|Nicolas Jackson|Victor Boniface|Bryan Mbeumo|Yves Bissouma|Naby Keïta|
      Frédéric Kanouté|El Hadji Diouf|Emmanuel Adebayor|Asamoah Gyan|Rabah Madjer|Mustapha Hadji|Lucas Radebe|Benni McCarthy|Seydou Keita|Salomon Kalou|
      Gervinho|Wilfried Zaha|Sébastien Haller|Franck Kessié|Nicolas Pépé|Wilfried Bony|John Obi Mikel|Obafemi Martins|Sofyan Amrabat`],

    ['asiaticos', 'Estrellas de Asia y Oceanía', '🌏', 'paises', 'De Japón a Australia',
      `Son Heung-min|Park Ji-sung|Kim Min-jae|Lee Kang-in|Hidetoshi Nakata|Shunsuke Nakamura|Keisuke Honda|Shinji Kagawa|Takefusa Kubo|Kaoru Mitoma|
      Takehiro Tomiyasu|Wataru Endo|Daichi Kamada|Ali Daei|Mehdi Taremi|Sardar Azmoun|Salem Al-Dawsari|Sami Al-Jaber|Majed Abdullah|Tim Cahill|
      Harry Kewell|Mark Viduka|Mile Jedinak|Mat Ryan|Hwang Hee-chan|Ki Sung-yueng|Cha Bum-kun|Shinji Okazaki|Yuto Nagatomo|Ritsu Doan`],

    // ---------------------------------------------------------------- ÍDOLOS DE CLUBES
    ['boca', 'Ídolos de Boca Juniors', '💙', 'idolos', 'La mitad más uno',
      `Juan Román Riquelme|Martín Palermo|Diego Maradona|Carlos Tevez|Guillermo Barros Schelotto|Hugo Gatti|Silvio Marzolini|Antonio Rattín|Roberto Mouzo|Francisco Varallo|
      Ángel Clemente Rojas|Óscar Córdoba|Jorge Bermúdez|Walter Samuel|Sebastián Battaglia|Rodrigo Palacio|Mauricio Serna|Marcelo Delgado|Hugo Ibarra|Clemente Rodríguez|
      Fernando Gago|Éver Banega|Darío Benedetto|Cristian Pavón|Agustín Rossi|Sergio Romero|Edinson Cavani|Carlos Navarro Montoya|Blas Giunta|Diego Latorre|
      Pablo Pérez|Nicolás Burdisso|Rolando Schiavi|Fernando Gaibor|Carlos Bianchi|Alfio Basile|Marcos Rojo|Ezequiel Fernández|Luis Advíncula|Frank Fabra`],

    ['river', 'Ídolos de River Plate', '❤️', 'idolos', 'El Más Grande',
      `Enzo Francescoli|Norberto Alonso|Ángel Labruna|Amadeo Carrizo|Alfredo Di Stéfano|Daniel Passarella|Ariel Ortega|Marcelo Gallardo|Hernán Crespo|Pablo Aimar|
      Javier Saviola|Andrés D'Alessandro|Leonardo Astrada|Ramón Díaz|Juan Pablo Sorín|Matías Almeyda|Marcelo Salas|Ubaldo Fillol|Oscar Ruggeri|Américo Gallego|
      Leonardo Ponzio|Rodrigo Mora|Lucas Pratto|Gonzalo Martínez|Ignacio Fernández|Franco Armani|Enzo Pérez|Julián Álvarez|Juan Fernando Quintero|Miguel Borja|
      Fernando Cavenaghi|Gonzalo Higuaín|Radamel Falcao|Claudio Echeverri|Franco Mastantuono|Esequiel Barco|Nicolás De La Cruz|Exequiel Palacios|Milton Casco|Jonatan Maidana`],

    ['real_madrid', 'Jugaron en el Real Madrid', '🤍', 'idolos', 'Los merengues',
      `Alfredo Di Stéfano|Paco Gento|Ferenc Puskás|Raúl González|Iker Casillas|Sergio Ramos|Cristiano Ronaldo|Zinedine Zidane|Luís Figo|Ronaldo Nazário|
      Roberto Carlos|David Beckham|Fernando Hierro|Emilio Butragueño|Hugo Sánchez|Míchel|Karim Benzema|Luka Modrić|Toni Kroos|Marcelo|
      Gareth Bale|Kaká|Mesut Özil|Ángel Di María|Gonzalo Higuaín|Xabi Alonso|Pepe|Casemiro|Dani Carvajal|Nacho Fernández|
      Isco|Marco Asensio|Thibaut Courtois|Vinícius Júnior|Rodrygo|Jude Bellingham|Federico Valverde|Kylian Mbappé|Eduardo Camavinga|Aurélien Tchouaméni|
      Fernando Redondo|Clarence Seedorf|Guti|Fabio Cannavaro|Ruud van Nistelrooy|Arjen Robben|Wesley Sneijder|Michael Owen|Steve McManaman|Davor Šuker`],

    ['barcelona', 'Jugaron en el Barcelona', '💙❤️', 'idolos', 'Més que un club',
      `Lionel Messi|Johan Cruyff|Diego Maradona|Ronaldinho|Xavi Hernández|Andrés Iniesta|Carles Puyol|Sergio Busquets|Gerard Piqué|Rivaldo|
      Romário|Ronaldo Nazário|Hristo Stoichkov|Ronald Koeman|Michael Laudrup|Pep Guardiola|Luis Suárez|Neymar|Samuel Eto'o|Thierry Henry|
      Zlatan Ibrahimović|David Villa|Pedro Rodríguez|Dani Alves|Jordi Alba|Javier Mascherano|Eric Abidal|Víctor Valdés|Marc-André ter Stegen|Ivan Rakitić|
      Luís Figo|Patrick Kluivert|Deco|Lamine Yamal|Pedri|Gavi|Frenkie de Jong|Robert Lewandowski|Raphinha|Pau Cubarsí|
      László Kubala|Gary Lineker|Bernd Schuster|Philip Cocu|Ousmane Dembélé|Antoine Griezmann|Philippe Coutinho|Cesc Fàbregas|Yaya Touré|Ansu Fati`],

    ['man_united', 'Leyendas del Manchester United', '😈', 'idolos', 'Los Red Devils',
      `Bobby Charlton|George Best|Denis Law|Eric Cantona|Ryan Giggs|Paul Scholes|David Beckham|Roy Keane|Peter Schmeichel|Gary Neville|
      Cristiano Ronaldo|Wayne Rooney|Rio Ferdinand|Nemanja Vidić|Patrice Evra|Edwin van der Sar|Ruud van Nistelrooy|Ole Gunnar Solskjær|Andy Cole|Dwight Yorke|
      Teddy Sheringham|Bryan Robson|Mark Hughes|Michael Carrick|Park Ji-sung|Dimitar Berbatov|Javier Hernández|Robin van Persie|David de Gea|Marcus Rashford|
      Bruno Fernandes|Paul Pogba|Zlatan Ibrahimović|Juan Sebastián Verón|Ángel Di María|Lisandro Martínez|Alejandro Garnacho|Casemiro|Kobbie Mainoo|Alex Ferguson`],

    ['liverpool', 'Leyendas del Liverpool', '🔴', 'idolos', "You'll Never Walk Alone",
      `Kenny Dalglish|Ian Rush|Steven Gerrard|Jamie Carragher|Robbie Fowler|Michael Owen|John Barnes|Graeme Souness|Kevin Keegan|Alan Hansen|
      Fernando Torres|Luis Suárez|Xabi Alonso|Javier Mascherano|Sami Hyypiä|Dietmar Hamann|Jerzy Dudek|Pepe Reina|Mohamed Salah|Sadio Mané|
      Roberto Firmino|Virgil van Dijk|Alisson Becker|Trent Alexander-Arnold|Andrew Robertson|Jordan Henderson|Fabinho|Alexis Mac Allister|Luis Díaz|Darwin Núñez|
      Dominik Szoboszlai|Diogo Jota|Cody Gakpo|Ryan Gravenberch|Philippe Coutinho|Daniel Agger|Dirk Kuyt|Bill Shankly|Bob Paisley|Jürgen Klopp`],

    ['premier', 'Leyendas de la Premier League', '🦁', 'idolos', 'La liga más vista del mundo',
      `Alan Shearer|Thierry Henry|Dennis Bergkamp|Patrick Vieira|Frank Lampard|John Terry|Didier Drogba|Petr Čech|Steven Gerrard|Wayne Rooney|
      Cristiano Ronaldo|Sergio Agüero|Vincent Kompany|David Silva|Yaya Touré|Kevin De Bruyne|Mohamed Salah|Harry Kane|Son Heung-min|Erling Haaland|
      Eden Hazard|N'Golo Kanté|Riyad Mahrez|Jamie Vardy|Robin van Persie|Gianfranco Zola|Cesc Fàbregas|Luis Suárez|Gareth Bale|Bukayo Saka|
      Martin Ødegaard|Mesut Özil|Santi Cazorla|Robert Pirès|Freddie Ljungberg|Ashley Cole|Sol Campbell|Rio Ferdinand|Nemanja Vidić|Paul Scholes|
      Roy Keane|Ryan Giggs|Eric Cantona|Matt Le Tissier|Peter Crouch|Ian Wright|Michael Owen|Robbie Fowler|Teddy Sheringham|Andy Cole`],

    ['serie_a', 'Leyendas de la Serie A', '🇮🇹', 'idolos', 'El calcio de toda la vida',
      `Diego Maradona|Michel Platini|Marco van Basten|Ruud Gullit|Paolo Maldini|Franco Baresi|Roberto Baggio|Alessandro Del Piero|Francesco Totti|Andrea Pirlo|
      Ronaldo Nazário|Kaká|Andriy Shevchenko|Gabriel Batistuta|Hernán Crespo|Javier Zanetti|Zlatan Ibrahimović|Pavel Nedvěd|Gianluigi Buffon|Alessandro Nesta|
      Fabio Cannavaro|Lilian Thuram|Zinedine Zidane|David Trezeguet|Filippo Inzaghi|Christian Vieri|Clarence Seedorf|Gennaro Gattuso|Diego Milito|Samuel Eto'o|
      Wesley Sneijder|Gonzalo Higuaín|Paulo Dybala|Edinson Cavani|Ezequiel Lavezzi|Marek Hamšík|Dries Mertens|Lautaro Martínez|Victor Osimhen|Khvicha Kvaratskhelia|
      Rafael Leão|Ciro Immobile|Miroslav Klose|Daniele De Rossi|Giorgio Chiellini|Leonardo Bonucci|Arturo Vidal|Hernanes|Juan Sebastián Verón|Javier Pastore`],

    ['bundesliga', 'Leyendas de la Bundesliga', '🇩🇪', 'idolos', 'Goles, cerveza y muro amarillo',
      `Gerd Müller|Franz Beckenbauer|Karl-Heinz Rummenigge|Lothar Matthäus|Oliver Kahn|Robert Lewandowski|Thomas Müller|Manuel Neuer|Arjen Robben|Franck Ribéry|
      Philipp Lahm|Bastian Schweinsteiger|Marco Reus|Erling Haaland|Jadon Sancho|Jude Bellingham|Pierre-Emerick Aubameyang|Mats Hummels|Roman Weidenfeller|Shinji Kagawa|
      Ciro Immobile|Jamal Musiala|Harry Kane|Joshua Kimmich|Alphonso Davies|Florian Wirtz|Granit Xhaka|Jeremie Frimpong|Victor Boniface|Serhou Guirassy|
      Giovane Élber|Claudio Pizarro|Roy Makaay|Luca Toni|Miroslav Klose|Mario Gómez|Edin Džeko|Grafite|Raúl González|Kevin De Bruyne`],

    ['entrenadores', 'Entrenadores (DT)', '📋', 'idolos', 'Los cerebros del banco',
      `Pep Guardiola|José Mourinho|Carlo Ancelotti|Alex Ferguson|Jürgen Klopp|Diego Simeone|Zinedine Zidane|Arsène Wenger|Marcelo Bielsa|Lionel Scaloni|
      Marcelo Gallardo|Carlos Bianchi|César Luis Menotti|Carlos Bilardo|Alfio Basile|Johan Cruyff|Rinus Michels|Arrigo Sacchi|Fabio Capello|Marcello Lippi|
      Vicente del Bosque|Luis Aragonés|Luis Enrique|Xavi Hernández|Xabi Alonso|Mikel Arteta|Thomas Tuchel|Julian Nagelsmann|Hansi Flick|Joachim Löw|
      Didier Deschamps|Louis van Gaal|Rafael Benítez|Antonio Conte|Massimiliano Allegri|Simone Inzaghi|Luciano Spalletti|Mauricio Pochettino|Unai Emery|Gian Piero Gasperini|
      Jorge Sampaoli|Ricardo Gareca|Tite|Luiz Felipe Scolari|Óscar Tabárez|Ange Postecoglou|Roberto Mancini|Erik ten Hag|Jupp Heynckes|Ottmar Hitzfeld|
      Bob Paisley|Bill Shankly|Brian Clough|Helenio Herrera|Nereo Rocco|Ernesto Valverde|Quique Setién|Gerardo Martino|Ramón Díaz|Abel Ferreira`],

    // ---------------------------------------------------------------- CLUBES
    ['clubes_europa', 'Clubes de Europa', '🇪🇺', 'clubes', 'Los gigantes del viejo continente',
      `Real Madrid|FC Barcelona|Atlético de Madrid|Sevilla|Valencia|Villarreal|Real Betis|Athletic Club|Real Sociedad|Celta de Vigo|
      Espanyol|Deportivo La Coruña|Girona|Osasuna|Getafe|Rayo Vallecano|Real Zaragoza|Málaga|Las Palmas|Mallorca|
      Manchester United|Manchester City|Liverpool|Chelsea|Arsenal|Tottenham|Newcastle|Aston Villa|West Ham|Everton|
      Leicester City|Leeds United|Nottingham Forest|Brighton|Wolverhampton|Crystal Palace|Fulham|Bournemouth|Brentford|Southampton|
      Juventus|Inter de Milán|AC Milan|Napoli|Roma|Lazio|Atalanta|Fiorentina|Torino|Bologna|
      Sampdoria|Genoa|Udinese|Parma|Como|Bayern Múnich|Borussia Dortmund|Bayer Leverkusen|RB Leipzig|Schalke 04|
      Eintracht Frankfurt|Borussia Mönchengladbach|Werder Bremen|Hamburgo|VfB Stuttgart|Wolfsburg|Unión Berlín|St. Pauli|PSG|Olympique de Marsella|
      Olympique de Lyon|AS Monaco|Lille|Nantes|Girondins de Burdeos|Stade Rennais|OGC Niza|RC Lens|Ajax|PSV Eindhoven|
      Feyenoord|AZ Alkmaar|Benfica|Porto|Sporting de Lisboa|Braga|Celtic|Rangers|Galatasaray|Fenerbahçe|
      Beşiktaş|Olympiacos|Panathinaikos|Club Brujas|Anderlecht|Shakhtar Donetsk|Dinamo de Kiev|Zenit|Spartak de Moscú|Estrella Roja|
      Dinamo Zagreb|Red Bull Salzburgo|Basilea|Steaua Bucarest|Sparta Praga|Copenhague|Malmö|Rosenborg|Young Boys|Slavia Praga`],

    ['clubes_sudamerica', 'Clubes de Sudamérica', '🌎', 'clubes', 'Pasión copera',
      `Flamengo|Palmeiras|Corinthians|São Paulo|Santos|Fluminense|Vasco da Gama|Botafogo|Grêmio|Internacional|
      Cruzeiro|Atlético Mineiro|Athletico Paranaense|Bahia|Fortaleza|Peñarol|Nacional|Defensor Sporting|Danubio|Liverpool de Montevideo|
      Colo-Colo|Universidad de Chile|Universidad Católica|Cobreloa|Audax Italiano|Olimpia|Cerro Porteño|Libertad|Guaraní|Atlético Nacional|
      Millonarios|América de Cali|Deportivo Cali|Junior de Barranquilla|Independiente Medellín|Once Caldas|Santa Fe|Barcelona de Guayaquil|Emelec|LDU Quito|
      Independiente del Valle|Alianza Lima|Universitario|Sporting Cristal|Bolívar|The Strongest|Caracas FC|Deportivo Táchira|Jorge Wilstermann|Aucas`],

    ['clubes_argentina', 'Clubes argentinos', '🇦🇷', 'clubes', 'El fútbol del barrio',
      `Boca Juniors|River Plate|Independiente|Racing Club|San Lorenzo|Huracán|Vélez Sarsfield|Estudiantes de La Plata|Gimnasia y Esgrima La Plata|Newell's Old Boys|
      Rosario Central|Talleres|Belgrano|Instituto|Lanús|Banfield|Argentinos Juniors|Platense|Atlético Tucumán|Colón|
      Unión de Santa Fe|Godoy Cruz|Independiente Rivadavia|Defensa y Justicia|Tigre|Arsenal de Sarandí|Barracas Central|Central Córdoba|Sarmiento de Junín|Aldosivi|
      Quilmes|Chacarita|Ferro Carril Oeste|Atlanta|All Boys|Nueva Chicago|San Martín de Tucumán|Gimnasia de Mendoza|Deportivo Riestra|Almirante Brown|
      Olimpo|Temperley|Los Andes|Tristán Suárez|Deportivo Morón|San Telmo|Estudiantes de Río Cuarto|Patronato|Atlético de Rafaela|Club Atlético Güemes`],

    ['clubes_resto', 'Clubes del resto del mundo', '🌐', 'clubes', 'MLS, Liga MX, Arabia, Asia y más',
      `Inter Miami|LA Galaxy|LAFC|New York Red Bulls|New York City FC|Seattle Sounders|Atlanta United|Columbus Crew|Toronto FC|Orlando City|
      América|Chivas de Guadalajara|Cruz Azul|Pumas UNAM|Tigres UANL|Monterrey|Toluca|Santos Laguna|Pachuca|León|
      Al-Nassr|Al-Hilal|Al-Ittihad|Al-Ahli|Al-Qadsiah|Al Ahly|Zamalek|Raja Casablanca|Wydad Casablanca|Espérance de Tunis|
      Mamelodi Sundowns|Kaizer Chiefs|Orlando Pirates|TP Mazembe|Urawa Red Diamonds|Kashima Antlers|Yokohama F. Marinos|Vissel Kobe|Jeonbuk Hyundai|Ulsan HD|
      Guangzhou FC|Shanghai Port|Al-Sadd|Al-Duhail|Al-Ain|Melbourne City|Sydney FC|Saprissa|Alajuelense|Olimpia de Honduras`],

    ['selecciones', 'Selecciones nacionales', '🏳️', 'torneos', 'Países que juegan al fútbol',
      `Argentina|Brasil|Uruguay|Chile|Colombia|Paraguay|Perú|Ecuador|Venezuela|Bolivia|
      México|Estados Unidos|Canadá|Costa Rica|Panamá|Honduras|Jamaica|El Salvador|Guatemala|Haití|
      España|Francia|Alemania|Italia|Inglaterra|Portugal|Países Bajos|Bélgica|Croacia|Suiza|
      Dinamarca|Suecia|Noruega|Polonia|Austria|Escocia|Gales|Irlanda|Serbia|Ucrania|
      Turquía|Grecia|República Checa|Hungría|Rumania|Eslovaquia|Islandia|Albania|Georgia|Eslovenia|
      Marruecos|Senegal|Nigeria|Egipto|Camerún|Ghana|Costa de Marfil|Argelia|Túnez|Sudáfrica|
      Mali|Cabo Verde|RD Congo|Burkina Faso|Japón|Corea del Sur|Australia|Arabia Saudita|Irán|Catar|
      Irak|Emiratos Árabes|Uzbekistán|Jordania|China|Nueva Zelanda|Rusia|Bosnia|Finlandia|Irlanda del Norte`],

    ['estadios', 'Estadios', '🏟️', 'torneos', 'Templos del fútbol',
      `La Bombonera|El Monumental|Maracaná|Camp Nou|Santiago Bernabéu|Wembley|Old Trafford|Anfield|San Siro|Allianz Arena|
      Signal Iduna Park|Estadio Azteca|Centenario|Mineirão|Morumbi|Libertadores de América|El Cilindro de Avellaneda|Nuevo Gasómetro|José Amalfitani|Mario Alberto Kempes|
      Metropolitano|Mestalla|Ramón Sánchez-Pizjuán|Benito Villamarín|San Mamés|Anoeta|Emirates Stadium|Stamford Bridge|Etihad Stadium|Tottenham Hotspur Stadium|
      St James' Park|Villa Park|Goodison Park|Parque de los Príncipes|Velodrome|Stade de France|Juventus Stadium|Olímpico de Roma|Diego Armando Maradona (Nápoles)|Johan Cruyff Arena|
      Estadio da Luz|Do Dragão|Celtic Park|Ibrox|Lusail|Estadio Nacional de Lima|Estadio Nacional de Chile|Atanasio Girardot|
      El Campín|Defensores del Chaco|Hernando Siles|Monumental de Guayaquil|Estadio Akron|Rose Bowl|MetLife Stadium|SoFi Stadium|Luzhniki`],

    ['torneos', 'Competiciones y trofeos', '🏆', 'torneos', 'Lo que todos quieren ganar',
      `Copa del Mundo|Champions League|Copa Libertadores|Copa América|Eurocopa|Copa Sudamericana|Europa League|Conference League|Mundial de Clubes|Supercopa de Europa|
      Premier League|LaLiga|Serie A|Bundesliga|Ligue 1|Eredivisie|Liga Portugal|Brasileirão|Liga Profesional Argentina|Liga MX|
      MLS|Saudi Pro League|FA Cup|Copa del Rey|Coppa Italia|DFB-Pokal|Copa Argentina|Supercopa de España|Community Shield|Carabao Cup|
      Balón de Oro|Bota de Oro|The Best FIFA|Premio Puskás|Trofeo Yashin|Golden Boy|Copa Africana de Naciones|Copa de Oro|Copa Asiática|Juegos Olímpicos|
      Recopa Sudamericana|Finalissima|Nations League|Mundial Sub-20|Copa Confederaciones|Supercopa Argentina|Trofeo Joan Gamper|Leagues Cup|Copa Intercontinental`],

    ['mundiales', 'Mundiales de la historia', '🌍', 'torneos', 'Sede y año de cada Copa del Mundo',
      `Uruguay 1930|Italia 1934|Francia 1938|Brasil 1950|Suiza 1954|Suecia 1958|Chile 1962|Inglaterra 1966|México 1970|Alemania 1974|
      Argentina 1978|España 1982|México 1986|Italia 1990|Estados Unidos 1994|Francia 1998|Corea-Japón 2002|Alemania 2006|Sudáfrica 2010|Brasil 2014|
      Rusia 2018|Catar 2022|Mundial 2026 (USA-México-Canadá)|Mundial 2030 (centenario)`],

    // ---------------------------------------------------------------- CULTURA FUTBOLERA
    ['apodos', 'Apodos famosos', '🗣️', 'cultura', 'Adiviná a quién le dicen así',
      `La Pulga|El Bicho|CR7|El Pibe de Oro|O Rei|El Fenómeno|Dinho|La Araña|El Kun|El Pipita|
      El Fideo|El Jefecito|El Apache|El Titán|La Bruja|El Mago|El Burrito|El Payaso|El Muñeco|El Cholo|
      El Loco|El Matador|El Tigre|El Niño|El Guaje|El Pistolero|El Toro|El Dibu|El Cuti|El Tata|
      Rey Arturo|El Chapu|La Joya|Chicharito|El Bombardero|Il Divino Codino|Il Capitano|King Kaká|Zizou|
      El Káiser|Torpedo|Der Bomber|El Gordo|La Saeta Rubia|El Principito|Il Pendolino|Il Professore|
      El Flaco|El Mono|La Brujita|Pato|El Cebolla|El Chino|El Pocho`],

    ['momentos', 'Momentos históricos', '🎬', 'cultura', 'Goles, jugadas y escándalos inolvidables',
      `La Mano de Dios|El Gol del Siglo|El Maracanazo|El Mineirazo|El cabezazo de Zidane a Materazzi|El gol de Iniesta en 2010|La atajada del Dibu a Kolo Muani|Aguerooooo 93:20|El penal de Panenka|El gol de Götze en 2014|
      La remontada del Barça al PSG|Estambul 2005|El Milagro del Camp Nou 1999|El cabezazo de Sergio Ramos 92:48|La chilena de Cristiano a la Juve|El gol de Messi al Getafe|La final de Madrid 2018|El escorpión de Higuita|El Leicester campeón|La patada de De Jong|
      La Scaloneta campeona|El penal de Baggio en 1994|El gol fantasma de Lampard|El mordisco de Suárez|La rabona de Lamela|El gol de Messi en la final de Qatar|El 7-1 de Alemania a Brasil|El Tano Pasman`],

    ['jugadas', 'Jugadas y términos', '🎯', 'cultura', 'El vocabulario del potrero',
      `Chilena|Caño|Sombrerito|Rabona|Bicicleta|Taco|Elástica|Ruleta|Gol olímpico|Palomita|
      Tiki-taka|Contraataque|Pressing|Catenaccio|Fuera de juego|Penal|Tiro libre|Córner|Saque de banda|Tarjeta roja|
      Tarjeta amarilla|VAR|Hat-trick|Doblete|Autogol|Gol de oro|Tanda de penales|Muralla|Gambeta|Volea|
      Media vuelta|Pared|Centro|Cabezazo|Pase filtrado|Amague|Lujo|Cucharita|Panenka|Pase de la muerte|
      Tiro al ángulo|Palo y adentro|Travesaño|Golazo|Cambio|Tiempo de descuento|Alargue|Barrida|Plancha|
      Mano|Simulación|Línea de cuatro|Doble cinco|Falso nueve|Enganche|Lateral volante|Líbero|Carrilero`],

    ['posiciones', 'Posiciones y roles', '🧩', 'cultura', 'Dónde juega cada uno',
      `Arquero|Defensor central|Lateral derecho|Lateral izquierdo|Líbero|Carrilero|Mediocampista central|Volante de contención|Volante mixto|Enganche|
      Mediapunta|Extremo derecho|Extremo izquierdo|Centrodelantero|Segundo delantero|Falso nueve|Capitán|Suplente|Director técnico|Árbitro|
      Juez de línea|Cuarto árbitro|Preparador físico|Utilero|Médico del club|Representante|Presidente del club|Barra brava|Hincha|Relator`],

    ['mascotas', 'Mascotas de Mundiales', '🐾', 'cultura', 'Los personajes oficiales de cada Copa',
      `Willie (Inglaterra 1966)|Juanito (México 1970)|Tip y Tap (Alemania 1974)|Gauchito (Argentina 1978)|Naranjito (España 1982)|Pique (México 1986)|Ciao (Italia 1990)|Striker (Estados Unidos 1994)|Footix (Francia 1998)|Ato, Kaz y Nik (2002)|
      Goleo (Alemania 2006)|Zakumi (Sudáfrica 2010)|Fuleco (Brasil 2014)|Zabivaka (Rusia 2018)|La'eeb (Catar 2022)`],

    ['equipamiento', 'Objetos del fútbol', '👟', 'cultura', 'Todo lo que hay en una cancha',
      `Pelota|Botines|Canilleras|Guantes de arquero|Camiseta|Short|Medias|Brazalete de capitán|Silbato|Banderín del córner|
      Red del arco|Travesaño|Poste|Tribuna|Banco de suplentes|Vestuario|Túnel|Marcador|Cronómetro|Cancha de césped|
      Cancha sintética|Tarjeta roja|Tarjeta amarilla|Spray del árbitro|Pizarra táctica|Conos|Chaleco de entrenamiento|Bombo|Bandera|Bufanda`],

    ['videojuegos', 'Fútbol y cultura pop', '🎮', 'cultura', 'Juegos, películas, dibujos y más',
      `EA Sports FC|FIFA|Pro Evolution Soccer|Winning Eleven|Football Manager|Rocket League|Captain Tsubasa (Super Campeones)|Inazuma Eleven|Blue Lock|Ted Lasso|
      Goal! La película|Shaolin Soccer|Escape a la victoria|Figuritas del Panini|Álbum del Mundial|Fútbol 5|Metegol|Fútbol de playa|Futsal|Freestyle|
      Kings League|Fantasy Premier League|Haxball|Teqball|Fútbol tenis|Penales en la playstation|Tapitas|Metegol de bar|Fulbito|Picadito`],

    // ---------------------------------------------------------------- CATEGORÍAS DE PALABRAS-IMPOSTOR-FUTBOL (originales + ampliadas)
    ['players', 'Jugadores de Fútbol (lista clásica)', '⚽', 'jugadores', 'La lista original del juego',
      `Lionel Messi|Cristiano Ronaldo|Diego Maradona|Pelé|Zinedine Zidane|Ronaldo Nazário|Johan Cruyff|Franz Beckenbauer|Garrincha|Denzel Dumfries|Alfredo Di Stéfano|Ferenc Puskás|Zlatan Ibrahimovic|Marco van Basten|Zlatan Ibrahimović|Andrés Iniesta|Xavi Hernández|Ronaldinho Gaúcho|Neymar Jr.|Kylian Mbappé|Erling Haaland|Luka Modrić|Kevin De Bruyne|Mohamed Salah|Robert Lewandowski|Sergio Ramos|Virgil van Dijk|Manuel Neuer|Alisson Becker|Marc-André ter Stegen|Paulo Dybala|Ángel Di María|Lautaro Martínez|Julián Álvarez|Frank Fabra|N'Golo Kanté|Sadio Mané|Harry Kane|Son Heung-min|Thierry Henry|Didier Drogba|Samuel Eto'o|Arjen Robben|Franck Ribéry|Carles Puyol|Gerard Piqué|Andrea Pirlo|Gianluigi Buffon|Iker Casillas|David Beckham|Kaká|Wayne Rooney|Frank Lampard|Steven Gerrard|Paolo Maldini|Roberto Baggio|Gabriel Batistuta|Federico Chiesa|Romario|Bebeto|Javier Zanetti|Gonzalo Montiel|Juan Román Riquelme|Carlos Tévez|Sergio Agüero|Diego Simeone|Alan Velasco|Mascherano|Javier Saviola|Pablo Aimar|Radamel Falcao|James Rodríguez|Luis Suárez|Edinson Cavani|Arturo Vidal|Alexis Sánchez|Claudio Bravo|Keylor Navas|Christian Pulisic|Rodrigo De Paul|Chicharito Hernández|Guillermo Ochoa|Francesco Totti|Alessandro Del Piero|Giorgio Chiellini|Leonardo Bonucci|Nahuel Molina|Mario Balotelli|Paul Pogba|Antoine Griezmann|Karim Benzema|Vinícius Jr.|Rodrygo|Federico Valverde|Casemiro|Toni Kroos|Thomas Müller|Joshua Kimmich|Manuel Neuer|Mesut Özil|Marco Reus|Leroy Sané|Kai Havertz|Timo Werner|Mats Hummels|Jude Bellingham|Phil Foden|Jack Grealish|Marcus Rashford|Bukayo Saka|Mason Mount|Declan Rice|Trent Alexander-Arnold|Kyle Walker|Raheem Sterling|Hakim Ziyech|Achraf Hakimi|Riyad Mahrez|André Onana|Christian Eriksen|Pierre-Emerick Aubameyang|Heung-Min Son|Miguel Merentiel|Ivan Rakitić|Josko Gvardiol|Gareth Bale|Frank Fabra|Raúl Asencio|Hugo Lloris|Richarlison|Bruno Fernandes|Bernardo Silva|João Félix|Rúben Dias|Raphael Varane|Raphael Guerreiro|João Cancelo|Gonçalo Ramos|Vitinha|Darwin Núñez|Luis Díaz|Luis Muriel|Juan Guillermo Cuadrado|David Ospina|David Neres|Antony|Fred|Gabriel Martinelli|Gabriel Jesus|Vini Jr|Sergio Busquets|Jordi Alba|Ferran Torres|Gavi|Pedri|Emiliano Martínez|Alejandro Garnacho|Nico Otamendi`],
    ['clubs', 'Clubes de Fútbol (lista clásica)', '🛡️', 'clubes', 'La lista original del juego',
      `Real Madrid|FC Barcelona|Manchester United|Liverpool FC|Bayern Múnich|Juventus FC|AC Milán|Inter de Milán|París Saint-Germain|Manchester City|Chelsea FC|Arsenal FC|Atlético de Madrid|Borussia Dortmund|Ajax Ámsterdam|River Plate|Boca Juniors|Independiente|Racing Club|San Lorenzo|São Paulo FC|CR Flamengo|SE Palmeiras|Club América|Chivas Guadalajara|Inter Miami|New York City FC|Benfica|FC Porto|Sporting CP|Olympique de Lyon|Olympique de Marsella|AS Mónaco|Galatasaray SK|Fenerbahçe SK|Besiktas JK|Celtic FC|Rangers FC|Napoli|AS Roma|Valencia CF|Sevilla FC|Real Betis|Tottenham Hotspur|Leicester City|West Ham United|Everton FC|Bayer Leverkusen|RB Leipzig|Schalke 04`],
    ['clashroyale', 'Cartas de Clash Royale', '👑', 'juegos', 'Todas las cartas',
      `Gigante Eléctrico|Montapuercos|P.E.K.K.A|Mago Eléctrico|Mini P.E.K.K.A|Príncipe|Princesa|Caballero|Valquiria|Bruja|Bebé Dragón|Esqueleto Gigante|Golem|Sabueso de Lava|Dragón Infernal|Cementerio|Tronco|Bola de Fuego|Rayo|Cohete|Descarga|Flechas|Veneno|Tornado|Emperatriz Espiritual|Pandilla de Duendes|Esqueletos|Murciélagos|Espíritu de Hielo|Espíritu de Fuego|Arqueras|Mosquetera|Duendes con Lanza|Duendes|Mega Esbirro|Trío de Mosqueteras|Bárbaros de Élite|Mago de Hielo|Leñador|Bandida|Furia|Clon|Espejo|Recolector de Elixir|Torre Infierno|Ballesta|Mortero|Horno|Jaula del Forzudo|Ariete de Batalla|Barril de Duendes|Barril de Esqueletos|Globo|Minero|Puerco Gigante|Curandera Guerrera|Torre Tesla|Choza de Bárbaros|Torre Bombardera|Rey Esqueleto|Bombardero|Gigante Real|Cañón|Lápida|Esbirros|Horda de Esbirros|Bárbaros|Megacaballero|Chispitas|Bruja Nocturna|Mago|Ejército de Esqueletos|Gólem de Hielo|Dragones Esqueleto|Fantasma Real|Caballero Dorado|Arquera Mágica|Monje|Reina Arquera|Gran Minero|Pescador|Lanzadardos|Dragón Eléctrico|Fénix|Bola de Nieve|Terremoto|Hielo|Choza de Duendes`],
    ['f1Pilots', 'Pilotos de F1', '🏎️', 'juegos', 'Leyendas y pilotos actuales',
      `Max Verstappen|Lewis Hamilton|Charles Leclerc|Lando Norris|Fernando Alonso|Sergio Pérez|George Russell|Carlos Sainz|Oscar Piastri|Daniel Ricciardo|Sebastian Vettel|Michael Schumacher|Ayrton Senna|Alain Prost|Niki Lauda|Franco Colapinto|Juan Manuel Fangio|Kimi Räikkönen|Jenson Button|Nico Rosberg|Valtteri Bottas|Esteban Ocon|Pierre Gasly|Yuki Tsunoda|Lance Stroll|Alexander Albon|Kevin Magnussen|Nico Hülkenberg|Zhou Guanyu|Logan Sargeant|Jack Doohan|Oliver Bearman|Kimi Antonelli|Isack Hadjar|Gabriel Bortoleto|Liam Lawson|Mika Häkkinen|Nelson Piquet|Emerson Fittipaldi|Jim Clark|Jackie Stewart|Damon Hill|Jacques Villeneuve|Gilles Villeneuve|Mark Webber|Felipe Massa|Rubens Barrichello|David Coulthard|Nigel Mansell|Carlos Reutemann|Romain Grosjean|Mick Schumacher|Juan Pablo Montoya|Kamui Kobayashi|Pastor Maldonado`],
    ['pilotosCM', 'Pilotos CM', '🏁', 'juegos', 'Todos los pilotos de la historia CM',
      `TyC Diablo|TyC Real|TyC Pancho|Meme Fútbol|Medinazo|TyC Mufasa|Nachoklz|Pou Soviético|Boca Locura Mundial|Kosticneta|
      Ladrillo7|Cartero Posting|TyC Careta|SyA Sports|Shitposting Bloque|Zona Bostera|La Armenioneta|Bover|Insuneta Posting|TyC Micho|
      Iralaista|El Pibe Rasmus|Boselli Parodia|TyC Cheto|Mavigoat|Messi Panadero|Merentielismo|Futbolero CAI|Tito Calderón|Rayo News|
      ABC Tembo|Dinastía Millonaria|Mundo Cuervo|Leoneta|Sapian|Chat GPT|Gemini|River Plate Monumental|Al-Driver|Duki Galaxy|
      Hinchada C.F.C|LocosxMoron|Porro Sport|TyC Boludo|TyC Fuego`],
    ['alumnos3ro', 'Alumnos 3ro', '🎒', 'colegio', 'Los de 3ro',
      `Bauti|Beltina|Bernardita|Guada Molina|Simon Carranza|Emma Llugdar|Emma Carabajal|Fabri|Felipon|Fran|Gae|Guada Elias|Jana|Jazmin|Jere|Juana|Lara|Lola|Lolo|Lucia|Masao|Mateo|Matias|Santi Hiller|Nika|Julia|Olivia|Pedro|Santino|Simon Abbadie|Sofia|Thiago Michiels|Valentina|Victoria`],
    ['genteColegio', 'Gente del Colegio', '🏫', 'colegio', 'Alumnos, profes y preceptores',
      `Bauti|Beltina|Bernardita|Guada Molina|Simon Carranza|Emma Llugdar|Emma Carabajal|Fabri|Felipon|Fran|Gae|Guada Elias|Jana|Jazmin|Jere|Juana|Lara|Lola|Lolo|Lucia|Masao|Mateo|Matias|Santi Hiller|Nika|Julia|Olivia|Pedro|Santino|Simon Abbadie|Sofia|Thiago Michiels|Valentina|Victoria|La suplente de PDL|Diana Justel (Profe de Ingles)|Mara Camba (Profe de Ingles)|Cintia Milano (Profe de Plastica)|Vicky Lasarte (Profe de Matematica)|Julieta Levis (Profe de Matematica)|Debora Alvarez (Profe de Matematica)|Cyntia de La Vega (Profe de Matematica)|Francisco Santillan (Profe de Historia)|Angie Diz (Profe de PDL)|Mariana Fernandez (Profe de Biologia)|Estefania Maffei (Profe de Biologia)|Marcelo (Profe de Primaria Turno Mañana)|Eugenia Huinchulef (Profe de Construccion de Ciudadania)|Cintia Olsen (Profe de Taller)|Carmen (Profe de Teatro y Ciudadania)|Rocio Maldini (Profe de Fisico-Quimica)|Quesadilla|Gero (Hermano de Ramiro Ali)|Jano (1ro)|Uma (Hermana de Jana)|Tizi (Hermana de Lolo)|Ramiro|Felipe Sanchez|Joaco Lopez|Thiago Barcala|Simon Contartese|Juanse|Ezequiel|Luisiana|Milo|Manuel Saucedo|Julia Franchini|Alma (Bolivar)|Lucas (Preceptor)|Giuli (Preceptora)|Noe (Preceptora)|Isis (Preceptora)|Agucho (Recepción)`],
    ['profes', 'Profesores', '👩‍🏫', 'colegio', 'Los profes',
      `La suplente de PDL|Diana Justel (Profe de Ingles)|Mara Camba (Profe de Ingles)|Cintia Milano (Profe de Plastica)|Vicky Lasarte (Profe de Matematica)|Julieta Levis (Profe de Matematica)|Debora Alvarez (Profe de Matematica)|Cyntia de La Vega (Profe de Matematica)|Francisco Santillan (Profe de Historia)|Angie Diz (Profe de PDL)|Mariana Fernandez (Profe de Biologia)|Estefania Maffei (Profe de Biologia)|Marcelo (Profe de Primaria Turno Mañana)|Eugenia Huinchulef (Profe de Construccion de Ciudadania)|Cintia Olsen (Profe de Taller)|Carmen (Profe de Teatro y Ciudadania)|Rocio Maldini (Profe de Fisico-Quimica)|Tic (Profe de Tecnologia)|Lucia di Gregori (Profe de Ingles 1ro)|Pedro (Suplente Matematica)`],
    ['cosasCotidianas', 'Cosas Cotidianas (General)', '🏙️', 'cotidiano', 'Lo que ves todos los días',
      `Lápiz|Pizarrón|Tiza|Marcador|Botella de agua|Anteojos|Foco|Sofá|Auto|Bicicleta|Colectivo|Semáforo|Árbol|Pasto|Nube|Sol|Luna|Ducha|Reloj|Llavero|Moneda|Billete|Vela|Escalera|Ascensor|Vereda|Plaza|Banco de plaza|Kiosco|Supermercado|Farmacia|Paraguas|Linterna|Bolsa|Caja|Cinta métrica|Martillo|Destornillador|Tornillo|Pila|Candado|Timbre|Buzón|Diario|Ventilador|Aire acondicionado|Estufa|Radiador`],
    ['tecnologia', 'Tecnología', '💻', 'cotidiano', 'Aparatos y gadgets',
      `Celular|Auriculares|Cargador|Computadora|Mouse|Teclado|Monitor|Televisor|Control remoto|Batería portátil|Pen drive|Tablet|Notebook|Impresora|Parlante|Micrófono|Cámara de fotos|Router|Smartwatch|Consola de videojuegos|Joystick|Proyector|Disco externo|Cable USB|Webcam|Drone|Calculadora|Auriculares bluetooth|Lector de tarjetas|Smart TV|Alexa`],
    ['hogar', 'Hogar y Muebles', '🛋️', 'cotidiano', 'Todo lo que hay en una casa',
      `Llaves|Reloj de pared|Silla|Mesa|Cama|Almohada|Sábana|Frazada|Escoba|Pala|Tacho de basura|Lavarropas|Plancha|Percha|Espejo|Puerta|Ventana|Llave de luz|Enchufe|Zapatilla (eléctrica)|Lámpara|Cuadro|Maceta|Planta|Encendedor|Fósforos|Despertador|Paraguas|Sillón|Ropero|Mesa de luz|Biblioteca|Alfombra|Cortina|Persiana|Placard|Escritorio|Banqueta|Colchón|Cajonera|Perchero|Florero|Velador|Trapo de piso|Balde|Secador de piso|Plumero|Canasto de ropa`],
    ['cocina', 'Cocina', '🍳', 'cotidiano', 'Utensilios y electrodomésticos',
      `Heladera|Microondas|Horno|Pava eléctrica|Taza|Vaso|Plato|Tenedor|Cuchillo|Cuchara|Olla|Sartén|Esponja|Detergente|Termo|Mate|Bombilla|Yerbera|Azucarera|Servilleta|Mantel|Repasador|Licuadora|Batidora|Tostadora|Exprimidor|Rallador|Colador|Cucharón|Espátula|Tabla de picar|Abrelatas|Sacacorchos|Fuente|Bandeja|Jarra|Tupper|Papel aluminio|Film|Cafetera|Hornalla|Alacena`],
    ['higiene', 'Higiene Personal', '🧼', 'cotidiano', 'El baño y el cuidado personal',
      `Jabón|Champú|Acondicionador|Toalla|Cepillo de dientes|Pasta dental|Peine|Desodorante|Papel higiénico|Escobilla del baño|Perfume|Maquillaje|Alcohol en gel|Barbijo|Hilo dental|Enjuague bucal|Hisopos|Algodón|Crema|Protector solar|Afeitadora|Espuma de afeitar|Cortaúñas|Lima de uñas|Secador de pelo|Planchita|Cepillo de pelo|Gel|Toallitas húmedas`],
    ['ropa', 'Ropa y Accesorios', '👕', 'cotidiano', 'Lo que nos ponemos',
      `Zapatillas|Medias|Pantalón|Remera|Buzo|Campera|Ropa interior|Cinturón|Bolso|Billetera|Reloj|Lentes|Gorra|Gorro|Bufanda|Guantes|Camisa|Pollera|Vestido|Short|Jean|Ojotas|Botas|Pijama|Malla|Chaleco|Corbata|Traje|Mochila|Aros|Collar|Pulsera|Anillo|Sombrero|Calzas|Joggings`],
    ['utiles', 'Útiles Escolares', '✏️', 'cotidiano', 'La cartuchera completa',
      `Cuaderno|Lapicera|Tijera|Cinta scotch|Goma de borrar|Regla|Resaltador|Carpeta|Libro|Revista|Diario|Mochila|Cartuchera|Sacapuntas|Compás|Transportador|Escuadra|Lápiz negro|Lápices de colores|Fibras|Crayones|Plasticola|Hojas canson|Hojas rayadas|Abrochadora|Perforadora|Clip|Corrector|Calculadora científica|Agenda|Mapa|Diccionario|Block de hojas`],
    ['comidas', 'Comidas', '🍕', 'cotidiano', 'Lo que comemos todos los días',
      `Asado|Milanesa|Empanada|Pizza|Hamburguesa|Choripán|Ñoquis|Ravioles|Fideos|Lasaña|Tarta|Tortilla de papas|Locro|Pastel de papa|Puré|Ensalada|Sushi|Tacos|Pancho|Sándwich de miga|Medialuna|Alfajor|Dulce de leche|Helado|Flan|Torta|Facturas|Churros|Chocotorta|Pochoclo|Papas fritas|Nuggets|Arroz con pollo|Guiso|Sopa|Provoleta|Morcilla|Matambre|Vitel toné|Panqueques`],
    ['animales', 'Animales', '🐶', 'cotidiano', 'De la casa, la granja y la selva',
      `Perro|Gato|Caballo|Vaca|Chancho|Oveja|Gallina|Pato|Conejo|Hámster|León|Tigre|Elefante|Jirafa|Cebra|Mono|Gorila|Oso|Lobo|Zorro|Cocodrilo|Serpiente|Tortuga|Delfín|Tiburón|Ballena|Pulpo|Pingüino|Águila|Loro|Búho|Murciélago|Canguro|Koala|Panda|Hormiga|Abeja|Mariposa|Araña|Yaguareté`],
    ['profesiones', 'Profesiones', '👷', 'cotidiano', '¿De qué trabaja?',
      `Médico|Enfermero|Docente|Bombero|Policía|Abogado|Arquitecto|Ingeniero|Cocinero|Mozo|Albañil|Electricista|Plomero|Carpintero|Mecánico|Peluquero|Veterinario|Dentista|Piloto|Azafata|Astronauta|Periodista|Fotógrafo|Programador|Diseñador|Actor|Cantante|Futbolista|Árbitro|Colectivero|Taxista|Panadero|Carnicero|Kiosquero|Jardinero|Psicólogo|Contador|Científico|Youtuber|Streamer`],
    ['lugares', 'Lugares', '📍', 'cotidiano', 'Adónde vamos',
      `Escuela|Hospital|Plaza|Cancha|Estadio|Cine|Teatro|Shopping|Supermercado|Banco|Aeropuerto|Estación de tren|Playa|Montaña|Río|Lago|Bosque|Desierto|Museo|Biblioteca|Zoológico|Parque de diversiones|Gimnasio|Pileta|Restaurante|Heladería|Iglesia|Comisaría|Correo|Peluquería|Hotel|Camping|Club|Kiosco|Farmacia|Panadería|Verdulería|Carnicería|Oficina|Fábrica`],
    ['brawlstars', 'Brawlers de Brawl Stars', '⭐', 'juegos', 'Todos los brawlers',
      `Shelly|Colt|Bull|Brock|Rico|Spike|Barley|Jessie|Nita|Dynamike|El Primo|Mortis|Crow|Poco|Bo|Piper|Pam|Tara|Darryl|Penny|Frank|Gene|Tick|Leon|Rosa|Carl|Bibi|8-Bit|Sandy|Bea|Emz|Mr. P|Max|Jacky|Gale|Nani|Sprout|Surge|Colette|Amber|Lou|Byron|Edgar|Ruffs|Stu|Belle|Squeak|Grom|Buzz|Griff|Ash|Meg|Lola|Fang|Eve|Janet|Otis|Sam|Gus|Buster|Chester|Gray|Mandy|Willow|Maisie|Hank|Pearl|Angelo|Berry|Kit|Draco|Melodie|Lily|Clancy|Moe|Kenji`],
    ['nba', 'Jugadores de la NBA', '🏀', 'juegos', 'Básquet de la NBA',
      `Michael Jordan|LeBron James|Kobe Bryant|Stephen Curry|Kevin Durant|Shaquille O'Neal|Magic Johnson|Larry Bird|Tim Duncan|Manu Ginóbili|Luis Scola|Facundo Campazzo|Giannis Antetokounmpo|Nikola Jokić|Luka Dončić|Joel Embiid|Jayson Tatum|Kawhi Leonard|James Harden|Russell Westbrook|Kyrie Irving|Dwyane Wade|Dirk Nowitzki|Allen Iverson|Kareem Abdul-Jabbar|Wilt Chamberlain|Bill Russell|Hakeem Olajuwon|Victor Wembanyama|Anthony Edwards|Ja Morant|Devin Booker|Damian Lillard|Chris Paul|Paul George|Jimmy Butler|Klay Thompson|Draymond Green|Shai Gilgeous-Alexander|Zion Williamson`],
    ['tenistas', 'Tenistas', '🎾', 'juegos', 'Raquetas famosas',
      `Rafael Nadal|Roger Federer|Novak Djokovic|Carlos Alcaraz|Jannik Sinner|Andy Murray|Juan Martín del Potro|Guillermo Vilas|Gabriela Sabatini|David Nalbandian|Gastón Gaudio|Diego Schwartzman|Serena Williams|Venus Williams|Maria Sharapova|Iga Świątek|Aryna Sabalenka|Coco Gauff|Pete Sampras|Andre Agassi|Boris Becker|Björn Borg|John McEnroe|Steffi Graf|Martina Navratilova|Daniil Medvedev|Alexander Zverev|Stefanos Tsitsipas|Francisco Cerúndolo|Sebastián Báez`],
    ['videojuegos_gen', 'Videojuegos', '🕹️', 'juegos', 'Los juegos más jugados',
      `Minecraft|Fortnite|Roblox|GTA V|Among Us|Clash Royale|Clash of Clans|Brawl Stars|Free Fire|Call of Duty|Counter-Strike|Valorant|League of Legends|Rocket League|Mario Kart|Super Mario Bros|Zelda|Pokémon|Tetris|Pac-Man|Sonic|FIFA|EA Sports FC|The Sims|Fall Guys|Subway Surfers|Candy Crush|Angry Birds|Geometry Dash|Stumble Guys|Hollow Knight|Red Dead Redemption|God of War|The Last of Us|Spider-Man|Halo|Overwatch|Apex Legends|Terraria|Stardew Valley`]
  ];

  // Construcción + limpieza (sin duplicados ni vacíos)
  const CATEGORIES = RAW.map(([id, name, emoji, group, desc, items]) => {
    const seen = new Set();
    const list = items.split('|').map(s => s.trim()).filter(s => {
      if (!s) return false;
      const k = s.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    return { id, name, emoji, group, desc, items: list };
  });

  const BY_ID = {};
  CATEGORIES.forEach(c => { BY_ID[c.id] = c; });

  // ------------------------------------------------------------------ MODOS
  const MODES = {
    clasico: { name: 'Clásico', emoji: '🕵️', desc: 'Un impostor entre ustedes. Den pistas, discutan y voten.', minPlayers: 3 },
    doble: { name: 'Doble Impostor', emoji: '👥', desc: 'Dos impostores que se conocen entre sí. Ideal para grupos grandes (5+).', minPlayers: 5 },
    infiltrado: { name: 'Infiltrado', emoji: '🎭', desc: 'El impostor NO sabe que lo es: recibe otra palabra parecida de la misma categoría.', minPlayers: 3 },
    relampago: { name: 'Relámpago', emoji: '⚡', desc: 'Tiempos a la mitad y solo 2 rondas. Pensá rápido o perdés.', minPlayers: 3 },
    caos: { name: 'Caos', emoji: '🌀', desc: 'Puede haber 0, 1, 2 o 3 impostores. Nadie sabe cuántos. Si no hay ninguno, ¡voten "Saltar"!', minPlayers: 3 },
    emoji: { name: 'Solo Emojis', emoji: '😎', desc: 'Las pistas solo pueden ser emojis. Nada de letras ni números.', minPlayers: 3 },
    ciego: { name: 'A Ciegas', emoji: '🙈', desc: 'El impostor no conoce ni la categoría. Pura cara de póker.', minPlayers: 3 },
    detective: { name: 'Detective', emoji: '🔎', desc: 'Un jugador random es el Detective: en cada votación su voto vale doble.', minPlayers: 4 }
  };

  // ------------------------------------------------------------------ UTILIDADES
  function normalize(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/\(.*?\)/g, ' ')
      .replace(/[^a-z0-9ñ ]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // ¿La adivinanza del impostor coincide con la palabra secreta?
  function guessMatches(guess, word) {
    const g = normalize(guess);
    const w = normalize(word);
    if (!g || g.length < 3) return false;
    if (g === w) return true;
    const tokens = w.split(' ').filter(t => t.length >= 4);
    // Aceptar el apellido / palabra principal (ej: "Messi" para "Lionel Messi")
    if (tokens.length && tokens[tokens.length - 1] === g) return true;
    if (g.length >= 5 && w.includes(g) && g.split(' ').length >= 2) return true;
    return false;
  }

  function pickRandom(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Elige categoría + palabra secreta + palabra señuelo (para Infiltrado)
  function pickWord(categoryIds) {
    let ids = (categoryIds || []).filter(id => BY_ID[id]);
    if (!ids.length) ids = CATEGORIES.map(c => c.id);
    const cat = BY_ID[pickRandom(ids)];
    const word = pickRandom(cat.items);
    let decoy = word;
    if (cat.items.length > 1) {
      while (decoy === word) decoy = pickRandom(cat.items);
    }
    return { categoryId: cat.id, categoryName: cat.name, categoryEmoji: cat.emoji, word, decoy };
  }

  function totalItems() { return CATEGORIES.reduce((n, c) => n + c.items.length, 0); }

  const API = { GROUPS, CATEGORIES, BY_ID, MODES, normalize, guessMatches, pickRandom, shuffle, pickWord, totalItems };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.IMPOSTOR_DATA = API;
})(typeof window !== 'undefined' ? window : this);
