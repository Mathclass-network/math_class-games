// Shape of one catalog entry, shared by the data modules and the UI.

export interface GameItem {
  id: string;
  name: string;
  url: string;
  /** Set at build time when /covers/<id>.webp exists. */
  cover?: boolean;
  description: string;
  tags: string[];
  featured?: boolean;
  version?: string;
  disabled?: boolean;
  badge?: string;
  badgeColor?: string;
  clicks?: number;
  editorsPick?: boolean;
  mobile?: boolean;
  errorBug?: boolean;
  verified?: boolean;
}
