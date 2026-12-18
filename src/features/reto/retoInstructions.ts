// "Cómo hacerlo" technique steps for every exercise of the Reto 60 routine
// (retoPlan.ts). Keyed by the exerciseIds AS STORED in user_plans.plan_data
// and resolved at render time, so persisted plans pick them up without a data
// migration. Sets, reps, rests and holds stay in the trainer's `notes`.

export const RETO_HOW_TO: Record<string, string[]> = {
  "reto-sentadilla-peso-corporal": [
    "Párate con los pies al ancho de los hombros y las puntas un poco hacia afuera.",
    "Baja llevando la cadera hacia atrás, como si te sentaras en una silla.",
    "Mantén el pecho arriba y las rodillas en la misma dirección que las puntas de los pies.",
    "Sube empujando el suelo con todo el pie hasta quedar de pie.",
  ],
  sentadilla: [
    "Apoya la barra sobre la parte alta de la espalda, no sobre el cuello.",
    "Pies al ancho de los hombros, puntas un poco hacia afuera; toma aire y aprieta el abdomen.",
    "Baja llevando la cadera atrás y abajo, con la espalda recta y las rodillas siguiendo las puntas de los pies.",
    "Sube empujando el suelo con todo el pie y suelta el aire al final.",
  ],
  "reto-sumo": [
    "Separa los pies más que el ancho de los hombros, con las puntas hacia afuera.",
    "Sostén la mancuerna con los brazos estirados entre las piernas.",
    "Baja la cadera con el pecho arriba y las rodillas abiertas hacia las puntas de los pies.",
    "Sube apretando glúteos y aductores hasta quedar de pie.",
  ],
  "reto-aduccion-cadera-maquina": [
    "Siéntate con la espalda apoyada y las almohadillas por dentro de las rodillas.",
    "Cierra las piernas juntando las rodillas de forma controlada.",
    "Haz la pausa adentro que indica tu entrenador.",
    "Abre despacio hasta la posición inicial, sin dejar caer el peso.",
  ],
  "reto-sentadilla-hack-invertida": [
    "Colócate de frente al respaldo de la máquina, con los hombros bajo las almohadillas.",
    "Pies al ancho de la cadera en el centro de la plataforma.",
    "Baja flexionando las rodillas con la espalda firme y haz la pausa abajo.",
    "Sube empujando la plataforma sin bloquear del todo las rodillas.",
  ],
  "reto-elevacion-piernas-maquina": [
    "Apoya los antebrazos y la espalda en la máquina de elevación de piernas.",
    "Deja las piernas colgando y aprieta el abdomen.",
    "Sube las piernas sin balanceo hasta que la cadera quede doblada en ángulo recto.",
    "Baja despacio sin dejar que el cuerpo se balancee.",
  ],
  "reto-remo-maquina-sentada": [
    "Siéntate con el pecho contra el apoyo y los pies firmes.",
    "Toma los agarres con los brazos estirados y los hombros abajo.",
    "Tira llevando los codos hacia atrás y junta las escápulas.",
    "Vuelve despacio hasta estirar los brazos sin perder la postura.",
  ],
  "reto-jalon-cerrado-supino": [
    "Siéntate con los muslos bajo el apoyo y toma la barra con las palmas hacia ti, manos juntas.",
    "Inclina un poco el torso hacia atrás con el pecho arriba.",
    "Baja la barra hacia la parte alta del pecho llevando los codos hacia abajo.",
    "Sube controlando el peso hasta estirar los brazos.",
  ],
  "reto-biserie-biceps": [
    "Curl con barra zigzag: codos pegados al cuerpo, sube la barra sin balancear el torso.",
    "Baja la barra despacio hasta estirar los brazos.",
    "Sin descansar, toma las mancuernas con las palmas mirándose entre sí (martillo).",
    "Sube y baja las mancuernas con los codos fijos a los costados.",
    "Descansa al terminar los dos ejercicios, no entre ellos.",
  ],
  "reto-biserie-triceps": [
    "Extensión con lazo en polea: codos pegados al cuerpo, empuja el lazo hacia abajo y abre las puntas al final.",
    "Sube despacio hasta que los antebrazos queden paralelos al suelo.",
    "Sin descansar, siéntate y sostén una mancuerna con ambas manos detrás de la cabeza (copa).",
    "Estira los brazos hacia arriba con los codos apuntando al frente y baja controlado.",
    "Descansa al terminar los dos ejercicios, no entre ellos.",
  ],
  "reto-biserie-pecho": [
    "Banca inclinada: espalda y glúteos apoyados, baja las mancuernas a los lados del pecho.",
    "Empuja hacia arriba hasta casi juntar las mancuernas, sin bloquear los codos.",
    "Sin descansar, pasa a la banca plana y repite el mismo movimiento.",
    "Mantén los hombros apoyados en la banca durante todas las repeticiones.",
  ],
  "reto-triserie-hombro": [
    "Vuelos laterales: con los codos un poco doblados, sube las mancuernas a los lados hasta la altura de los hombros.",
    "Sin descansar, siéntate con la espalda apoyada y empuja las mancuernas desde los hombros hacia arriba (press militar).",
    "Sin descansar, inclina el torso hacia adelante y abre los brazos hacia los lados para el hombro posterior.",
    "Controla la bajada en los tres ejercicios y descansa solo al terminar la triserie.",
  ],
  curl_femoral: [
    "Acuéstate boca abajo con el rodillo justo encima de los talones.",
    "Sujeta los agarres y mantén la cadera pegada al banco.",
    "Lleva los talones hacia los glúteos y haz la pausa arriba.",
    "Baja despacio hasta casi estirar las piernas.",
  ],
  prensa: [
    "Apoya la espalda y la cadera en el respaldo y los pies en la plataforma al ancho de la cadera.",
    "Quita los seguros y baja la plataforma doblando las rodillas sin despegar la cadera.",
    "Empuja con todo el pie hasta casi estirar las piernas, sin bloquear las rodillas.",
    "Coloca los seguros antes de bajar de la máquina.",
  ],
  peso_muerto: [
    "Párate con la barra sobre la mitad del pie y los pies al ancho de la cadera.",
    "Agarra la barra con la espalda recta, el pecho arriba y los hombros sobre la barra.",
    "Sube empujando el suelo con las piernas y extendiendo la cadera, con la barra pegada al cuerpo.",
    "Baja la barra controlando, llevando la cadera atrás con la espalda recta.",
  ],
  "reto-sentadilla-sumo-steps": [
    "Párate con un pie sobre cada step, más abiertos que los hombros y con las puntas hacia afuera.",
    "Sostén la mancuerna con los brazos estirados entre las piernas.",
    "Baja la cadera por debajo de los steps con el pecho arriba y haz la pausa abajo.",
    "Sube apretando glúteos hasta quedar de pie.",
  ],
  wall_sit: [
    "Apoya toda la espalda en la pared con los pies separados al ancho de la cadera.",
    "Baja deslizando la espalda hasta que las rodillas queden a 90 grados.",
    "Rodillas sobre los tobillos y los pies completos en el suelo.",
    "Mantén la posición el tiempo indicado y sube deslizando por la pared.",
  ],
  "reto-isometria-abs": [
    "Apoya los antebrazos en el suelo con los codos debajo de los hombros.",
    "Estira las piernas y apóyate en las puntas de los pies.",
    "Aprieta abdomen y glúteos para formar una línea recta de cabeza a talones.",
    "Mantén la posición el tiempo indicado sin dejar caer la cadera.",
  ],
  hip_thrust: [
    "Apoya la parte alta de la espalda en el banco y la barra sobre la cadera.",
    "Pies firmes al ancho de la cadera, rodillas dobladas.",
    "Sube la cadera apretando los glúteos hasta alinear rodillas, cadera y hombros.",
    "Baja la cadera de forma controlada sin perder el apoyo de la espalda.",
  ],
  "reto-extension-cadera-maquina": [
    "Ajusta la máquina o la polea y apóyate con el torso estable.",
    "Lleva la pierna hacia atrás extendiendo la cadera, sin arquear la espalda baja.",
    "Aprieta el glúteo al final del movimiento.",
    "Vuelve despacio y completa las repeticiones de un lado antes de cambiar.",
  ],
  "reto-abduccion-de-ca": [
    "Siéntate con la espalda apoyada y las almohadillas por fuera de las rodillas.",
    "Abre las piernas empujando hacia afuera de forma controlada.",
    "Haz la pausa que indica tu entrenador en cada repetición.",
    "Vuelve despacio a la posición inicial sin soltar el peso.",
  ],
  sentadilla_sumo: [
    "Separa los pies más que el ancho de los hombros, con las puntas hacia afuera.",
    "Baja la cadera con el pecho arriba y las rodillas abiertas hacia las puntas de los pies.",
    "Haz la pausa abajo que indica tu entrenador.",
    "Sube empujando con todo el pie y aprieta los glúteos arriba.",
  ],
  "reto-biserie-rodillo-plancha": [
    "Rodillo: arrodíllate, toma las asas y aprieta el abdomen.",
    "Rueda hacia adelante hasta donde mantengas la espalda recta y vuelve tirando con el abdomen.",
    "Sin descansar, apoya los antebrazos y haz plancha con el cuerpo en línea recta.",
    "Mantén la plancha el tiempo indicado y descansa al terminar la biserie.",
  ],
  "reto-sabado-a-eleccion": [
    "Elige los dos ejercicios que más te gusten de cada día de entrenamiento.",
    "Haz cada ejercicio con la misma técnica que en su día.",
    "Realiza 2 series de 30 repeticiones de cada uno.",
    "Usa un peso que te permita completar las 30 repeticiones con buena forma.",
  ],
  "reto-sabado-abdomen": [
    "Elige un solo ejercicio de abdomen.",
    "Haz 10 series de 20 repeticiones, o 10 series de 1 minuto si eliges plancha.",
    "Mantén el abdomen apretado y la espalda baja apoyada o neutra.",
    "Haz cada repetición controlada, sin impulso.",
  ],
};

/** Steps for a reto exercise, or undefined when the id has none. */
export function getRetoHowTo(exerciseId: string): string[] | undefined {
  return RETO_HOW_TO[exerciseId];
}
