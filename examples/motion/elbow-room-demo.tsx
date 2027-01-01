"use client";

import { ElbowRoom } from "@/registry/motion/elbow-room";

export const ElbowRoomDemo = () => (
  <ElbowRoom
    text={"Make\nroom"}
    className="h-72 max-w-3xl in-data-[slot=component-preview-fullscreen]:h-[70dvh]"
  />
);
