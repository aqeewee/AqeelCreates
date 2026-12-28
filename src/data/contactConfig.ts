export const TIMEZONE_OPTIONS = [
  { value: 'Asia/Karachi', label: 'Asia/Karachi (PKT, UTC+5)' },
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
  { value: 'Asia/Dubai', label: 'Asia/Dubai (GST, UTC+4)' },
  { value: 'Asia/Kolkata', label: 'Asia/Kolkata (IST, UTC+5:30)' },
  { value: 'Europe/London', label: 'Europe/London (GMT/BST)' },
  { value: 'Europe/Berlin', label: 'Europe/Berlin (CET/CEST)' },
  { value: 'America/New_York', label: 'America/New_York (ET)' },
  { value: 'America/Chicago', label: 'America/Chicago (CT)' },
  { value: 'America/Los_Angeles', label: 'America/Los_Angeles (PT)' },
  { value: 'Asia/Singapore', label: 'Asia/Singapore (SGT, UTC+8)' },
  { value: 'Asia/Tokyo', label: 'Asia/Tokyo (JST, UTC+9)' },
  { value: 'Australia/Sydney', label: 'Australia/Sydney (AET)' },
] as const;

export const INDICATOR_COLOR_PRESETS = [
  { label: 'Available (Green)', value: '#22C55E' },
  { label: 'Limited (Yellow)', value: '#EAB308' },
  { label: 'Unavailable (Red)', value: '#EF4444' },
  { label: 'Unavailable (Gray)', value: '#737373' },
] as const;

export interface ContactFieldConfig {
  label: string;
  placeholder: string;
  required: boolean;
  optionalTag?: string;
}

export const CONTACT_FORM_CONFIG = {
  eyebrow: 'Let’s make something good',
  headingLine1: 'Have a project',
  headingPrefix: 'in',
  headingHighlight: 'mind?',
  subtitle: 'Let’s turn your ideas into something worth watching.',
  tagline: 'Good stories start with a conversation.',
  submitLabel: 'Send message',
  submittingLabel: 'Sending…',
  submittedLabel: 'Message sent',
  sendAnotherLabel: 'Send another inquiry',
  privacyNotice:
    'Your submitted details are used only to respond to this inquiry. You will not be added to any marketing or mailing list.',
  successMessage:
    'Your inquiry has been saved and received. Thank you for getting in touch — I will reply as soon as possible.',
  fields: {
    fullName: {
      label: 'Full Name',
      placeholder: 'Your name',
      required: true,
    } satisfies ContactFieldConfig,
    email: {
      label: 'Email Address',
      placeholder: 'you@example.com',
      required: true,
    } satisfies ContactFieldConfig,
    company: {
      label: 'Company / Organization',
      placeholder: 'Where you work',
      required: false,
      optionalTag: '(optional)',
    } satisfies ContactFieldConfig,
    website: {
      label: 'Website / Reference Link',
      placeholder: 'https://',
      required: false,
      optionalTag: '(optional)',
    } satisfies ContactFieldConfig,
    projectType: {
      label: 'Project Type',
      placeholder: 'Select project type',
      required: true,
    } satisfies ContactFieldConfig,
    collaboration: {
      label: 'Preferred Collaboration',
      placeholder: 'Select collaboration',
      required: false,
      optionalTag: '(optional)',
    } satisfies ContactFieldConfig,
    budget: {
      label: 'Budget Range',
      placeholder: 'Your estimated budget',
      required: false,
      optionalTag: '(optional)',
    } satisfies ContactFieldConfig,
    message: {
      label: 'Project Details',
      placeholder: 'The idea, the vision, the details…',
      required: true,
    } satisfies ContactFieldConfig,
  },
} as const;
