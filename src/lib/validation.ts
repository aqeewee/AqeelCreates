import { z } from 'zod';

export const PROJECT_TYPES = [
  'Short-form video',
  'Long-form video',
  'Social media content',
  'Promotional video',
  'Visual storytelling',
  'Something else',
] as const;

export const COLLABORATION_TYPES = [
  'One-time Project',
  'Monthly Collaboration',
  'Long-term Partnership',
  'Full-time Employment',
  'Part-time Employment',
  'Contract-Based Work',
  'Open to Discussion',
] as const;

export const INQUIRY_STATUSES = [
  'new',
  'contacted',
  'in_discussion',
  'won',
  'archived',
] as const;
export type InquiryStatus = (typeof INQUIRY_STATUSES)[number] | 'read' | 'replied';

export const INQUIRY_STATUS_LABELS: Record<InquiryStatus, string> = {
  new: 'New',
  contacted: 'Contacted',
  in_discussion: 'In Discussion',
  won: 'Won',
  archived: 'Archived',
  read: 'Contacted',
  replied: 'In Discussion',
};

export function normalizeInquiryStatus(raw: string): (typeof INQUIRY_STATUSES)[number] {
  if (raw === 'read') return 'contacted';
  if (raw === 'replied') return 'in_discussion';
  if ((INQUIRY_STATUSES as readonly string[]).includes(raw)) {
    return raw as (typeof INQUIRY_STATUSES)[number];
  }
  return 'new';
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HEX_COLOR_PATTERN = /^#[0-9A-Fa-f]{6}$/;

const optionalUrlSchema = z
  .string()
  .trim()
  .max(300, 'Please keep URLs under 300 characters.')
  .refine(
    (value) => value === '' || /^https?:\/\/.+/.test(value),
    'Please include http:// or https:// at the start of the URL.',
  );

export const inquiryFormSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, 'Please enter your name.')
    .max(120, 'Please keep your name under 120 characters.'),
  email: z
    .string()
    .trim()
    .min(3, 'Please enter your email address.')
    .max(200, 'Please keep your email under 200 characters.')
    .regex(EMAIL_PATTERN, 'Please enter a valid email address.'),
  company: z
    .string()
    .trim()
    .max(120, 'Please keep the company name under 120 characters.'),
  website: optionalUrlSchema,
  projectType: z.enum(PROJECT_TYPES, {
    message: 'Please select a project type.',
  }),
  collaboration: z
    .string()
    .trim()
    .max(80, 'Please keep preferred collaboration under 80 characters.'),
  budget: z
    .string()
    .trim()
    .max(120, 'Please keep budget range under 120 characters.'),
  message: z
    .string()
    .trim()
    .min(1, 'Please tell me about your project.')
    .max(5000, 'Please keep project details under 5,000 characters.'),
});

export type InquiryFormValues = z.infer<typeof inquiryFormSchema>;

export const availabilityPresetSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Please enter a preset name.')
    .max(80, 'Preset name must be under 80 characters.'),
  displayText: z
    .string()
    .trim()
    .min(1, 'Please enter display text.')
    .max(120, 'Display text must be under 120 characters.'),
  indicatorColor: z
    .string()
    .trim()
    .regex(HEX_COLOR_PATTERN, 'Color must be a 6-digit hex code (e.g. #22C55E).'),
  supportingMessage: z
    .string()
    .trim()
    .max(240, 'Supporting message must be under 240 characters.'),
  sortOrder: z.number().min(0).max(1000),
  isActive: z.boolean(),
});

export type AvailabilityPresetInput = z.infer<typeof availabilityPresetSchema>;

export const socialLinksSchema = z.object({
  instagram: optionalUrlSchema,
  linkedin: optionalUrlSchema,
  facebook: optionalUrlSchema,
  behance: optionalUrlSchema,
  x: optionalUrlSchema,
});

export type SocialLinksInput = z.infer<typeof socialLinksSchema>;
