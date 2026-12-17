export interface ProCatalogItem {
  name: string;
  title: string;
  description: string;
}

export const PRO_CATALOG: ProCatalogItem[] = [
  {
    description:
      "A photo grid whose thumbnail grows into a full-screen viewer with an ambient backdrop, a filmstrip, slideshow, zoom and download, swipe and keyboard navigation that slide the way you move, and a fold back into place.",
    name: "lightbox",
    title: "Lightbox",
  },
  {
    description:
      "A drop zone and attachment list for files, links, photos, voice notes and people. An outline marches while you drag, uploads show live progress, the waveform scrubs and removed items fold away.",
    name: "motion/attachments",
    title: "Attachments",
  },
  {
    description:
      "An AI prompt box with rich attachment cards, @ mentions, / commands and a context window meter. Drop or paste files and a fan of file tiles springs up, uploads blur in with live progress, and the meter fills as the prompt grows.",
    name: "motion/prompt-composer",
    title: "Prompt Composer",
  },
];

export const isProItem = (name: string) =>
  PRO_CATALOG.some((item) => item.name === name);
