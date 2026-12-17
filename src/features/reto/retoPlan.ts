// Reto 60 Pro Max routine: "PLAN DE ENTRENAMIENTO V.I.P ONE", as the owner
// sent it. Stored as plan_data (PlanDataWithProgress) with a customWorkout, so
// /plan/view renders it instead of a wizard-generated routine.
//
// Encoding rules:
// - `notes` keeps the owner's set lines verbatim, one per line: rest-pause,
//   MTUT, holds ("sostiene ... en cada Rep"), biseries/triseries and rests.
// - `sets` is the number of loggable sets (a rest-pause "4 Series" block counts
//   as 4; an MTUT block as 1; a biserie/triserie round as 1).
// - `reps` lists the reps of each set in order; `rest` is the rest the source
//   gives, or "libre" when it gives none.
// - `exerciseId` is a catalog id (media + history) only when the match is
//   unambiguous; otherwise a stable "reto-" id with no media.
import type { PlanDataWithProgress } from "@/features/plans/types";
import type { WorkoutDay, WorkoutExercise } from "@/features/wizard/types";

export const RETO_PLAN_NAME = "PLAN DE ENTRENAMIENTO V.I.P ONE";

const NO_REST = "libre";

function ex(
  exerciseId: string,
  name: string,
  sets: number,
  reps: string,
  lines: string[],
  rest: string = NO_REST
): WorkoutExercise {
  return { exerciseId, name, sets, reps, rest, notes: lines.join("\n") };
}

function day(
  dayNumber: number,
  name: string,
  muscleGroups: string[],
  exercises: WorkoutExercise[]
): WorkoutDay {
  // duration 0 = no estimate given by the trainer (the UI hides it).
  return { dayNumber, name, muscleGroups, exercises, duration: 0, restDay: false };
}

function rest(dayNumber: number): WorkoutDay {
  return { dayNumber, name: "DESCANSO", muscleGroups: [], exercises: [], duration: 0, restDay: true };
}

const LUNES = day(1, "PANTORRILLA + ABS", ["Pantorrilla", "ABS"], [
  ex("reto-sentadilla-peso-corporal", "SENTADILLA LIBRE CON EL PESO CORPORAL", 1, "50", [
    "(serie de aproximación)",
    "1 Serie x 50 Rep",
  ]),
  ex(
    "sentadilla",
    "SENTADILLA LIBRE CON BARRA",
    7,
    "30, 18, 18, rest-pause 15 x4",
    [
      "1 Serie x 30 Rep",
      "2 Series x 18 Rep",
      "1 Rest-pause; 4 Series x 15 Rep descansando 15 seg entre serie",
    ],
    "15 seg en el rest-pause"
  ),
  ex("reto-sumo", "SUMO", 4, "20, 18, 18, 15", [
    "1 Serie x 20 Rep",
    "2 Series x 18 Rep",
    "1 Serie x 15 Rep sostiene arriba 1 seg en cada Rep",
  ]),
  ex(
    "reto-aduccion-cadera-maquina",
    "ADUCCIÓN DE CADERA (hacia adentro) EN MÁQUINA SENTADO",
    7,
    "30, 15, 15, rest-pause 18 x4",
    [
      "1 Serie x 30 Rep",
      "2 Series x 15 Rep sostiene adentro 1 seg en cada Rep",
      "1 Rest-pause; 4 Series x 18 Rep descansando 15 seg entre serie",
    ],
    "15 seg en el rest-pause"
  ),
  ex("reto-sentadilla-hack-invertida", "SENTADILLA EN HACK INVERTIDA", 7, "15", [
    "7 Series x 15 Rep sostiene abajo 1 seg en cada Rep",
  ]),
  ex("reto-elevacion-piernas-maquina", "ELEVACIÓN DE PIERNAS EN MÁQUINA", 10, "20", [
    "ABS",
    "10 Series x 20 Rep",
  ]),
]);

