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
      "Pages pinned to one printed map. Step back to see the whole island between its creases, drag to fold the sheet up or open it out, and pick a pin to fly down until its page fills the frame.",
    name: "motion/map-fold",
    title: "Map Fold",
  },
  {
    description:
      "Pages joined into one sheet that folds over the edge of a sideboard. Pull the paper to bring the next page round the fold, or jump to one by name, and tap to flatten it out and read.",
    name: "motion/page-fold",
    title: "Page Fold",
  },
  {
    description:
      "Loose prints gather into a winding line of dominoes as you scroll. The first one tips, the fall runs down the line, and the camera climbs until you look straight down on the fallen prints, curving around your copy.",
    name: "motion/domino-run",
    title: "Domino Run",
  },
  {
    description:
      "A site intro on a single sheet of paper. An owl glances at each half of your title, the halves meet, the screen floods with colour, and the sheet tears in two to show the page behind it.",
    name: "motion/rip-open",
    title: "Rip Open",
  },
  {
    description:
      "One photo follows the reader down the page as a piece of cloth. It curls with the speed of the scroll, glides from stop to stop in your layout, and changes picture as a fold runs through it.",
    name: "motion/cloth-trail",
    title: "Cloth Trail",
  },
];

export const isProItem = (name: string) =>
  PRO_CATALOG.some((item) => item.name === name);
