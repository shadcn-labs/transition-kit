import { GitPullRequest } from "lucide-react";

import {
  LayoutSwitcher,
  LayoutSwitcherItem,
  LayoutSwitcherItemContent,
  LayoutSwitcherItemDescription,
  LayoutSwitcherItemMedia,
  LayoutSwitcherItemMeta,
  LayoutSwitcherItems,
  LayoutSwitcherItemTitle,
  LayoutSwitcherToggle,
} from "@/registry/ui/layout-switcher";

const members = [
  {
    avatar: "/images/people/ava.webp",
    id: "ava",
    name: "Ava Chen",
    pulls: 42,
    role: "Design Engineer",
  },
  {
    avatar: "/images/people/marcus.webp",
    id: "marcus",
    name: "Marcus Reid",
    pulls: 87,
    role: "Staff Engineer",
  },
  {
    avatar: "/images/people/priya.webp",
    id: "priya",
    name: "Priya Patel",
    pulls: 23,
    role: "Product Designer",
  },
  {
    avatar: "/images/people/diego.webp",
    id: "diego",
    name: "Diego Alvarez",
    pulls: 64,
    role: "Frontend Engineer",
  },
];

export const LayoutSwitcherDemo = () => (
  // A fixed height keeps the toggle still while the list grows below it.
  // Narrow screens wrap the grid to two rows, so they need more room.
  <LayoutSwitcher className="h-[24rem] w-full max-w-xl @lg:h-[20rem]">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-base font-medium">Team</p>
        <p className="text-muted-foreground text-xs">
          {members.length} members
        </p>
      </div>
      <LayoutSwitcherToggle />
    </div>
    <LayoutSwitcherItems aria-label="Team members" className="@lg:grid-cols-4">
      {members.map((member) => (
        <LayoutSwitcherItem key={member.id} value={member.id}>
          <LayoutSwitcherItemMedia>
            <img
              src={member.avatar}
              alt=""
              draggable={false}
              className="object-cover"
            />
          </LayoutSwitcherItemMedia>
          <LayoutSwitcherItemContent>
            <LayoutSwitcherItemTitle>{member.name}</LayoutSwitcherItemTitle>
            <LayoutSwitcherItemDescription>
              {member.role}
            </LayoutSwitcherItemDescription>
          </LayoutSwitcherItemContent>
          <LayoutSwitcherItemMeta>
            <GitPullRequest aria-hidden />
            {member.pulls} merged
          </LayoutSwitcherItemMeta>
        </LayoutSwitcherItem>
      ))}
    </LayoutSwitcherItems>
  </LayoutSwitcher>
);
