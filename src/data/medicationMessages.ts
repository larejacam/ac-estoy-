/**
 * Banco de 56 mensajes cálidos y aleatorios para recordatorios de medicación.
 * Mezcla: presencia y cuidado (sin dudas existenciales), motivación serena y datos curiosos livianos.
 */

export const MEDICATION_WARM_MESSAGES: string[] = [
  // Cuidado, afecto y presencia cercana
  'Holaa, ¿cómo estás hoy? ¿Sabés que sos re importante para los de afuera?',
  'Acá estoy para darte una mano con este ratito. No estás solo en esto.',
  'Un vasito de agua fresca y un minuto tranquilo también son parte de cuidarte.',
  'Que bueno que te estás dando este espacio hoy. Tu bienestar importa mucho.',
  'Frená treinta segundos, apoyá los pies y hacelo sin apuro.',
  '¿Ya tomaste un poco de agua hoy? Acompañá la toma despacio.',
  'Alguien ahí afuera agradece todos los días que estés bien.',
  'No hace falta hacer todo perfecto hoy, alcanza con este pequeño cuidado.',
  'Date un momento amable: hombros flojos, mandíbula suelta y seguimos.',
  'Cuidarte con estas pequeñas rutinas es una forma concreta de quererte.',
  'Qué lindo paso te estás regalando al acordarte de vos ahora.',
  'Si venías acelerado, usá este minuto para bajar un cambio antes de seguir.',
  'Tu cuerpo trabaja un montón por vos todos los días; hoy le devolvemos un mimo.',
  'Acordate de respirar suave mientras buscás el agua.',
  'A veces cuidarse es simplemente cumplir con este ratito tranquilo y nada más.',
  'Estás haciendo un re buen trabajo sosteniendo tus hábitos día a día.',
  'Que este aviso sea una caricia al día, nunca una presión.',
  'Si hoy está pesado, vamos paso a paso: primero este momento.',
  'Tu presencia suma muchísimo en la vida de la gente que te quiere.',
  'Regalate medio minuto de silencio lindo después de tomarla.',

  // Frases motivacionales serenas y realistas
  'Ir despacio también es avanzar. No tenés que apurar el resto del día.',
  'Un hábito chiquito sostenido con cariño vale más que mil exigencias.',
  'Hoy no hace falta resolver toda la semana, solo cuidar este momento.',
  'Cada día tranquilo que construís suma calma para tu cuerpo.',
  'Está bien necesitar pausas cortas en el medio de la jornada.',
  'Lo constante, aunque sea simple, siempre da frutos reales.',
  'Podés bajar dos cambios sin dejar de cuidar lo que te hace bien.',
  'A veces el mejor ritmo es simplemente el ritmo en el que podés respirar cómodo.',
  'Confiá en las cosas simples: agua, pausa y constancia.',
  'No te exijas perfección; celebrar cada pequeño cuidado alcanza y sobra.',
  'Mañana te vas a agradecer este ratito de orden de hoy.',
  'Cuidar tu rutina es regalarle tranquilidad a tu yo de más tarde.',
  'Incluso en días nublados, sostener un gesto amable cambia el clima interno.',
  'Paso corto, mente tranquila y agua a mano.',
  'Lo que hacés hoy por tu salud es un acto silencioso de fortaleza.',
  'Permitite atravesar el día con un poco más de suavidad.',
  'Cada toma registrada es una señal clara de que te estás acompañando.',
  'Bajar la exigencia también ayuda a que el cuerpo responda mejor.',

  // Datos curiosos breves y livianos
  'Dato lindo: las nutrias marinas se toman de las patas al dormir para no separarse.',
  'Dato curioso: los leones descansan hasta 20 horas al día cuidando su energía.',
  '¿Sabías? Los elefantes se comunican con vibraciones que sienten por los pies.',
  'Dato breve: el colibrí es el único pájaro capaz de volar hacia atrás.',
  'Dato tierno: los pingüinos suelen regalar una piedrita lisa como señal de afecto.',
  '¿Sabías? En Júpiter y Saturno las nubes guardan lluvias diminutas de diamantes.',
  'Dato curioso: las abejas reconocen rostros humanos y se acuerdan de flores amigas.',
  '¿Sabías? Hay olas nocturnas que brillan en azul gracias a microorganismos marinos.',
  'Dato lindo: los árboles de un bosque comparten nutrientes por sus raíces bajo tierra.',
  '¿Sabías? Los pulpos tienen tres corazones y nueve centros nerviosos en sus brazos.',
  'Dato curioso: el canto de las ballenas jorobadas viaja cientos de kilómetros bajo el agua.',
  '¿Sabías? El músculo del corazón es tan constante que bombea miles de litros por día.',
  'Dato breve: las tortugas marinas regresan después de años a la misma playa donde nacieron.',
  '¿Sabías? La luz del Sol tarda unos ocho minutos tranquilos en llegar hasta la Tierra.',
  'Dato lindo: los perros entienden mejor el tono cálido de la voz que las palabras largas.',
  '¿Sabías? Los delfines se ponen un silbido único que funciona como su propio nombre.',
  'Dato curioso: el olor a tierra mojada después de la lluvia se llama petricor.',
  '¿Sabías? Una sonrisa suave activa músculos que le avisan al cerebro que estás a salvo.',
];

let lastPickedIndex = -1;

export function pickNextWarmMedicationMessage(): string {
  if (MEDICATION_WARM_MESSAGES.length === 0) {
    return 'Holaa, ¿cómo estás hoy? Es hora de tu medicación.';
  }
  let next = Math.floor(Math.random() * MEDICATION_WARM_MESSAGES.length);
  if (MEDICATION_WARM_MESSAGES.length > 1 && next === lastPickedIndex) {
    next = (lastPickedIndex + 1) % MEDICATION_WARM_MESSAGES.length;
  }
  lastPickedIndex = next;
  return MEDICATION_WARM_MESSAGES[next];
}
