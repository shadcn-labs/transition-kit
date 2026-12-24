"use client";

import { DepthField } from "@/registry/motion/depth-field";

const PHOTOS = [
  { alt: "Cliffs dropping into the sea", ratio: 3 / 4, src: "coast-aerial" },
  { alt: "A glowing orange orb", ratio: 1, src: "cover-orb" },
  { alt: "A row of painted beach huts", ratio: 16 / 10, src: "coast-huts" },
  { alt: "Teal glass, close up", ratio: 1, src: "cover-tide" },
  { alt: "White houses by the coast", ratio: 16 / 9, src: "coast-white" },
  { alt: "Sunset over the bay", ratio: 4 / 5, src: "coast-sunset" },
  { alt: "A pale sphere on soft waves", ratio: 16 / 10, src: "pass" },
  { alt: "Boats resting in a harbour", ratio: 3 / 4, src: "coast-harbour" },
  { alt: "A pink fold in purple light", ratio: 1, src: "cover-bloom" },
].map((photo) => ({ ...photo, src: `/images/motion/${photo.src}.webp` }));

export const DepthFieldDemo = () => (
  <DepthField
    photos={PHOTOS}
    aria-label="Studio photos"
    photoClassName="rounded-[6px]"
    className="@container h-[30rem] rounded-xl in-data-[slot=component-preview-fullscreen]:h-dvh in-data-[slot=component-preview-fullscreen]:rounded-none"
  >
    <div>
      <h3 className="text-4xl leading-none font-medium tracking-tight text-balance @lg:text-5xl @3xl:text-7xl">
        Everything we
        <br />
        ever pinned up
      </h3>
      <p className="mt-4 text-sm text-white/70">Scroll or drag to wander in.</p>
    </div>
  </DepthField>
);
