import { OPTIONAL_REMOTE_FACTS_URL } from '../config/constants';
import type { CuriosityFact } from '../types/app';

/**
 * Banco local ampliado (30 datos reales sorprendentes) + cargador remoto opcional
 * con timeout corto y respaldo automático local para no inflar el peso de la APK.
 */
export const CURIOSITY_FACTS: CuriosityFact[] = [
  {
    id: 'fact-lions',
    category: 'Animales y descanso',
    title: 'Los leones descansan hasta 20 horas por día',
    fact: 'Aunque tienen uno de los rugidos más potentes del planeta —que viaja unos 8 kilómetros en la sabana—, pasan la mayor parte del día echados a la sombra cuidando su energía.',
    wonderNote: 'Incluso los animales más fuertes alternan acción con pausas largas.',
    imageSrc: '/src/assets/images/curiosity_lion_dusk_1797525495932.jpg',
    imageAlt: 'Un león descansando sereno al atardecer dorado en la sabana',
    svgTheme: 'lion',
    accent: 'sand',
  },
  {
    id: 'fact-otters',
    category: 'Océanos',
    title: 'Las nutrias marinas se toman de las patas al dormir',
    fact: 'Cuando flotan boca arriba para dormir en el mar, entrelazan sus patitas delanteras o se envuelven en algas para que la corriente no las separe del grupo.',
    wonderNote: 'Un gesto chiquito alcanza para sostener la calma en movimiento.',
    imageSrc: '/src/assets/images/curiosity_sea_otters_1797525496178.jpg',
    imageAlt: 'Dos nutrias marinas flotando tranquilas tomadas de las patas',
    svgTheme: 'ocean',
    accent: 'teal',
  },
  {
    id: 'fact-octopus',
    category: 'Océanos',
    title: 'El pulpo tiene tres corazones y nueve centros nerviosos',
    fact: 'Dos corazones impulsan la sangre hacia las branquias y un tercero la distribuye al resto del cuerpo. Además, cada brazo procesa información táctil propia.',
    wonderNote: 'La naturaleza resuelve lo complejo de formas increíbles.',
    imageSrc: '/src/assets/images/curiosity_octopus_deep_1797525498216.jpg',
    imageAlt: 'Un pulpo deslizándose en aguas profundas con luz suave',
    svgTheme: 'ocean',
    accent: 'lavender',
  },
  {
    id: 'fact-hummingbird',
    category: 'Aves',
    title: 'El colibrí es el único pájaro capaz de volar hacia atrás',
    fact: 'Sus alas dibujan un ocho en el aire hasta 50 veces por segundo y, para ahorrar energía durante la noche fría, entra en un descanso profundo llamado torpor.',
    wonderNote: 'Aun un corazón veloz sabe bajar la marcha cuando llega la noche.',
    imageSrc: '/src/assets/images/curiosity_hummingbird_twilight_1797525498382.jpg',
    imageAlt: 'Un colibrí suspendido frente a una flor al anochecer',
    svgTheme: 'bird',
    accent: 'teal',
  },
  {
    id: 'fact-bioluminescence',
    category: 'Océanos',
    title: 'Hay olas que brillan en azul sin calor ni electricidad',
    fact: 'Millones de microorganismos marinos llamados dinoflagelados emiten luz fría bioluminiscente cada vez que el movimiento suave del agua los roza de noche.',
    wonderNote: 'A veces la oscuridad revela luces que de día ni se ven.',
    imageSrc: '/src/assets/images/curiosity_bioluminescent_waves_1797525498611.jpg',
    imageAlt: 'Olas nocturnas iluminadas por bioluminiscencia azul',
    svgTheme: 'ocean',
    accent: 'lavender',
  },
  {
    id: 'fact-elephants',
    category: 'Animales',
    title: 'Los elefantes escuchan mensajes con las plantas de los pies',
    fact: 'Emiten vibraciones graves por debajo del oído humano que viajan kilómetros por el suelo y son captadas por sensores muy sensibles en sus patas.',
    wonderNote: 'Apoyar los pies firmes en el piso también conecta con lo real.',
    imageSrc: '/src/assets/images/curiosity_elephants_evening_1797525499658.jpg',
    imageAlt: 'Elefantes caminando juntos al anochecer',
    svgTheme: 'lion',
    accent: 'sand',
  },
  {
    id: 'fact-saturn-rain',
    category: 'Espacio',
    title: 'En Saturno y Júpiter llueven cristales diminutos de diamante',
    fact: 'Las tormentas atmosféricas transforman el metano en hollín que, al caer por capas de enorme presión, se comprime en grafito y pequeños diamantes.',
    wonderNote: 'Hasta las tormentas más raras del universo fabrican cosas valiosas.',
    imageAlt: 'Planeta anillado sereno rodeado de estrellas',
    svgTheme: 'space',
    accent: 'lavender',
  },
  {
    id: 'fact-trees-network',
    category: 'Naturaleza',
    title: 'Los árboles de un bosque comparten agua y nutrientes bajo tierra',
    fact: 'A través de redes de hongos microscópicos unidas a sus raíces, los árboles grandes ayudan a los más jóvenes que reciben menos sol.',
    wonderNote: 'Incluso en silencio, las redes de apoyo están funcionando.',
    imageAlt: 'Bosque tranquilo con raíces conectadas bajo la tierra',
    svgTheme: 'forest',
    accent: 'teal',
  },
  {
    id: 'fact-heart-power',
    category: 'Cuerpo humano',
    title: 'Tu corazón bombea más de 7.000 litros de sangre por día',
    fact: 'Es un músculo tan constante y entrenado que, sin que tengas que pensarlo ni darle órdenes, sostiene ese trabajo tranquilo todos los días de tu vida.',
    wonderNote: 'Tu cuerpo sabe cómo cuidarte incluso cuando vos estás cansado.',
    imageAlt: 'Pulso cálido y sereno del cuerpo humano',
    svgTheme: 'body',
    accent: 'sand',
  },
  {
    id: 'fact-dolphins-names',
    category: 'Océanos',
    title: 'Los delfines se llaman entre sí por su propio "nombre"',
    fact: 'Cada delfín desarrolla un silbido único desde chico y responde cuando otro compañero del grupo imita exactamente su tono para saludarlo.',
    wonderNote: 'Reconocernos con cariño también es parte de nuestra naturaleza.',
    imageAlt: 'Delfines nadando bajo la superficie tranquila del océano',
    svgTheme: 'ocean',
    accent: 'teal',
  },
  {
    id: 'fact-sunlight-trip',
    category: 'Espacio',
    title: 'La luz del Sol tarda ocho minutos y medio en llegar hasta vos',
    fact: 'Aunque viaja a casi 300.000 kilómetros por segundo, cada rayo tibio que toca tu ventana salió hace más de ocho minutos del corazón del Sol.',
    wonderNote: 'Todo en el universo se toma su tiempo para llegar.',
    imageAlt: 'Luz solar suave viajando por el espacio oscuro',
    svgTheme: 'space',
    accent: 'sand',
  },
  {
    id: 'fact-penguins-pebble',
    category: 'Aves',
    title: 'Los pingüinos regalan una piedrita lisa para cuidar a su pareja',
    fact: 'Los pingüinos papúa buscan durante horas la piedra más suave y redondeada de la playa para entregársela a su compañero y armar juntos el nido.',
    wonderNote: 'Los detalles sencillos valen muchísimo en cualquier vínculo.',
    imageAlt: 'Aves marinas tranquilas junto al agua fría',
    svgTheme: 'bird',
    accent: 'teal',
  },
  {
    id: 'fact-honeybees-faces',
    category: 'Naturaleza',
    title: 'Las abejas pueden reconocer rostros humanos',
    fact: 'Pese a tener un cerebro del tamaño de una semilla, agrupan ojos, nariz y boca como un patrón único, igual que hacemos nosotros al reconocer a un amigo.',
    wonderNote: 'Lo pequeño también es capaz de cosas asombrosas.',
    imageAlt: 'Flores y naturaleza serena al atardecer',
    svgTheme: 'forest',
    accent: 'sand',
  },
  {
    id: 'fact-whales-songs',
    category: 'Océanos',
    title: 'El canto de las ballenas jorobadas viaja cientos de kilómetros',
    fact: 'En aguas profundas del océano, sus melodías graves rebotan entre capas térmicas y llegan a otras manadas a distancias enormes.',
    wonderNote: 'Hay ritmos lentos hechos para viajar lejos sin apuro.',
    imageAlt: 'Olas profundas y calmas del océano nocturno',
    svgTheme: 'ocean',
    accent: 'lavender',
  },
  {
    id: 'fact-petrichor',
    category: 'Naturaleza',
    title: 'El olor a tierra mojada tiene nombre propio: petricor',
    fact: 'Proviene de aceites suaves que sueltan las plantas en días secos y que, al caer la primera lluvia, suben al aire en burbujas diminutas.',
    wonderNote: 'El aire cambia de perfume apenas cae un poco de agua.',
    imageAlt: 'Lluvia suave sobre hojas verdes del bosque',
    svgTheme: 'forest',
    accent: 'teal',
  },
  {
    id: 'fact-vagus-smile',
    category: 'Cuerpo humano',
    title: 'Aflojar la cara le envía señal de calma al cerebro',
    fact: 'Cuando soltás el entrecejo y suavizás las comisuras de la boca, los nervios faciales informan al tronco cerebral que no hay amenaza inmediata.',
    wonderNote: 'Un gesto físico sutil ayuda a cambiar el clima por dentro.',
    imageAlt: 'Ondas armónicas de calma en el sistema nervioso',
    svgTheme: 'body',
    accent: 'teal',
  },
  {
    id: 'fact-venus-day',
    category: 'Espacio',
    title: 'En Venus un día dura más que su propio año',
    fact: 'Venus gira tan despacio sobre sí mismo que tarda más en completar una vuelta sobre su eje que en dar toda la vuelta alrededor del Sol.',
    wonderNote: 'Ir lento también tiene lugar en el mapa del cielo.',
    imageAlt: 'Cielo estrellado profundo con planetas distantes',
    svgTheme: 'space',
    accent: 'lavender',
  },
  {
    id: 'fact-sea-turtles-home',
    category: 'Océanos',
    title: 'Las tortugas marinas vuelven a la misma playa donde nacieron',
    fact: 'Décadas después de salir al mar, usan el campo magnético terrestre como una brújula silenciosa para encontrar su costa original.',
    wonderNote: 'Aunque el camino sea largo, siempre se puede volver a casa.',
    imageAlt: 'Aguas marinas turquesas bajo cielo sereno',
    svgTheme: 'ocean',
    accent: 'teal',
  },
  {
    id: 'fact-swifts-sleep',
    category: 'Aves',
    title: 'Los vencejos pueden dormir brevemente mientras planean',
    fact: 'Algunas aves migratorias descansan un hemisferio cerebral por vez durante vuelos largos sobre el océano, manteniendo el equilibrio en el viento.',
    wonderNote: 'La naturaleza inventó formas increíbles de dosificar el descanso.',
    imageAlt: 'Ave planeando serena en el cielo del atardecer',
    svgTheme: 'bird',
    accent: 'lavender',
  },
  {
    id: 'fact-bananas-clouds',
    category: 'Naturaleza',
    title: 'Una nube común de verano pesa cientos de toneladas',
    fact: 'Aunque parezca algodón liviano flotando en el cielo, una nube cúmulo mediana contiene agua equivalente al peso de casi cien elefantes, suspendida en microgotas.',
    wonderNote: 'Incluso lo que pesa muchísimo puede sostenerse en el aire.',
    imageAlt: 'Nubes suaves y montañas al caer la tarde',
    svgTheme: 'forest',
    accent: 'lavender',
  },
  {
    id: 'fact-cats-purr',
    category: 'Animales',
    title: 'El ronroneo de los gatos vibra en frecuencias relajantes',
    fact: 'Oscila entre 25 y 150 hertzios, una vibración suave que los gatos usan tanto cuando están cómodos como para bajar su propia tensión física.',
    wonderNote: 'Un ritmo parejo y grave calma casi cualquier sistema nervioso.',
    imageAlt: 'Silueta felina tranquila descansando al atardecer',
    svgTheme: 'lion',
    accent: 'sand',
  },
  {
    id: 'fact-moon-quiescent',
    category: 'Espacio',
    title: 'Las huellas en la Luna pueden durar millones de años',
    fact: 'Como en la Luna no hay viento ni lluvia que erosione el polvo fino, una pisada suave queda intacta durante muchísimo tiempo.',
    wonderNote: 'Qué loco pensar lo quieto que está el cielo allá arriba.',
    imageAlt: 'Luna tranquila iluminando la noche oscura',
    svgTheme: 'space',
    accent: 'sand',
  },
  {
    id: 'fact-lungs-area',
    category: 'Cuerpo humano',
    title: 'Tus pulmones tienen una superficie interna enorme',
    fact: 'Si se desplegaran todos los millones de alvéolos microscópicos de tus pulmones, cubrirían casi la mitad de una cancha de tenis para que entre aire sin esfuerzo.',
    wonderNote: 'Tenés muchísimo espacio disponible para cada respiración.',
    imageAlt: 'Respiración profunda y flujo de aire suave',
    svgTheme: 'body',
    accent: 'teal',
  },
  {
    id: 'fact-flamingos-group',
    category: 'Aves',
    title: 'Los flamencos forman amistades estables dentro de la bandada',
    fact: 'Aunque viven en grupos enormes de miles de individuos, suelen elegir pasar el tiempo y buscar alimento siempre cerca de los mismos compañeros.',
    wonderNote: 'Estar cerca de caras conocidas da seguridad en cualquier lugar.',
    imageAlt: 'Aves descansando juntas junto al agua calma',
    svgTheme: 'bird',
    accent: 'sand',
  },
  {
    id: 'fact-aurora-colors',
    category: 'Espacio',
    title: 'Las auroras boreales pintan el cielo con oxígeno y nitrógeno',
    fact: 'Cuando partículas suaves del viento solar chocan con gases altos de la atmósfera terrestre, el oxígeno brilla en verde agua y el nitrógeno en violeta.',
    wonderNote: 'Nuestros propios colores de calma existen en el cielo polar.',
    imageAlt: 'Luces verdes y lavandas en el cielo nocturno',
    svgTheme: 'space',
    accent: 'teal',
  },
  {
    id: 'fact-koalas-sleep',
    category: 'Animales',
    title: 'Los koalas duermen abrazados a troncos frescos para regular calor',
    fact: 'En días tibios eligen árboles con corteza más fría y se quedan quietos ahorrando energía casi todo el día.',
    wonderNote: 'Buscar algo fresco y quieto es pura sabiduría animal.',
    imageAlt: 'Animal sereno descansando entre ramas del bosque',
    svgTheme: 'forest',
    accent: 'teal',
  },
  {
    id: 'fact-starfish-no-brain',
    category: 'Océanos',
    title: 'Las estrellas de mar ven la luz con puntitas en cada brazo',
    fact: 'Tienen pequeños sensores visuales en el extremo de cada brazo que les permiten orientarse hacia zonas iluminadas o refugios tranquilos en los corales.',
    wonderNote: 'No hace falta complicarse para encontrar un lugar seguro.',
    imageAlt: 'Fondo marino calmo con luz suave',
    svgTheme: 'ocean',
    accent: 'sand',
  },
  {
    id: 'fact-ears-balance',
    category: 'Cuerpo humano',
    title: 'El oído interno guarda cristales diminutos para el equilibrio',
    fact: 'Pequeñas estructuras microscópicas flotan en un líquido sereno dentro de tu oído y le avisan a tu cerebro hacia dónde inclinás la cabeza.',
    wonderNote: 'Cuando estás cansado o ansioso, apoyarte y mirar algo fijo lo ayuda al instante.',
    imageAlt: 'Equilibrio suave y ondas internas del cuerpo',
    svgTheme: 'body',
    accent: 'lavender',
  },
  {
    id: 'fact-dogs-sniff-time',
    category: 'Animales',
    title: 'Los perros perciben el paso del día por el rastro de olor',
    fact: 'Como los aromas en una casa se disipan gradualmente con las horas, el olfato de un perro distingue si saliste hace diez minutos o hace seis horas.',
    wonderNote: 'Por eso te reciben con tanta alegría apenas volvés.',
    imageAlt: 'Compañía serena y cálida al atardecer',
    svgTheme: 'lion',
    accent: 'teal',
  },
  {
    id: 'fact-bamboo-growth',
    category: 'Naturaleza',
    title: 'El bambú pasa años echando raíces antes de crecer hacia arriba',
    fact: 'Durante mucho tiempo parece que no asoma nada sobre la tierra, mientras construye una base subterránea firme capaz de doblarse con el viento sin quebrarse.',
    wonderNote: 'Lo que todavía no se nota por fuera igual se está fortaleciendo.',
    imageAlt: 'Bosque de bambú flexible bajo la brisa suave',
    svgTheme: 'forest',
    accent: 'teal',
  },
];

export function shuffleCuriosityFacts(items: CuriosityFact[]): CuriosityFact[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Cargador dinámico opcional desde internet / fuente remota con timeout corto
 * y respaldo automático al banco local sin afectar el funcionamiento offline ni inflar la APK.
 */
export async function fetchDynamicCuriosityFacts(
  url = OPTIONAL_REMOTE_FACTS_URL
): Promise<CuriosityFact[]> {
  if (!url) return [];
  try {
    const hasAbort = typeof AbortController !== 'undefined';
    const controller = hasAbort ? new AbortController() : null;
    const timer = controller ? window.setTimeout(() => controller.abort(), 2500) : null;
    const res = await fetch(
      url,
      controller ? { cache: 'no-store', signal: controller.signal } : { cache: 'no-store' }
    );
    if (timer !== null) window.clearTimeout(timer);
    if (!res.ok) return [];
    const data = (await res.json()) as unknown;
    if (!Array.isArray(data)) return [];
    return data.filter(
      (item): item is CuriosityFact =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as CuriosityFact).id === 'string' &&
        typeof (item as CuriosityFact).title === 'string' &&
        typeof (item as CuriosityFact).fact === 'string'
    );
  } catch {
    return [];
  }
}
