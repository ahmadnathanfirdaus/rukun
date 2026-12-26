import { Icons } from "../shared/icons.ts";

/** The main pages, in the header, in the bar at the bottom, and in the rail of a tablet. */
export const MAIN_PLACES = [
  { href: "/", label: "nav_home", icon: Icons.home },
  { href: "/friends", label: "nav_friends", icon: Icons.friends },
  { href: "/marketplace", label: "nav_marketplace", icon: Icons.store },
  { href: "/groups", label: "nav_groups", icon: Icons.groups },
  { href: "/events", label: "nav_events", icon: Icons.calendar },
] as const;