const MARTES = day(2, "SUPERIOR", ["Superior"], [
  ex(
    "reto-remo-maquina-sentada",
    "REMO EN MÁQUINA SENTADA",
    7,
    "30, 20, 20, rest-pause 12 x4",
    [
      "1 Serie x 30 Rep",
      "2 Series x 20 Rep",
      "1 Rest-pause: 4 Series x 12 Rep descansando 15 seg entre serie",
    ],
    "15 seg en el rest-pause"
  ),
  ex("reto-jalon-cerrado-supino", "JALON EN POLEA CON AGARRE CERRADO EN SUPINO", 4, "20, 18, 15, 12", [
    "1 Serie x 20 Rep",
    "1 Serie x 18 Rep",
    "1 Serie x 15 Rep",
    "1 Serie x 12 Rep sostiene abajo 3 seg en cada Rep",
  ]),
  ex(
    "reto-biserie-biceps",
    "BISERIE DE BICEPS: BARRA ZIGZAG + MARTILLO CON MANCUERNAS",
    4,
    "15 + 15",
    [
      "4 biseries x 15 Rep (haces 15 Rep con barra zigzag - inmediatamente haces 15 Rep de martillo con mancuernas - descansas 1 min y así haces 4 biseries de estas)",
    ],
    "1 min"
  ),
  ex(
    "reto-biserie-triceps",
    "BISERIE DE TRICEPS: EXTENSIÓN EN POLEA CON LAZO + COPA SENTADA",
    4,
    "12 + 12",
    [
      "4 biseries x 12 Rep (haces 12 Rep de extensión de codos con lazo en polea - inmediatamente haces 12 Rep de copa con mancuerna sentado - descansas 1 min y así haces 4 biseries de estas)",
    ],
    "1 min"
  ),
  ex(
    "reto-biserie-pecho",
    "BISERIE DE BANCA INCLINADA PARA PECHO CON MANCUERNAS + BANCA PLANA PARA PECHO CON MANCUERNAS",
    4,
    "20 + 20",
    [
      "4 Series x 20 Rep: haces 20 Rep en banca inclinada - inmediatamente haces 20 Rep en banca plana - descansa de 1 a 3min y haces 4 biseries de estas",
    ],
    "1 a 3 min"
  ),
  ex(
    "reto-triserie-hombro",
    "TRISERIE DE HOMBRO: VUELOS LATERALES + PRESS MILITAR + POSTERIOR SENTADO CON MANCUERNAS",
    4,
    "12 + 12 + 12",
    [
      "4 Triseries x 12 Rep (haces 12 Rep de vuelos laterales con mancuernas - inmediatamente haces press Militar en banca sentado - inmediatamente haces posterior con mancuernas sentado - descansas de 1 a 3 min y haces 4 Triseries de estas)",
    ],
    "1 a 3 min"
  ),
]);

const MIERCOLES = day(3, "PIERNA ANTERIOR + ABS", ["Pierna anterior", "ABS"], [
  ex("reto-sentadilla-peso-corporal", "SENTADILLA LIBRE CON EL PESO CORPORAL", 1, "30", [
    "1 Serie x 30 Rep (Serie de aproximación)",
  ]),
  ex("curl_femoral", "FLEXIÓN DE RODILLAS EN MÁQUINA RECOSTADA BOCABAJO", 4, "30, 20, 20, 15", [
    "1 Serie x 30 Rep",
    "2 Series x 20 Rep",
    "1 Serie x 15 Rep sostiene arriba 1seg en cada Rep",
  ]),
  ex(
    "prensa",
    "PRENSA CON APOYO DESDE ARRIBA",
    7,
    "20, 18, 15, rest-pause 15 x4",
    [
      "1 Serie x 20 Rep",
      "1 Serie x 18 Rep",
      "1 Serie x 15 Rep",
      "1 Rest-pause: 4 Series x 15 Rep descansando 15 seg entre serie",
    ],
    "15 seg en el rest-pause"
  ),
  ex("peso_muerto", "PESO MUERTO CON BARRA", 4, "18", ["4 Series x 18 Rep"]),
  ex("reto-sentadilla-sumo-steps", "SENTADILLA SUMO CON STEPS", 4, "15", [
    "4 Series x 15 Rep sostiene abajo 1 seg en cada Rep",
  ]),
  ex("wall_sit", "ISOMETRÍAS APOYADA EN LA PARED", 4, "1 min", ["4 Series x 1 minuto"]),
  ex(
    "reto-isometria-abs",
    "ISOMETRÍA",
    4,
    "1 min",
    ["ABS", "4 Series x 1 minuto con descanso de 1 minuto entre serie"],
    "1 min"
  ),
]);

