export interface ProCatalogItem {
  name: string;
  title: string;
  description: string;
}

export const PRO_CATALOG: ProCatalogItem[] = [
  {
    description:
      "A drop zone and attachment list for files, links, photos, voice notes and people. An outline marches while you drag, uploads show live progress, the waveform scrubs and removed items fold away.",
    name: "motion/attachments",
    title: "Attachments",
  },
];

export const isProItem = (name: string) =>
  PRO_CATALOG.some((item) => item.name === name);
