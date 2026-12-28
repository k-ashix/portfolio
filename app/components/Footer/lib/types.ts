export interface FooterProject {
  id: string;
  name: string;
  url: string;
  image: string;
  video?: string;
}

export interface FooterProps {
  /** List of projects to display and rotate through the footer slot cells */
  projects?: FooterProject[];
  /** Copyright notice string (default: "© Copyright 2026 — 2027  ASHIX") */
  copyrightText?: string;
  /** Whether to render floating project title above active slot card (default: false) */
  showProjectTitles?: boolean;
  /** Brand monogram circular logo override or custom slot */
  brandLogo?: React.ReactNode;
  /** Optional audio feedback on slot scrub (default: true) */
  enableAudioFeedback?: boolean;
  /** Custom additional className */
  className?: string;
  /** Whether to render the interactive project media slots strip (default: true) */
  showSlots?: boolean;
  /** Whether to render a "← Back to home" link beside the back-to-top button (default: false) */
  showBackToHome?: boolean;
  /** Callback when user clicks a project slot */
  onProjectClick?: (project: FooterProject, index: number) => void;
}
