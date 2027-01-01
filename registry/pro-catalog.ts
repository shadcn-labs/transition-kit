export interface ProCatalogItem {
  name: string;
  title: string;
  description: string;
}

export const PRO_CATALOG: ProCatalogItem[] = [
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
  {
    description:
      "Endless strips of film negatives on a lit table. Drag to slide them, and move a magnifying glass across to develop each frame into full colour. Press a frame and the magnifier opens until the photo fills the view.",
    name: "motion/light-table",
    title: "Light Table",
  },
  {
    description:
      "An endless wall of photos that bends like glass. Drag in any direction and it curves with your speed, fringing with colour at the edges. Hover to single out a photo, or press one to flatten the wall and open it.",
    name: "motion/warp-grid",
    title: "Warp Grid",
  },
  {
    description:
      "A photo archive you fly through, chapter by chapter. Giant titles drift out of the haze and past you, prints curl with your speed, a rail tracks where you are, and pressing a photo flies the camera in to open it.",
    name: "motion/archive-flight",
    title: "Archive Flight",
  },
  {
    description:
      "Illustrated feature cards deep in winter. Snow gathers on a bakery, a ski gondola and a mountain train, slides off in heaps, and falls wherever you brush it. A live number stands in the snow and rises again when it changes, by day or by night.",
    name: "motion/snowed-in",
    title: "Snowed In",
  },
  {
    description:
      "Pricing plans whose prices peel away. Switch the billing period and each colour panel curls up from its corner and leaves like real paper, one plan after another, with the new price underneath. Or take a corner and peel it back yourself.",
    name: "motion/peel-pricing",
    title: "Peel Pricing",
  },
  {
    description:
      "An integrations dialog that grows out of its button. Two rows of apps drift past, spin to the category you pick and dim the rest, and each app you connect flies up into the Connected tab.",
    name: "motion/app-directory",
    title: "App Directory",
  },
  {
    description:
      "A pinned services section wound around a spiral of your work. Curved photos climb past a giant title that inverts over them, and the copy, tags and index follow whichever one is in front. Scroll it, drag it, or press a photo to bring it round.",
    name: "motion/work-spiral",
    title: "Work Spiral",
  },
  {
    description:
      "A sideways strip of photos, numbers and quotes that behaves like cloth between two rails. Scroll or drag and its middle falls behind, bowing everything on it, then springs flat when you stop. A plucked thread underneath shows where you are and jumps to any stop.",
    name: "motion/slipstream",
    title: "Slipstream",
  },
  {
    description:
      "A roadside billboard made of three-sided slats. Drag across it and the slats turn in a wave from your pointer to show the next picture.",
    name: "motion/flip-billboard",
    title: "Flip Billboard",
  },
  {
    description:
      "A pine crate of records you flip through by hand. Worn sleeves bend and tip toward you, the ones behind sway, and the record in front slides out of its cover.",
    name: "motion/record-crate",
    title: "Record Crate",
  },
  {
    description:
      "A list of links with a photo clipped to the pointer. It swings with your movement, and changes picture as you cross each row.",
    name: "motion/swing-list",
    title: "Swing List",
  },
];

export const isProItem = (name: string) =>
  PRO_CATALOG.some((item) => item.name === name);
