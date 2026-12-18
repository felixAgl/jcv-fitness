// Reto 60 Pro Max nutrition guide: "PLAN DEFINICIÓN MUSCULAR", as the owner
// sent it (2026-12-18). Wording is the trainer's; only spelling was fixed.
// Rendered at view time for every plan with the V.I.P ONE routine, so nothing
// is stored per user and an edit here reaches all Reto participants.

export interface RetoPortion {
  food: string;
  amount: string;
}

export interface RetoMacroGroup {
  code: "P" | "CH" | "G" | "V";
  title: string;
  portions: RetoPortion[];
}

export const RETO_NUTRITION = {
  title: "PLAN DEFINICIÓN MUSCULAR",
  subtitle: "Reto 60 Pro Max 🔥",
  week: "Semana 1",
  // ponytail: null until the owner confirms the Reto check-in date; the source said "06 de Julio Lunes".
  checkDate: null as string | null,
  // Week 1 has a fasting drink; week 2 replaces it with a drink after meal 1.
  afterMeal1: null as string | null,
  rules: [
    "Vas a tomar entre 2 y 3 litros de agua al día 🚨 Vas a echarle 4 g de sal del Himalaya o de sal marina a cada litro de agua 🚨",
    "Vas a pesar todos los alimentos cocinados excepto la avena en hojuelas.",
    "Haz un cheat meal en la semana, es decir, una comida salida de tu plan (hamburguesa 🍔, pizza 🍕, sushi, empanadas argentinas, comida hindú, pollo apanado estilo coreano, pad thai, nems, Franui, helado o lo que más te guste que no esté dentro de tu plan). Ojalá sea tu comida 4 del domingo.",
  ],
  drinksAllowed: [
    "De 2 a 3 limonadas en el día (sin azúcar). La haces con 2 g de sal del Himalaya o sal marina",
    "Clight: de 2 a 3 por día",
    "Gaseosas cero: máximo una por día",
    "Máximo 3 cafés en el día",
    "Recuerda que la cantidad de agua que te corresponde va incluida en las bebidas que te vayas a tomar en el día",
  ],
  drinksForbidden: ["Leche", "Gaseosas", "Licor", "Mecatos y ultraprocesados", "Jugos (así sean sin azúcar)"],
  tips: [
    "Utiliza para endulzar preferiblemente stevia natural.",
    "Puedes elegir para tus comidas cualquiera de los alimentos que hay en cada macronutriente (P = proteína, CH = carbohidrato, G = grasa). Si quieres que te agregue algún alimento que no esté en tu tabla de macros, me hablas y te hago la conversión.",
    "Te sugiero que tengas un espacio de 3 horas entre cada comida. Si por algún motivo ocasionalmente no te da el tiempo, puedes juntar dos comidas en el día (lo más importante es cumplir con el requerimiento alimenticio de tu día).",
  ],
  lifesavers: [
    "100 g de crispetas con sal rosada del Himalaya o sal de mar",
    "1 barra de proteína con mínimo 13 g de proteína",
    "20 g de queso mozzarella + 15 g de mermelada o de arequipe light",
  ],
  seasonings:
    "Orégano, tomillo, romero, albahaca, cilantro, perejil, laurel, pimienta negra, cúrcuma, comino, curry, pimentón, etc.",
  oils: ["Aceite de coco", "Aceite de aguacate", "Grasa saturada (la que quede del chicharrón)"],
  macros: [
    {
      code: "P",
      title: "Proteínas 🥩🍖🍗🥚",
      portions: [
        { food: "PECHUGA DE POLLO", amount: "125g" },
        { food: "CARNE DE RES", amount: "120g" },
        { food: "CARNE DE CERDO", amount: "115g" },
        { food: "TILAPIA", amount: "145g" },
        { food: "HUEVOS ENTEROS", amount: "2" },
        { food: "SALMÓN", amount: "140g" },
        { food: "CLARAS DE HUEVO", amount: "3" },
        { food: "YOGURT GRIEGO", amount: "Mínimo 16g de proteína, máximo 4g de azúcar (1 sola porción al día)" },
        { food: "PROTEÍNA EN POLVO", amount: "1 servicio (máximo dos porciones al día)" },
        { food: "CAMARONES", amount: "125g" },
      ],
    },
    {
      code: "CH",
      title: "Carbohidratos 🍚🥔🍠",
      portions: [
        { food: "ARROZ", amount: "110g" },
        { food: "AREPA", amount: "65g (1 sola porción al día)" },
        { food: "PAPA", amount: "145g" },
        { food: "BATATA", amount: "150g" },
        { food: "PLÁTANO MADURO", amount: "95g" },
        { food: "AVENA EN HOJUELAS", amount: "45g" },
        { food: "LENTEJAS", amount: "150g" },
        { food: "FRÍJOLES", amount: "145g" },
        { food: "PASTA", amount: "95g" },
        { food: "GALLETAS DE ARROZ", amount: "3 y media" },
      ],
    },
    {
      code: "G",
      title: "Grasas 🥓🧀🥑",
      portions: [
        { food: "AGUACATE", amount: "60g" },
        { food: "QUESOS GRASOSOS", amount: "25g (entre más amarillo mejor)" },
        { food: "MANTEQUILLA DE MANÍ O PREFERIBLEMENTE DE ALMENDRAS", amount: "25g" },
        { food: "CHICHARRÓN", amount: "40g" },
      ],
    },
  ] as RetoMacroGroup[],
  meals: [
    { name: "Comida 1", combo: "P + CH" },
    { name: "Comida 2", combo: "P + CH" },
    { name: "Comida 3", combo: "P + CH" },
    { name: "Comida 4", combo: "P + CH" },
    { name: "Comida 5", combo: "P + G" },
  ],
  fasting: ("1 limón verde + 1 g de bicarbonato + 1 g de sal marina o rosada del Himalaya + 1 cucharada de miel en un vaso de 250 ml de agua (el gramo de bicarbonato, día de por medio).") as string | null,
  supplements: "Opcional (si quieres acelerar tus resultados). Comida 1: 1 sobrecito de M1.",
  checkIn: {
    how: "Mediante 3 fotos (1 frontal, 1 lateral, 1 posterior) + peso en kg y las siguientes medidas:",
    measures: [
      "Brazo (derecho e izquierdo)",
      "Pecho",
      "Cintura",
      "Cadera",
      "Pierna (derecha e izquierda)",
    ],
  },
};
const shared = RETO_NUTRITION;

