import {
  ArrowLeftRight,
  BarChart3,
  Bot,
  Grid3X3,
  Package,
  Users,
} from "lucide-react";
import { Role } from "../api/client";

export interface NavItem {
  to: string;
  label: string;
  shortLabel: string;
  testId: string;
  icon: typeof Grid3X3;
  roles: Role[];
}

export const NAV_ITEMS: NavItem[] = [
  {
    to: "/",
    label: "Warehouse Map",
    shortLabel: "Map",
    testId: "nav-map",
    icon: Grid3X3,
    roles: ["ADMIN", "AUDITOR", "TECHNICIAN"],
  },
  {
    to: "/shuttle",
    label: "Shuttle",
    shortLabel: "Shuttle",
    testId: "nav-shuttle",
    icon: Bot,
    roles: ["ADMIN", "AUDITOR", "TECHNICIAN"],
  },
  {
    to: "/dashboard",
    label: "Dashboard",
    shortLabel: "Dashboard",
    testId: "nav-dashboard",
    icon: BarChart3,
    roles: ["ADMIN", "AUDITOR"],
  },
  {
    to: "/pallets",
    label: "Pallets",
    shortLabel: "Pallets",
    testId: "nav-pallets",
    icon: Package,
    roles: ["ADMIN", "AUDITOR"],
  },
  {
    to: "/movements",
    label: "Movements",
    shortLabel: "Movements",
    testId: "nav-movements",
    icon: ArrowLeftRight,
    roles: ["ADMIN", "AUDITOR"],
  },
  {
    to: "/users",
    label: "Users",
    shortLabel: "Users",
    testId: "nav-users",
    icon: Users,
    roles: ["ADMIN"],
  },
];

export function getNavForRole(role: Role): NavItem[] {
  return NAV_ITEMS.filter((item) => item.roles.includes(role));
}
