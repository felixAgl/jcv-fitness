// Video tutorials: public Spanish-language YouTube videos from third-party channels.
// Each id was checked on 2026-11-28 (public, embeddable, title matches the routine);
// durations are the real video length. Replace with JCV Fitness videos when available.

export interface VideoTutorial {
  id: string;
  title: string;
  description: string;
  youtubeId: string;
  duration: string;
  category: "ejercicios" | "nutricion" | "tecnica";
  isPremium: boolean;
  channel: string;
}

export const VIDEO_TUTORIALS: VideoTutorial[] = [
  // Free videos
  {
    id: "1",
    title: "Estiramiento completo 10 min",
    description: "Rutina de estiramiento completo para antes o despues del entreno",
    youtubeId: "dGVis2g-XVU",
    duration: "11:28",
    category: "ejercicios",
    isPremium: false,
    channel: "LUMOWELL Fitness",
  },
  {
    id: "2",
    title: "Cardio sin impacto 15 min",
    description: "Cardio sin saltos ni equipo, ideal para principiantes",
    youtubeId: "HN3EPyij8RA",
    duration: "15:48",
    category: "ejercicios",
    isPremium: false,
    channel: "Entrena Tu Body",
  },
  {
    id: "3",
    title: "Abdominales de pie 10 min",
    description: "Ejercicios de abdominales de pie, sin necesidad de suelo",
    youtubeId: "lHpuHDsx8zc",
    duration: "10:09",
    category: "tecnica",
    isPremium: false,
    channel: "Patripaan Shape",
  },
  // Premium videos
  {
    id: "4",
    title: "Full body con mancuernas 30 min",
    description: "Rutina completa de fuerza para todo el cuerpo con mancuernas",
    youtubeId: "2We3_XZ3ecM",
    duration: "32:01",
    category: "ejercicios",
    isPremium: true,
    channel: "Daniel Bollaín",
  },
  {
    id: "5",
    title: "Tren superior sin equipo 20 min",
    description: "Pecho, espalda, hombros y brazos con tu peso corporal",
    youtubeId: "zFZy8jeb8Ik",
    duration: "21:21",
    category: "ejercicios",
    isPremium: true,
    channel: "POWER HIIT TV",
  },
  {
    id: "6",
    title: "Piernas y gluteos 25 min",
    description: "Piernas y gluteos con mancuernas, nivel intermedio",
    youtubeId: "LsAQrcZwZHM",
    duration: "25:11",
    category: "ejercicios",
    isPremium: true,
    channel: "Fausto Murillo",
  },
  {
    id: "7",
    title: "Tabata HIIT 20 min",
    description: "Entrenamiento de alta intensidad para quemar grasa en casa",
    youtubeId: "cJZ9OlouOCc",
    duration: "20:18",
    category: "tecnica",
    isPremium: true,
    channel: "DenilBase",
  },
  {
    id: "8",
    title: "Fortalece tu core 15 min",
    description: "Fuerza y estabilidad del core sin equipo",
    youtubeId: "_ot5BaKal6U",
    duration: "17:34",
    category: "tecnica",
    isPremium: true,
    channel: "Vibra Bienestar",
  },
];

export const getYoutubeThumbnail = (youtubeId: string): string => {
  return `https://img.youtube.com/vi/${youtubeId}/mqdefault.jpg`;
};

export const getYoutubeUrl = (youtubeId: string): string => {
  return `https://www.youtube.com/watch?v=${youtubeId}`;
};