/** Week 2 (owner, 2026-12-18): more salt, bigger P, smaller CH, new fats, vegetables in meal 5. */
export const RETO_NUTRITION_WEEK_2: typeof shared = {
  ...shared,
  week: "Semana 2",
  rules: [
    "Vas a tomar entre 2 y 3 litros de agua al día 🚨 Vas a echarle 5 g de sal del Himalaya o de sal marina a cada litro de agua 🚨",
    "Vas a pesar todos los alimentos cocinados excepto la avena en hojuelas.",
    "Haz un cheat meal en la semana, es decir, una comida salida de tu plan (hamburguesa 🍔, pizza 🍕 o lo que más te guste que no esté dentro de tu plan). Ojalá sea tu comida 5 del domingo.",
  ],
  macros: [
    {
      code: "P",
      title: "Proteínas 🥩🍖🍗🥚",
      portions: [
        { food: "PECHUGA DE POLLO", amount: "135g" },
        { food: "CARNE DE RES", amount: "130g" },
        { food: "CARNE DE CERDO", amount: "125g" },
        { food: "TILAPIA", amount: "155g" },
        { food: "HUEVOS ENTEROS", amount: "3" },
        { food: "SALMÓN", amount: "150g" },
        { food: "CLARAS DE HUEVO", amount: "4" },
        { food: "YOGURT GRIEGO", amount: "Mínimo 16g de proteína, máximo 4g de azúcar (1 sola porción al día)" },
        { food: "PROTEÍNA EN POLVO", amount: "1 servicio (máximo dos porciones al día)" },
        { food: "CAMARONES", amount: "135g" },
      ],
    },
    {
      code: "CH",
      title: "Carbohidratos 🍚🥔🍠",
      portions: [
        { food: "ARROZ", amount: "45g" },
        { food: "AREPA", amount: "25g (1 sola porción al día)" },
        { food: "PAPA", amount: "55g" },
        { food: "BATATA", amount: "60g" },
        { food: "PLÁTANO MADURO", amount: "40g" },
        { food: "AVENA EN HOJUELAS", amount: "20g" },
        { food: "LENTEJAS", amount: "60g" },
        { food: "FRÍJOLES", amount: "55g" },
        { food: "PASTA", amount: "40g" },
        { food: "GALLETAS DE ARROZ", amount: "1 y media" },
        { food: "QUINOA", amount: "20g" },
      ],
    },
    {
      code: "G",
      title: "Grasas 🥑",
      portions: [
        { food: "AGUACATE", amount: "80g" },
        { food: "FRUTOS SECOS", amount: "35g" },
        { food: "MANTEQUILLA DE ALMENDRAS", amount: "30g" },
        { food: "QUESO", amount: "35g" },
      ],
    },
    {
      code: "V",
      title: "Ensalada de vegetales 🥗🥒🥕🍅",
      portions: [{ food: "VEGETALES AL GUSTO", amount: "120g por porción" }],
    },
  ],
  meals: [
    { name: "Comida 1", combo: "P + CH" },
    { name: "Comida 2", combo: "P + CH" },
    { name: "Comida 3", combo: "P + CH" },
    { name: "Comida 4", combo: "P + CH" },
    { name: "Comida 5", combo: "P + G + V" },
  ],
  fasting: null,
  afterMeal1: "Te vas a tomar 1 cucharada de vinagre de sidra de manzana en 250 ml de agua.",
};

export const RETO_NUTRITION_WEEKS = [shared, RETO_NUTRITION_WEEK_2];
export type RetoNutritionWeek = (typeof RETO_NUTRITION_WEEKS)[number];

/** Reto week 1 is Dec 17-23, week 2 from Dec 24; after the last loaded week, keep showing it. */
export function currentRetoWeekIndex(day: number): number {
  return Math.min(RETO_NUTRITION_WEEKS.length - 1, Math.max(0, Math.ceil(day / 7) - 1));
}
