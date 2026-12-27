export type ServiceIconVariant = 'arrow' | 'user' | 'gear' | 'check';

export interface ServiceItem {
  id: string;
  title: string;
  description: string;
  iconVariant: ServiceIconVariant;
  highlighted?: boolean;
}

export interface BusinessFormatPlan {
  id: string;
  name: string;
  subtitle: string;
  deliveryEstimate: string;
  features: string[];
  recommended?: boolean;
  whatsappContext: string;
}

export interface TechItem {
  id: string;
  name: string;
  iconUrl?: string;
  category: 'core' | 'modern';
  badge?: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface ToolItem {
  id: string;
  slug: string;
  path: string;
  name: string;
  shortDescription: string;
  benefit: string;
  iconName: 'clock' | 'sparkles' | 'qr';
}

export interface ClientMark {
  id: string;
  name: string;
  logoUrl?: string;
  projectSlug: string;
  isAlterdata?: boolean;
}

export interface NavItem {
  label: string;
  to: string;
  isAnchor?: boolean;
  children?: Array<{ label: string; to: string; description: string }>;
}
