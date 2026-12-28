import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Asterisk, Check } from 'lucide-react';
import { CONTACT_FORM_CONFIG } from '../data/contactConfig';
import { CONTACT_COPY, SOCIAL_PLATFORMS } from '../data/portfolio';
import {
  fetchPublicContactSettings,
  submitPublicInquiry,
  triggerInquiryEmailNotification,
  type PublicContactSettings,
} from '../lib/store';
import {
  COLLABORATION_TYPES,
  inquiryFormSchema,
  PROJECT_TYPES,
  type InquiryFormValues,
} from '../lib/validation';
import {
  BehanceIcon,
  FacebookIcon,
  InstagramIcon,
  LinkedInIcon,
  XSocialIcon,
} from './Icons';

const INITIAL_VALUES: InquiryFormValues = {
  fullName: '',
  email: '',
  company: '',
  website: '',
  projectType: '' as InquiryFormValues['projectType'],
  collaboration: '',
  budget: '',
  message: '',
};

const SOCIAL_ICONS = {
  instagram: InstagramIcon,
  linkedin: LinkedInIcon,
  facebook: FacebookIcon,
  behance: BehanceIcon,
  x: XSocialIcon,
};

function FieldLabel({
  htmlFor,
  label,
  required,
  optionalTag,
}: {
  htmlFor: string;
  label: string;
  required: boolean;
  optionalTag?: string;
}) {
  return (
    <label htmlFor={htmlFor} className="block text-xs font-semibold mb-2">
      {label}{' '}
      {required ? (
        <span className="text-primary" aria-hidden="true">
          *
        </span>
      ) : (
        optionalTag && (
          <span className="text-muted-foreground font-normal">{optionalTag}</span>
        )
      )}
    </label>
  );
}

