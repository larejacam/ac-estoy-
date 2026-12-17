export interface TimeGreetingInfo {
  momentLabel: string;
  headline: string;
  subtitle: string;
}

export function getTimeOfDayGreeting(firstName?: string): TimeGreetingInfo {
  const hour = new Date().getHours();
  const nameSuffix = firstName ? `, ${firstName}` : '';

  if (hour >= 0 && hour < 6) {
    return {
      momentLabel: 'Madrugada serena',
      headline: `Acá estoy con vos${nameSuffix}`,
      subtitle:
        'Si te despertaste o la noche cuesta, no luches contra el reloj. Quedate tranquilo un rato; estás a salvo.',
    };
  }

  if (hour >= 6 && hour < 12) {
    return {
      momentLabel: 'Mañana tranquila',
      headline: `Buen día${nameSuffix}, arrancamos sin apuro`,
      subtitle:
        'No hace falta resolver todo el día de entrada. Respirá un minuto y elegí ir a tu ritmo.',
    };
  }

  if (hour >= 12 && hour < 19) {
    return {
      momentLabel: 'Tarde en calma',
      headline: `Buenas tardes${nameSuffix}, bajemos un cambio`,
      subtitle:
        'Si la tarde viene pesada, apoyá los pies firmes en el piso y date permiso para hacer una pausa.',
    };
  }

  return {
    momentLabel: 'Noche de descanso',
    headline: `Buenas noches${nameSuffix}, hora de soltar`,
    subtitle:
      'Ya hiciste suficiente por hoy. Dejá que el cuerpo baje la guardia de a poco antes de descansar.',
  };
}