const VIERNES = day(5, "PANTORRILLA + ABS", ["Pantorrilla", "ABS"], [
  ex("sentadilla", "SENTADILLA LIBRE CON BARRA", 4, "15, 10, 10, MTUT", [
    "1 Serie x 15 Rep",
    "2 Series x 10 Rep pesado",
    "1 MTUT: 3 Rep lentas subiendo x 5 Rep normales x 2 veces seguidas",
  ]),
  ex("hip_thrust", "HIP THRUST", 4, "10", ["4 Series x 10 Rep pesado"]),
  ex(
    "reto-extension-cadera-maquina",
    "EXTENSIÓN DE CADERA EN MÁQUINA (o polea individual)",
    4,
    "10 c/lado",
    ["4 Series x 10 Rep pesado en cada lado"]
  ),
  ex(
    "reto-abduccion-de-ca",
    "ABDUCCIÓN DE CA (hacia adentro) EN MÁQUINA SENTADO",
    4,
    "12",
    ["4 Series x 12 Rep sostiene adentro 3 seg en cada Rep"]
  ),
  ex("sentadilla_sumo", "SENTADILLA SUMO", 4, "12", ["4 Series x 12 Rep sostiene abajo 1seg en cada Rep"]),
  ex("peso_muerto", "PESO MUERTO CON BARRA", 7, "10", ["7 Series x 10 Rep pesado"]),
  ex(
    "reto-biserie-rodillo-plancha",
    "BISERIE DE RODILLO + PLANCHA",
    4,
    "15 + 1 min",
    ["ABS", "15 Rep de rodillo - inmediatamente haces 1 min de plancha (descansa 1 min) y haces 4 biseries de estas"],
    "1 min"
  ),
]);

const SABADO = day(6, "SÁBADO: A ELECCIÓN", [], [
  ex("reto-sabado-a-eleccion", "DOS EJERCICIOS A ELECCIÓN DE CADA DÍA", 2, "30", [
    "ESCOGES DOS EJERCICIOS ( los que más te gusten de cada día ) Y VAS A REALIZAR 2 SERIES X 30 REP DE CADA UNO",
  ]),
  ex("reto-sabado-abdomen", "ABDOMEN: 1 EJERCICIO A ELECCIÓN", 10, "20 (plancha: 1 min)", [
    "de abdomen solo escoges 1 ejercicio y realizas 10 Series x 20 Rep o si eliges plancha 10 Series x 1 min",
  ]),
]);

export const RETO_PLAN_DATA: PlanDataWithProgress = {
  currentStep: 0,
  level: null,
  goal: null,
  time: 0,
  equipment: ["gym_completo"],
  duration: "2_meses",
  selectedExercises: [],
  selectedFoods: [],
  userName: "",
  userBodyData: null,
  customWorkout: {
    name: RETO_PLAN_NAME,
    notes: [
      "Vas a realizar 15 min de cardio liss en ayunas o post-entreno manteniendo tu frecuencia cardíaca entre 125 y 130 pulsaciones x minuto",
    ],
    days: [LUNES, MARTES, MIERCOLES, rest(4), VIERNES, SABADO, rest(7)],
  },
};
