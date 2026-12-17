export const WALK_START_MESSAGES = [
  'Salir a dar una vuelta ya es cuidarte. No hace falta correr ni demostrar nada.',
  'Un paso a la vez, a tu ritmo. Respirar aire de afuera siempre suma.',
  'No hay relojes ni marcas que batir. Caminá como te quede cómodo hoy.',
  'Cada minuto que salís a despejar la cabeza es un regalo para vos.',
];

export const WALK_PROGRESS_CALM_MESSAGES = [
  'Vas muy bien. Sentí los pies apoyarse tranquilos y soltá los hombros.',
  'Qué lindo ritmo sereno. Mirá algún árbol, el cielo o algo que te guste.',
  'No hace falta apurarse: caminar suave también cuida el corazón y baja la tensión.',
  'Seguí a tu paso. Si querés frenar en un banco a mirar la cuadra, está perfecto.',
];

export const WALK_PROGRESS_BRISK_MESSAGES = [
  'Llevás un paso ágil y parejo. Estás sumando el doble de Puntos Cardio sin forzarte.',
  'Muy buen envión, siempre escuchando cómo te sentís y respirando tranquilo.',
  'Paso firme y sereno. Si necesitás bajar un cambio y seguir más lento, está bárbaro.',
];

export const WALK_DAILY_MILESTONE_MESSAGES = [
  '¡Qué lindo! Ya sumaste tu ratito diario para despejar la cabeza.',
  'Cuota diaria alcanzada con calma. Tu cuerpo y tu mente agradecen este paseo.',
  'Hermoso paso hoy. Ya hiciste algo muy bueno por vos sin apuros.',
];

export const WALK_WEEKLY_POINTS_GOAL_MESSAGES = [
  '¡Llegaste a los 150 Puntos Cardio de la semana! Todo a tu paso y sin presiones.',
  'Completaste la referencia semanal de movimiento de la OMS. Celebrá cuidarte así.',
];

export const WALK_WEEKLY_KM_GOAL_MESSAGES = [
  '¡Sumaste 25 km caminando esta semana! Cada cuadra tranquila contó.',
  'Llegaste a la referencia de 25 km semanales, paso a paso y a tu propio ritmo.',
];

export const WALK_ZERO_GUILT_NOTES = [
  'Los días en que caminás 5 minutos —o ninguno— también valen. Descansar es parte de estar bien.',
  'Si hoy solo pudiste dar una vuelta corta a la manzana, ya es un montón.',
  'Acá no hay rachas rotas ni puntajes que te reten. Mañana o cuando quieras volvés a salir.',
];

export function pickRandomWalkMessage(pool: string[], seed?: number): string {
  if (pool.length === 0) return '';
  const idx =
    typeof seed === 'number'
      ? Math.abs(Math.floor(seed)) % pool.length
      : Math.floor(Math.random() * pool.length);
  return pool[idx];
}
