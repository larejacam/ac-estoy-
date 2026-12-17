import { OPTIONAL_REMOTE_CARDS_URL } from '../config/constants';
import type { CalmCard, CalmDeckId } from '../types/app';

export interface CalmDeckMeta {
  id: CalmDeckId;
  label: string;
  tier: 'free' | 'plus';
  description: string;
}

export const CALM_DECKS: CalmDeckMeta[] = [
  {
    id: 'esencial',
    label: 'Generales',
    tier: 'free',
    description: 'Tarjetas con explicaciones simples, frases cálidas y alivio rápido.',
  },
  {
    id: 'noche',
    label: 'Para dormir',
    tier: 'plus',
    description: 'Noche y descanso: despertares de madrugada y calma antes de acostarse.',
  },
  {
    id: 'panico',
    label: 'Si hay susto',
    tier: 'plus',
    description: 'Momentos de susto o presión alta por nervios: ayuda paso a paso.',
  },
  {
    id: 'anclaje',
    label: 'Al cuerpo',
    tier: 'plus',
    description: 'Volver al cuerpo: cuello, estómago y sensación de mareo o extrañeza.',
  },
];

export const CALM_CARDS: CalmCard[] = [
  // =========================================================================
  // MAZO ESENCIAL (Fisiología + Motivación serena mezclada — Gratis)
  // =========================================================================
  {
    id: 'free-1',
    deck: 'esencial',
    category: 'Fisiología y presión',
    title: 'La adrenalina sube la presión de forma temporal',
    body: 'La adrenalina de un ataque de pánico puede subir la presión arterial de manera transitoria; cuando baja la alarma del cuerpo, suele volver a acomodarse sola.',
    anchorTip: 'Soltá los hombros y exhalá largo antes de preocuparte por el pulso.',
    tier: 'free',
  },
  {
    id: 'free-mot-1',
    deck: 'esencial',
    category: 'Aliento sereno',
    title: 'Ir despacio también es avanzar',
    body: 'No hace falta que hoy tengas todas las respuestas ni que rindas al máximo. Cuidar tu ritmo cuando el día pesa ya es un paso enorme.',
    anchorTip: 'Elegí hacer las cosas a media marcha durante la próxima hora.',
    tier: 'free',
  },
  {
    id: 'free-2',
    deck: 'esencial',
    category: 'Respiración y mareos',
    title: 'No te falta oxígeno en los pulmones',
    body: 'Sentir falta de aire o mareos en un pico de pánico suele venir de respirar rápido y superficial, no de que te falte oxígeno. Al exhalar lento se equilibra de nuevo.',
    anchorTip: 'Dejá salir el aire despacio por la boca, como soplando una sopa caliente.',
    tier: 'free',
  },
  {
    id: 'free-3',
    deck: 'esencial',
    category: 'Respuesta de alerta',
    title: 'Es una alarma pasajera, no un peligro real',
    body: 'Un pico de pánico activa el sistema de alerta, pero es una respuesta transitoria del cuerpo que tiende a ceder en pocos minutos porque no puede sostenerse indefinidamente.',
    anchorTip: 'Quedate quieto un minuto dejando que la ola pase sin pelearle.',
    tier: 'free',
  },
  {
    id: 'free-mot-2',
    deck: 'esencial',
    category: 'Aliento sereno',
    title: 'Ya atravesaste días difíciles antes',
    body: 'Incluso cuando pensaste que no ibas a poder sostenerlo, saliste adelante. No estás empezando de cero: tenés experiencia cuidándote.',
    anchorTip: 'Recordá una vez en que el susto pasó y pudiste volver a respirar tranquilo.',
    tier: 'free',
  },
  {
    id: 'free-4',
    deck: 'esencial',
    category: 'Tensiómetro y ansiedad',
    title: 'No te midas la presión en pleno pico',
    body: 'Tomarte la presión en medio de un ataque de pánico puede disparar más ansiedad al mirar el número. Primero respirá, bajá un cambio y recién después controlate en reposo.',
    anchorTip: 'Guardá el tensiómetro un rato y sentate con la espalda bien apoyada.',
    tier: 'free',
  },
  {
    id: 'free-5',
    deck: 'esencial',
    category: 'Sistema nervioso',
    title: 'Exhalar más largo frena el ritmo cardíaco',
    body: 'El nervio vago responde directamente a la exhalación lenta. Alargar un poco más la salida del aire le avisa al corazón que el entorno es seguro.',
    anchorTip: 'No llenes de más: enfocáte solo en soltar el aire sin apuro.',
    tier: 'free',
  },
  {
    id: 'free-mot-3',
    deck: 'esencial',
    category: 'Aliento sereno',
    title: 'Tu valor no depende de cuánto producís hoy',
    body: 'Tener un día más sensible o cansado no te quita valor ni te hace frágil. Sos humano, y el cuerpo también pide pausas amables.',
    anchorTip: 'Sacate de encima una tarea que tranquilamente puede esperar hasta mañana.',
    tier: 'free',
  },
  {
    id: 'free-6',
    deck: 'esencial',
    category: 'Cuerpo y anclaje',
    title: 'Apoyá los talones firmes contra el piso',
    body: 'Sentir el peso real de tus piernas y el contacto de los pies saca atención del bucle mental y devuelve señales físicas concretas al cerebro.',
    anchorTip: 'Notá si el piso está fresco o tibio bajo las plantas de tus pies.',
    tier: 'free',
  },
  {
    id: 'free-7',
    deck: 'esencial',
    category: 'Reflejo natural',
    title: 'El agua fresca activa un freno fisiológico',
    body: 'Tomar un sorbo de agua fresca o mojarte apenas la nuca y las muñecas estimula un reflejo natural que ayuda a desacelerar el pulso.',
    anchorTip: 'Tomá dos tragos chicos sintiendo el recorrido del agua.',
    tier: 'free',
  },
  {
    id: 'free-mot-4',
    deck: 'esencial',
    category: 'Aliento sereno',
    title: 'Lo pequeño hecho con cariño suma un montón',
    body: 'Tomar agua, anotar cómo te sentís o respirar dos minutos parecen cosas chicas, pero ordenan el día cuando la cabeza está ruidosa.',
    anchorTip: 'Felicitate por haber abierto este espacio para cuidarte ahora.',
    tier: 'free',
  },
  {
    id: 'free-8',
    deck: 'esencial',
    category: 'Tensión muscular',
    title: 'El pecho apretado suele ser tensión muscular',
    body: 'Cuando estamos en guardia contraemos sin querer el diafragma, el cuello y la mandíbula. Esa rigidez se siente opresiva aunque el corazón esté sano.',
    anchorTip: 'Despegá la lengua del paladar y dejá caer la mandíbula.',
    tier: 'free',
  },
  {
    id: 'free-9',
    deck: 'esencial',
    category: 'Mente acelerada',
    title: 'Un pensamiento catastrófico no es una profecía',
    body: 'Con el sistema nervioso agotado, la mente fabrica escenarios extremos buscando protegerte. Que aparezca una idea fea no la vuelve cierta.',
    anchorTip: 'Decite por dentro: "es ruido de cansancio, no un hecho".',
    tier: 'free',
  },
  {
    id: 'free-10',
    deck: 'esencial',
    category: 'Presente',
    title: 'No tenés que resolver toda la semana hoy',
    body: 'La ansiedad mezcla diez problemas futuros en un solo segundo. Este momento únicamente pide que estés acá, bajando dos cambios.',
    anchorTip: 'Elegí una sola cosa mínima para hacer después, y nada más.',
    tier: 'free',
  },
  {
    id: 'free-mot-5',
    deck: 'esencial',
    category: 'Aliento sereno',
    title: 'No estás solo aunque estés en tu casa en silencio',
    body: 'Afuera hay personas que te quieren bien y valoran tu presencia incluso en tus días más tranquilos o apagados.',
    anchorTip: 'Si te nace, mandale un "hola" simple a alguien de confianza sin tener que explicar nada.',
    tier: 'free',
  },
  {
    id: 'free-11',
    deck: 'esencial',
    category: 'Sensaciones físicas',
    title: 'El hormigueo en manos es por hiperventilación',
    body: 'Respirar rápido baja momentáneamente el dióxido de carbono en sangre y produce cosquilleo en dedos o labios. Es inofensivo y desaparece al respirar más despacio.',
    anchorTip: 'Apoyá las palmas tibias sobre tus muslos y soltá el aire lento.',
    tier: 'free',
  },
  {
    id: 'free-12',
    deck: 'esencial',
    category: 'Visión',
    title: 'Ampliá la mirada hacia los costados',
    body: 'El estrés estrecha la vista en forma de túnel. Mirar un punto amplio de la habitación o una ventana ayuda a activar la respuesta de calma.',
    anchorTip: 'Sin mover la cabeza, notá dos objetos que estén a tus costados.',
    tier: 'free',
  },
  {
    id: 'free-13',
    deck: 'esencial',
    category: 'Movimiento suave',
    title: 'Sacudí despacio las manos si sentís electricidad',
    body: 'La descarga de estrés deja energía lista para correr. Mover suavemente los dedos o caminar lento por el cuarto ayuda a metabolizar esa adrenalina.',
    anchorTip: 'Abrí y cerrá los puños despacio tres veces.',
    tier: 'free',
  },
  {
    id: 'free-14',
    deck: 'esencial',
    category: 'Ritmo cardíaco',
    title: 'Sentir un latido fuerte no significa falla',
    body: 'Con el cuerpo en alerta, el corazón bombea con más fuerza y se vuelve más perceptible. Notarlo da susto, pero es parte normal de la respuesta al estrés.',
    anchorTip: 'Apoyá una mano en el pecho y acompañá el ritmo sin asustarte.',
    tier: 'free',
  },
  {
    id: 'free-15',
    deck: 'esencial',
    category: 'Postura',
    title: 'Abrí un poco el pecho al sentarte',
    body: 'Encorvarse comprime el abdomen y dificulta respirar profundo sin esfuerzo. Apoyar la espalda recta pero floja libera espacio al diafragma.',
    anchorTip: 'Llevá los hombros apenas hacia atrás y después dejalos caer.',
    tier: 'free',
  },
  {
    id: 'free-16',
    deck: 'esencial',
    category: 'Ruido mental',
    title: 'Menos pantalla y menos noticias por un rato',
    body: 'Leer síntomas o malas noticias durante un susto alimenta la señal de peligro en el cerebro. Darle pausa a los estímulos corta el círculo.',
    anchorTip: 'Bajale un punto el brillo al teléfono y quedate en esta pantalla.',
    tier: 'free',
  },
  {
    id: 'free-17',
    deck: 'esencial',
    category: 'Glucosa y estrés',
    title: 'El estrés y la falta de descanso también alteran valores',
    body: 'Tanto la presión como la glucosa pueden oscilar con noches malas o momentos de nervios. Un registro aislado alto no define todo tu cuadro.',
    anchorTip: 'Anotá el contexto en Seguimiento para mirarlo después con calma.',
    tier: 'free',
  },
  {
    id: 'free-18',
    deck: 'esencial',
    category: 'Autocompasión',
    title: 'No te enojes por sentir ansiedad',
    body: 'Pelear contra el síntoma o frustrarte por estar nervioso suma una segunda capa de estrés. Tratate como tratarías a alguien querido en un mal día.',
    anchorTip: 'Decite despacio: "puedo ir de a poco, no tengo que demostrar nada".',
    tier: 'free',
  },

  // =========================================================================
  // PLAN PLUS — MAZO 1: NOCHE Y DESCANSO (6 tarjetas)
  // =========================================================================
  {
    id: 'plus-noche-1',
    deck: 'noche',
    category: 'Noche y descanso',
    title: 'Si te despertaste acelerado, no luches',
    body: 'Dar vueltas mirando la hora suma más tensión. Quedate acostado descansando el cuerpo igual: el reposo tranquilo también repara aunque no duermas ya.',
    anchorTip: 'Aflojá los párpados y dejá que las manos pesen sobre el colchón.',
    tier: 'plus',
  },
  {
    id: 'plus-noche-2',
    deck: 'noche',
    category: 'Noche y descanso',
    title: 'Prepará la bajada antes de acostarte',
    body: 'Pasar directo de preocupaciones o mensajes a la almohada deja la mente en quinta marcha. Diez minutos de luz baja cambian el descanso.',
    anchorTip: 'Usá Pantalla grande con sonido natural antes de apagar todo.',
    tier: 'plus',
  },
  {
    id: 'plus-noche-3',
    deck: 'noche',
    category: 'Noche y descanso',
    title: 'Los pensamientos de madrugada exageran todo',
    body: 'De noche la corteza racional descansa y cualquier preocupación parece gigante. No tomes decisiones ni saques conclusiones a las tres de la mañana.',
    anchorTip: 'Decite: "mañana con luz lo veo distinto; ahora solo descanso".',
    tier: 'plus',
  },
  {
    id: 'plus-noche-4',
    deck: 'noche',
    category: 'Noche y descanso',
    title: 'Aflojá el cuerpo de los pies hacia arriba',
    body: 'Soltar un dedo, luego el tobillo, las pantorrillas y la cara le avisa al sistema nervioso que no hace falta vigilar nada mientras dormís.',
    anchorTip: 'Dejá que los pies caigan flojos hacia los costados.',
    tier: 'plus',
  },
  {
    id: 'plus-noche-5',
    deck: 'noche',
    category: 'Noche y descanso',
    title: 'Si el silencio pesa, elegí un sonido constante',
    body: 'Un murmullo parejo de lluvia, viento o agua suaviza los ruidos repentinos de la noche y evita que el oído quede en guardia.',
    anchorTip: 'Probá el sonido natural suave de la app a volumen bajo.',
    tier: 'plus',
  },
  {
    id: 'plus-noche-6',
    deck: 'noche',
    category: 'Noche y descanso',
    title: 'Descansar sin dormir enseguida también cuenta',
    body: 'Quitarle exigencia al sueño reduce el cortisol. Cerrar los ojos y respirar lento ya le da un respiro real al corazón.',
    anchorTip: 'Soltá la mandíbula y apoyá la cabeza más pesada en la almohada.',
    tier: 'plus',
  },

  // =========================================================================
  // PLAN PLUS — MAZO 2: PÁNICO Y PRESIÓN (6 tarjetas)
  // =========================================================================
  {
    id: 'plus-panico-1',
    deck: 'panico',
    category: 'Pánico y presión',
    title: 'El miedo a que vuelva el pico alimenta el pico',
    body: 'Quedar esperando el próximo síntoma mantiene encendido el radar. Recordá que ya pasaste otros momentos difíciles y este también va a ceder.',
    anchorTip: 'Entrá a Datos curiosos o Dibujar con el dedo unos minutos para distraer la cabeza.',
    tier: 'plus',
  },
  {
    id: 'plus-panico-2',
    deck: 'panico',
    category: 'Pánico y presión',
    title: 'Es normal sentir agotamiento después del pico',
    body: 'Cuando cede la ansiedad suele aparecer sueño, frío suave o ganas de silencio. Es tu organismo recuperando energía tras estar en guardia.',
    anchorTip: 'Date permiso para bajar la exigencia durante las próximas horas.',
    tier: 'plus',
  },
  {
    id: 'plus-panico-3',
    deck: 'panico',
    category: 'Pánico y presión',
    title: 'Cuidá tus próximas dos horas',
    body: 'Evitá cafeína, discusiones o apuros justo después de un susto. Tu sistema nervioso necesita terreno amable para reacomodarse.',
    anchorTip: 'Tomate agua fresca o una infusión tibia sin cafeína.',
    tier: 'plus',
  },
  {
    id: 'plus-panico-4',
    deck: 'panico',
    category: 'Pánico y presión',
    title: 'Esperá reposar antes de controlar la presión',
    body: 'Medirse tres veces seguidas en cinco minutos solo captura la ola de nervios. Esperá diez minutos tranquilos, sentado y sin hablar.',
    anchorTip: 'Anotá después cómo te sentías cuando te tomaste el registro.',
    tier: 'plus',
  },
  {
    id: 'plus-panico-5',
    deck: 'panico',
    category: 'Pánico y presión',
    title: 'Compartir lo que sentís descomprime',
    body: 'No tenés que atravesar cada susto en silencio. Decirle a alguien cercano "hoy estoy un poco pasado de rosca" quita peso de encima.',
    anchorTip: 'Mandá un mensaje breve o sentate cerca de alguien que te dé paz.',
    tier: 'plus',
  },
  {
    id: 'plus-panico-6',
    deck: 'panico',
    category: 'Pánico y presión',
    title: 'Sanar no es una línea recta',
    body: 'Tener un día más sensible después de varios días buenos no es retroceder. Es parte natural de un sistema nervioso aprendiendo a confiar.',
    anchorTip: 'Mirá tu proceso en semanas, no en un rato puntual.',
    tier: 'plus',
  },

  // =========================================================================
  // PLAN PLUS — MAZO 3: ANCLAJE RÁPIDO (6 tarjetas)
  // =========================================================================
  {
    id: 'plus-anclaje-1',
    deck: 'anclaje',
    category: 'Anclaje rápido',
    title: 'Volvé al lugar físico donde estás ahora',
    body: 'Mirá alrededor sin apuro y ubicá tres tonos suaves, dos sonidos lejanos y una textura cerca de tu mano para anclar tu atención en el presente.',
    anchorTip: 'Tocá la tela de tu ropa o la madera de la mesa con atención.',
    tier: 'plus',
  },
  {
    id: 'plus-anclaje-2',
    deck: 'anclaje',
    category: 'Anclaje rápido',
    title: 'Soltá el cuello por capas',
    body: 'Muchas veces los mareos leves o la pesadez en la nuca nacen de horas cargando tensión en los trapecios y la base del cráneo.',
    anchorTip: 'Subí los hombros 3 segundos y dejalos caer pesados al exhalar.',
    tier: 'plus',
  },
  {
    id: 'plus-anclaje-3',
    deck: 'anclaje',
    category: 'Anclaje rápido',
    title: 'Sentirse raro o distante también es defensa del estrés',
    body: 'Cuando el cerebro se satura puede generar sensación de irrealidad o extrañeza pasajera. No significa perder el control; es cansancio nervioso.',
    anchorTip: 'Nombrá en voz baja tres objetos cotidianos que tengas enfrente.',
    tier: 'plus',
  },
  {
    id: 'plus-anclaje-4',
    deck: 'anclaje',
    category: 'Anclaje rápido',
    title: 'El estómago cerrado responde al mismo sistema',
    body: 'En estado de alerta el cuerpo frena la digestión y puede dar nudo en la panza o náuseas suaves. Al bajar la tensión, el estómago se suelta.',
    anchorTip: 'Apoyá una mano tibia sobre el abdomen y respirá hacia ahí.',
    tier: 'plus',
  },
  {
    id: 'plus-anclaje-5',
    deck: 'anclaje',
    category: 'Anclaje rápido',
    title: 'Los chuchos o calores súbitos también pasan',
    body: 'La redistribución de sangre durante la ansiedad da oleadas de calor o escalofríos en brazos y cara. Se regulan solos en minutos.',
    anchorTip: 'Aflojate el cuello de la camisa o buscá un poco de aire fresco.',
    tier: 'plus',
  },
  {
    id: 'plus-anclaje-6',
    deck: 'anclaje',
    category: 'Anclaje rápido',
    title: 'Cambiá de temperatura o de postura despacio',
    body: 'Si venís sentado mucho rato con la cabeza llena de ruido, pararte lento, estirar los brazos y mirar por una ventana corta la inercia.',
    anchorTip: 'Estirá los dedos bien abiertos y aflojalos exhalando largo.',
    tier: 'plus',
  },
];

export function shuffleCalmCards(cards: CalmCard[]): CalmCard[] {
  const copy = [...cards];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export async function fetchOptionalRemoteCalmCards(
  url = OPTIONAL_REMOTE_CARDS_URL
): Promise<CalmCard[]> {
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
      (item): item is CalmCard =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as CalmCard).id === 'string' &&
        typeof (item as CalmCard).title === 'string' &&
        typeof (item as CalmCard).body === 'string' &&
        ((item as CalmCard).tier === 'free' || (item as CalmCard).tier === 'plus')
    );
  } catch {
    return [];
  }
}
