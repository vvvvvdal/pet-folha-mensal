// The tutorial series on the program's YouTube channel. Each part has a horizontal cut for computers
// and a vertical Short for phones; the thumbnails are local frames, so nothing loads from YouTube before a tap.
export const TUTORIAL_CHANNEL_URL = "https://www.youtube.com/@petfolha";

export type TutorialVideo = {
  number: string;
  title: string;
  /** Length of the computer cut, as shown in the list. */
  duration: string;
  /** YouTube id of the horizontal video. */
  computer: string;
  /** YouTube id of the vertical Short. */
  phone: string;
  thumbnail: string;
};

export const TUTORIAL_VIDEOS: TutorialVideo[] = [
  { number: "00", title: "PET Folha em 1 minuto", duration: "0:43", computer: "6Aq9r_TUC_E", phone: "smk1YcifLcg", thumbnail: "/images/tutoriais/00.jpg" },
  { number: "01", title: "Primeiro acesso", duration: "0:44", computer: "Dt7yOLxnZgQ", phone: "cQYaWpY7Wcc", thumbnail: "/images/tutoriais/01.jpg" },
  { number: "02", title: "Lançar uma atividade", duration: "0:46", computer: "8GUP0LvCKyU", phone: "DIL66nyYiEo", thumbnail: "/images/tutoriais/02.jpg" },
  { number: "03", title: "Enviar ao Forms", duration: "0:43", computer: "veT8rohurkU", phone: "RjVJOZdOROA", thumbnail: "/images/tutoriais/03.jpg" },
  { number: "04", title: "Comprovantes", duration: "0:41", computer: "De6ZPpeAbFI", phone: "05EuPS5Z6kg", thumbnail: "/images/tutoriais/04.jpg" },
  { number: "05", title: "Gerar, assinar e entregar a folha", duration: "0:47", computer: "h-BIJn5bclQ", phone: "Mg-W0YiZiA0", thumbnail: "/images/tutoriais/05.jpg" },
  { number: "06", title: "Outro aparelho e cópias", duration: "0:52", computer: "2Vno1_I-FZM", phone: "FV-XKZFelU4", thumbnail: "/images/tutoriais/06.jpg" },
  { number: "07", title: "Preencher falando", duration: "0:52", computer: "7YjXcZU61CU", phone: "TdVpeEWBDY4", thumbnail: "/images/tutoriais/07.jpg" },
];

export function tutorialEmbedUrl(id: string) {
  return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`;
}

export function tutorialWatchUrl(id: string, short: boolean) {
  return short ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`;
}