export function ContactSection({
  band = 'canvas',
}: {
  band?: 'canvas' | 'surface' | 'tint';
}) {
  const [settings, setSettings] = useState<PublicContactSettings | null>(null);
  const [values, setValues] = useState<InquiryFormValues>(INITIAL_VALUES);
  const [trap, setTrap] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [notice, setNotice] = useState('');
  const idempotencyKeyRef = useRef<string | null>(null);

  const loadSettings = useCallback(async () => {
    try {
      const data = await fetchPublicContactSettings();
      return data;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    let expiryTimer: number | undefined;

    loadSettings().then((data) => {
      if (!active || !data) return;
      setSettings(data);

      // Automatically re-evaluate when a temporary window is set to expire within 24h.
      const endMs = data.temporarySchedule.endUtcMs;
      const startMs = data.temporarySchedule.startUtcMs;
      const nowMs = Date.now();
      const nextBoundary =
        data.temporarySchedule.state === 'scheduled' && startMs !== null
          ? startMs
          : data.temporarySchedule.state === 'active' && endMs !== null
            ? endMs
            : null;
      if (nextBoundary !== null) {
        const delay = nextBoundary - nowMs + 1500;
        if (delay > 0 && delay <= 24 * 60 * 60 * 1000) {
          expiryTimer = window.setTimeout(() => {
            loadSettings().then((refreshed) => {
              if (active && refreshed) setSettings(refreshed);
            });
          }, delay);
        }
      }
    });

    return () => {
      active = false;
      if (expiryTimer !== undefined) window.clearTimeout(expiryTimer);
    };
  }, [loadSettings]);

  const updateField = <K extends keyof InquiryFormValues>(
    key: K,
    val: InquiryFormValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [key]: val }));
    setErrors((prev) => ({ ...prev, [key]: '' }));
  };

  const handleReset = () => {
    setValues(INITIAL_VALUES);
    setErrors({});
    setStatus('idle');
    setNotice('');
    idempotencyKeyRef.current = null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === 'submitting' || status === 'success') return;

    // Honeypot check: silently acknowledge bot submissions.
    if (trap.trim() !== '') {
      setStatus('success');
      setNotice(CONTACT_FORM_CONFIG.successMessage);
      return;
    }

    const parsed = inquiryFormSchema.safeParse(values);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (typeof key === 'string' && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setErrors(nextErrors);
      return;
    }

    setStatus('submitting');
    setNotice('');
    idempotencyKeyRef.current ??= crypto.randomUUID();
    const key = idempotencyKeyRef.current;

    try {
      await submitPublicInquiry(parsed.data, key);
      // Fire email notification only after the inquiry is safely persisted.
      await triggerInquiryEmailNotification(parsed.data, key);
      setStatus('success');
      setNotice(CONTACT_FORM_CONFIG.successMessage);
    } catch {
      setStatus('error');
      setNotice('Your message could not be saved. Please try again.');
    }
  };

  const availability = settings?.availability;
  const activeSocials = SOCIAL_PLATFORMS.filter(
    (platform) => Boolean(settings?.socialLinks[platform.key]),
  );
  const { fields } = CONTACT_FORM_CONFIG;

  const inputClass =
    'w-full h-11 px-3.5 bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--foreground)] placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none transition-colors';

  return (
    <section className={`section-space band-${band}`} id="contact">
      <div className="page-width">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-12 items-stretch">
          <div className="text-center lg:text-left flex flex-col items-center lg:items-start justify-between lg:py-8 lg:pr-6">
            <div className="flex flex-col items-center lg:items-start">
              {availability && (
                <div className="mb-7 inline-flex flex-col items-center lg:items-start">
                  <p className="inline-flex items-center gap-2.5 text-sm font-semibold text-[var(--foreground)]">
                    <span className="status-dot-wrap" aria-hidden="true">
                      <span
                        className="status-dot-pulse"
                        style={{ backgroundColor: availability.indicatorColor }}
                      />
                      <span
                        className="status-dot-core"
                        style={{ backgroundColor: availability.indicatorColor }}
                      />
                    </span>
                    <span>{availability.displayText}</span>
                  </p>
                  {availability.supportingMessage && (
                    <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed max-w-sm">
                      {availability.supportingMessage}
                    </p>
                  )}
                </div>
              )}

              <span data-light-reveal="muted" className="eyebrow mb-4">
                {CONTACT_FORM_CONFIG.eyebrow}
              </span>
              <h2 className="font-display font-extrabold text-4xl sm:text-5xl xl:text-[3.5rem] tracking-tight leading-[1.03] mb-5 text-balance">
                {CONTACT_FORM_CONFIG.headingLine1}
                <br />
                {CONTACT_FORM_CONFIG.headingPrefix}{' '}
                <span className="text-primary">
                  {CONTACT_FORM_CONFIG.headingHighlight}
                </span>
              </h2>
              <p
                data-light-reveal="muted"
                className="text-base sm:text-lg leading-relaxed text-muted-foreground max-w-md"
              >
                {CONTACT_FORM_CONFIG.subtitle}
              </p>
            </div>

            <div className="mt-10 lg:mt-12 pt-6 border-t border-[var(--border)] w-full flex flex-col items-center lg:items-start gap-6">
              <div className="flex flex-col sm:flex-row items-center gap-3">
                <Asterisk
                  data-light-shape
                  className="w-8 h-8 text-primary shrink-0"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <p data-light-reveal="muted" className="eyebrow">
                  {CONTACT_FORM_CONFIG.tagline}
                </p>
              </div>

              {activeSocials.length > 0 && (
                <div className="w-full flex flex-col items-center lg:items-start">
                  <h3 className="font-display font-bold text-base mb-1">
                    {CONTACT_COPY.socialHeading}
                  </h3>
                  <p className="text-sm text-muted-foreground mb-3.5">
                    {CONTACT_COPY.socialText}
                  </p>
                  <ul className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5">
                    {activeSocials.map((platform) => {
                      const Icon = SOCIAL_ICONS[platform.key];
                      const href = settings?.socialLinks[platform.key] ?? '';
                      return (
                        <li key={platform.key}>
                          <a
                            href={href}
                            data-light-button
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${platform.label} (opens in a new tab)`}
                            title={platform.label}
                            className="w-10 h-10 inline-flex items-center justify-center border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:border-primary hover:text-primary transition-colors duration-200"
                          >
                            <Icon aria-hidden="true" />
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          </div>

          <form
            className="w-full h-full flex flex-col justify-between gap-6 border border-[var(--border)] bg-[var(--card)] p-6 sm:p-8"
            noValidate
            onSubmit={handleSubmit}
          >
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <FieldLabel htmlFor="fullName" {...fields.fullName} />
                  <input
                    id="fullName"
                    name="fullName"
                    type="text"
                    required={fields.fullName.required}
                    autoComplete="name"
                    placeholder={fields.fullName.placeholder}
                    value={values.fullName}
                    onChange={(e) => updateField('fullName', e.target.value)}
                    aria-invalid={Boolean(errors.fullName)}
                    className={inputClass}
                  />
                  {errors.fullName && (
                    <p className="mt-1.5 text-xs text-[var(--destructive)]">
                      {errors.fullName}
                    </p>
                  )}
                </div>

                <div>
                  <FieldLabel htmlFor="email" {...fields.email} />
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required={fields.email.required}
                    autoComplete="email"
                    placeholder={fields.email.placeholder}
                    value={values.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    aria-invalid={Boolean(errors.email)}
                    className={inputClass}
                  />
                  {errors.email && (
                    <p className="mt-1.5 text-xs text-[var(--destructive)]">
                      {errors.email}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <FieldLabel htmlFor="company" {...fields.company} />
                  <input
                    id="company"
                    name="company"
                    type="text"
                    autoComplete="organization"
                    placeholder={fields.company.placeholder}
                    value={values.company}
                    onChange={(e) => updateField('company', e.target.value)}
                    className={inputClass}
                  />
                  {errors.company && (
                    <p className="mt-1.5 text-xs text-[var(--destructive)]">
                      {errors.company}
                    </p>
                  )}
                </div>

                <div>
                  <FieldLabel htmlFor="website" {...fields.website} />
                  <input
                    id="website"
                    name="website"
                    type="url"
                    autoComplete="url"
                    placeholder={fields.website.placeholder}
                    value={values.website}
                    onChange={(e) => updateField('website', e.target.value)}
                    aria-invalid={Boolean(errors.website)}
                    className={inputClass}
                  />
                  {errors.website && (
                    <p className="mt-1.5 text-xs text-[var(--destructive)]">
                      {errors.website}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <FieldLabel htmlFor="projectType" {...fields.projectType} />
                  <select
                    id="projectType"
                    name="projectType"
                    required={fields.projectType.required}
                    value={values.projectType}
                    onChange={(e) =>
                      updateField(
                        'projectType',
                        e.target.value as InquiryFormValues['projectType'],
                      )
                    }
                    aria-invalid={Boolean(errors.projectType)}
                    className={inputClass}
                  >
                    <option value="">{fields.projectType.placeholder}</option>
                    {PROJECT_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                  {errors.projectType && (
                    <p className="mt-1.5 text-xs text-[var(--destructive)]">
                      {errors.projectType}
                    </p>
                  )}
                </div>

                <div>
                  <FieldLabel htmlFor="collaboration" {...fields.collaboration} />
                  <select
                    id="collaboration"
                    name="collaboration"
                    value={values.collaboration}
                    onChange={(e) => updateField('collaboration', e.target.value)}
                    className={inputClass}
                  >
                    <option value="">{fields.collaboration.placeholder}</option>
                    {COLLABORATION_TYPES.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <FieldLabel htmlFor="budget" {...fields.budget} />
                <input
                  id="budget"
                  name="budget"
                  type="text"
                  placeholder={fields.budget.placeholder}
                  value={values.budget}
                  onChange={(e) => updateField('budget', e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <FieldLabel htmlFor="message" {...fields.message} />
                <textarea
                  id="message"
                  name="message"
                  required={fields.message.required}
                  rows={3}
                  placeholder={fields.message.placeholder}
                  value={values.message}
                  onChange={(e) => updateField('message', e.target.value)}
                  aria-invalid={Boolean(errors.message)}
                  className="w-full min-h-[112px] p-3.5 bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--foreground)] placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none transition-colors resize-y"
                />
                {errors.message && (
                  <p className="mt-1.5 text-xs text-[var(--destructive)]">
                    {errors.message}
                  </p>
                )}
              </div>

              <div className="form-trap" aria-hidden="true">
                <label htmlFor="contact-confirm">Leave this field empty</label>
                <input
                  id="contact-confirm"
                  name="contact-confirm"
                  tabIndex={-1}
                  autoComplete="off"
                  value={trap}
                  onChange={(e) => setTrap(e.target.value)}
                />
              </div>
            </div>

            <div>
              <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[var(--border)]">
                <p className="text-xs text-muted-foreground sm:max-w-xs leading-relaxed">
                  {CONTACT_FORM_CONFIG.privacyNotice}
                </p>
                <button
                  type="submit"
                  data-light-button
                  disabled={status === 'submitting' || status === 'success'}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-11 px-7 bg-primary text-primary-foreground text-sm font-semibold whitespace-nowrap shrink-0 hover:opacity-90 disabled:opacity-60 transition-opacity"
                >
                  {status === 'submitting'
                    ? CONTACT_FORM_CONFIG.submittingLabel
                    : status === 'success'
                      ? CONTACT_FORM_CONFIG.submittedLabel
                      : CONTACT_FORM_CONFIG.submitLabel}
                  {status === 'success' ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <ArrowUpRight className="w-4 h-4" />
                  )}
                </button>
              </div>

              {notice && (
                <div
                  role={status === 'error' ? 'alert' : 'status'}
                  className={`pt-3 flex flex-wrap items-center justify-between gap-3 text-sm font-medium ${
                    status === 'error'
                      ? 'text-[var(--destructive)]'
                      : 'text-[var(--foreground)]'
                  }`}
                >
                  <span>{notice}</span>
                  {status === 'success' && (
                    <button
                      type="button"
                      onClick={handleReset}
                      className="text-xs font-semibold text-primary hover:underline whitespace-nowrap"
                    >
                      {CONTACT_FORM_CONFIG.sendAnotherLabel}
                    </button>
                  )}
                </div>
              )}
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
