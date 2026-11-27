import { LucideIcon } from "lucide-react";

export interface Project {
  id: string;
  name: string;
  description: string;
  longDescription: string;
  tags: string[];
  link: string;
  website?: string;
  icon?: LucideIcon;
  logo?: string;
  theme: {
    bgGradient: string;
    textColor: string;
    accentColor: string;
    titleColor?: string;
    /** Brand colour as hex: tints the project's panel, its orbiting disc and the page glow. */
    accent: string;
  };
  stats?: {
    label: string;
    value: string;
  }
}