import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  LogOut,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { AdminInsightsTab } from '../components/AdminInsightsTab';
import { useAuth } from '../components/AuthContext';
import {
  INDICATOR_COLOR_PRESETS,
  TIMEZONE_OPTIONS,
} from '../data/contactConfig';
import {
  DEFAULT_AVAILABILITY_PRESETS,
  SOCIAL_PLATFORMS,
} from '../data/portfolio';
import {
  evaluateTemporarySchedule,
  fetchAuthoritativeNowMs,
  formatUtcInTimezone,
  splitDateTimeValue,
} from '../lib/availability';
import {
  deleteAvailabilityPreset,
  deleteInquiryAdmin,
  EMPTY_SETTINGS,
  fetchSiteSettings,
  listAvailabilityPresets,
  listInquiries,
  saveAvailabilityPreset,
  saveSiteSettings,
  updateInquiryAdmin,
  type AvailabilityPresetRecord,
  type InquiryRecord,
  type SiteSettingsRecord,
} from '../lib/store';
import {
  availabilityPresetSchema,
  INQUIRY_STATUS_LABELS,
  INQUIRY_STATUSES,
  normalizeInquiryStatus,
  PROJECT_TYPES,
  socialLinksSchema,
  type InquiryStatus,
} from '../lib/validation';

type AdminTab = 'inquiries' | 'availability' | 'social' | 'insights';

function formatDate(ts: InquiryRecord['createdAt']): string {
  if (!ts) return 'Just now';
  return ts.toDate().toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return `"${safe}"`;
}

export function AdminPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { user, authReady, isAdmin, signOut } = useAuth();
  const [tab, setTab] = useState<AdminTab>('inquiries');
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [presets, setPresets] = useState<AvailabilityPresetRecord[]>([]);
  const [settings, setSettings] = useState<SiteSettingsRecord>(EMPTY_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Inquiries controls
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | InquiryStatus>('all');
  const [projectTypeFilter, setProjectTypeFilter] = useState<string>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [emailConfigured, setEmailConfigured] = useState<boolean | null>(null);
  const [serverNowMs, setServerNowMs] = useState<number>(() => Date.now());

  // Availability preset form
  const [editingPresetId, setEditingPresetId] = useState<string | null>(null);
  const [presetName, setPresetName] = useState('');
  const [presetDisplay, setPresetDisplay] = useState('');
  const [presetColor, setPresetColor] = useState('#22C55E');
  const [presetMessage, setPresetMessage] = useState('');
  const [presetActive, setPresetActive] = useState(true);
  const [presetOrder, setPresetOrder] = useState(0);

  // Social form draft
  const [socialDraft, setSocialDraft] = useState({
    instagram: '',
    linkedin: '',
    facebook: '',
    behance: '',
    x: '',
  });

  // Temporary availability draft (separate date, end time, timezone, message)
  const [tempDraft, setTempDraft] = useState({
    temporaryEnabled: false,
    temporaryStatusId: '',
    startDate: '',
    endDate: '',
    endTime: '23:59',
    temporaryTimezone: 'Asia/Karachi',
    temporaryMessage: '',
  });

  const notify = (msg: string) => {
    setToast(msg);
    setErrorMsg('');
    window.setTimeout(() => setToast((prev) => (prev === msg ? '' : prev)), 3500);
  };

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      onNavigate('/auth');
      return;
    }
    if (!isAdmin) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    Promise.all([
      listInquiries(),
      listAvailabilityPresets(true),
      fetchSiteSettings(),
      fetchAuthoritativeNowMs(),
      fetch('/api/email/status', { cache: 'no-store' })
        .then((r) => (r.ok ? (r.json() as Promise<{ configured?: boolean }>) : null))
        .catch(() => null),
    ])
      .then(([inq, pre, set, clock, mailStatus]) => {
        if (!active) return;
        setInquiries(inq);
        setPresets(pre);
        setSettings(set);
        setServerNowMs(clock.nowMs);
        setEmailConfigured(mailStatus ? Boolean(mailStatus.configured) : null);
        setSocialDraft({
          instagram: set.instagram,
          linkedin: set.linkedin,
          facebook: set.facebook,
          behance: set.behance,
          x: set.x,
        });
        const startParts = splitDateTimeValue(set.temporaryStartAt);
        const endParts = splitDateTimeValue(set.temporaryEndAt);
        setTempDraft({
          temporaryEnabled: set.temporaryEnabled,
          temporaryStatusId: set.temporaryStatusId,
          startDate: startParts.date,
          endDate: endParts.date,
          endTime: endParts.time || '23:59',
          temporaryTimezone: set.temporaryTimezone || 'Asia/Karachi',
          temporaryMessage: set.temporaryMessage || '',
        });
        if (inq.length > 0 && !selectedId) {
          setSelectedId(inq[0].id);
          setNoteDraft(inq[0].privateNotes);
        }
      })
      .catch(() => {
        if (active) setErrorMsg('Unable to load studio records.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authReady, user, isAdmin, onNavigate]);

  const filteredInquiries = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return inquiries.filter((item) => {
      const normalizedStatus = normalizeInquiryStatus(item.status);
      if (statusFilter !== 'all' && normalizedStatus !== statusFilter) return false;
      if (projectTypeFilter !== 'all' && item.projectType !== projectTypeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.fullName.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.company.toLowerCase().includes(q) ||
        item.projectType.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q)
      );
    });
  }, [inquiries, searchTerm, statusFilter, projectTypeFilter]);

  const selectedInquiry = inquiries.find((i) => i.id === selectedId) ?? null;

  const selectInquiry = (inq: InquiryRecord) => {
    setSelectedId(inq.id);
    setNoteDraft(inq.privateNotes);
  };

  const handleStatusChange = async (inq: InquiryRecord, status: InquiryStatus) => {
    setBusyId(inq.id);
    try {
      await updateInquiryAdmin(inq.id, { status }, inq);
      setInquiries((prev) =>
        prev.map((item) => (item.id === inq.id ? { ...item, status } : item)),
      );
      notify('Status updated.');
    } catch {
      setErrorMsg('Could not update inquiry status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveNotes = async () => {
    if (!selectedInquiry) return;
    setBusyId(selectedInquiry.id);
    try {
      await updateInquiryAdmin(
        selectedInquiry.id,
        { privateNotes: noteDraft },
        selectedInquiry,
      );
      setInquiries((prev) =>
        prev.map((item) =>
          item.id === selectedInquiry.id
            ? { ...item, privateNotes: noteDraft }
            : item,
        ),
      );
      notify('Private notes saved.');
    } catch {
      setErrorMsg('Could not save private notes.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteInquiry = async (id: string) => {
    setBusyId(id);
    try {
      await deleteInquiryAdmin(id);
      setInquiries((prev) => {
        const remaining = prev.filter((item) => item.id !== id);
        if (selectedId === id) {
          setSelectedId(remaining[0]?.id ?? null);
          setNoteDraft(remaining[0]?.privateNotes ?? '');
        }
        return remaining;
      });
      setConfirmDeleteId(null);
      notify('Inquiry deleted.');
    } catch {
      setErrorMsg('Could not delete inquiry.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCopyEmail = async (email: string) => {
    try {
      await navigator.clipboard.writeText(email);
      notify('Email copied to clipboard.');
    } catch {
      setErrorMsg('The email could not be copied. Select it and copy it by hand.');
    }
  };

  const handleExportCsv = () => {
    const header = [
      'Name',
      'Email',
      'Company',
      'Website',
      'Project Type',
      'Collaboration',
      'Budget',
      'Status',
      'Date',
      'Message',
      'Private Notes',
    ];
    const rows = filteredInquiries.map((inq) => [
      inq.fullName,
      inq.email,
      inq.company,
      inq.website,
      inq.projectType,
      inq.collaboration,
      inq.budget,
      INQUIRY_STATUS_LABELS[inq.status] ?? inq.status,
      formatDate(inq.createdAt),
      inq.message,
      inq.privateNotes,
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((cell) => escapeCsvCell(String(cell))).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `inquiries-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const resetPresetForm = () => {
    setEditingPresetId(null);
    setPresetName('');
    setPresetDisplay('');
    setPresetColor('#22C55E');
    setPresetMessage('');
    setPresetActive(true);
    setPresetOrder(presets.length);
  };

  const missingDefaultPresets = DEFAULT_AVAILABILITY_PRESETS.filter(
    (template) =>
      !presets.some(
        (existing) =>
          existing.displayText.toLowerCase() === template.displayText.toLowerCase(),
      ),
  );

  const handleSeedDefaultPresets = async () => {
    if (missingDefaultPresets.length === 0) return;
    setBusyId('seed');
    try {
      for (const preset of missingDefaultPresets) {
        await saveAvailabilityPreset(null, {
          name: preset.name,
          displayText: preset.displayText,
          indicatorColor: preset.indicatorColor,
          supportingMessage: preset.supportingMessage,
          sortOrder: preset.sortOrder,
          isActive: preset.isActive,
        });
      }
      const next = await listAvailabilityPresets(true);
      setPresets(next);
      if (next[0] && !settings.currentStatusId) {
        const merged = { ...settings, currentStatusId: next[0].id };
        await saveSiteSettings(merged);
        setSettings(merged);
      }
      notify(`Added ${missingDefaultPresets.length} availability template(s).`);
    } catch {
      setErrorMsg('Could not add starter availability presets.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSavePreset = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = availabilityPresetSchema.safeParse({
      name: presetName,
      displayText: presetDisplay,
      indicatorColor: presetColor,
      supportingMessage: presetMessage,
      sortOrder: Number(presetOrder) || 0,
      isActive: presetActive,
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Invalid status preset.');
      return;
    }
    setBusyId('preset');
    try {
      await saveAvailabilityPreset(editingPresetId, parsed.data);
      const next = await listAvailabilityPresets(true);
      setPresets(next);
      resetPresetForm();
      notify('Status saved.');
    } catch {
      setErrorMsg('Could not save status preset.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSetCurrentStatus = async (statusId: string) => {
    setBusyId('current-status');
    try {
      const merged = { ...settings, currentStatusId: statusId };
      await saveSiteSettings(merged);
      setSettings(merged);
      notify('Current availability updated.');
    } catch {
      setErrorMsg('Could not update current availability.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveTemporary = async (e: React.FormEvent) => {
    e.preventDefault();
    const startAt = tempDraft.startDate ? `${tempDraft.startDate}T00:00` : '';
    const endAt = tempDraft.endDate
      ? `${tempDraft.endDate}T${tempDraft.endTime || '23:59'}`
      : '';
    if (tempDraft.temporaryEnabled && !tempDraft.temporaryStatusId) {
      setErrorMsg('Please select a temporary availability status.');
      return;
    }
    setBusyId('temp');
    try {
      const merged = {
        ...settings,
        temporaryEnabled: tempDraft.temporaryEnabled,
        temporaryStatusId: tempDraft.temporaryStatusId,
        temporaryStartAt: startAt,
        temporaryEndAt: endAt,
        temporaryTimezone: tempDraft.temporaryTimezone.trim() || 'Asia/Karachi',
        temporaryMessage: tempDraft.temporaryMessage.trim(),
      };
      await saveSiteSettings(merged);
      const clock = await fetchAuthoritativeNowMs();
      setServerNowMs(clock.nowMs);
      setSettings(merged);
      notify('Temporary availability schedule saved.');
    } catch {
      setErrorMsg('Could not save temporary availability.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeletePreset = async (id: string) => {
    setBusyId(id);
    try {
      await deleteAvailabilityPreset(id);
      const next = await listAvailabilityPresets(true);
      setPresets(next);
      if (settings.currentStatusId === id) {
        const merged = { ...settings, currentStatusId: '' };
        await saveSiteSettings(merged);
        setSettings(merged);
      }
      notify('Status deleted.');
    } catch {
      setErrorMsg('Could not delete status preset.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveSocials = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = socialLinksSchema.safeParse(socialDraft);
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Invalid URL format.');
      return;
    }
    setBusyId('social');
    try {
      const merged = { ...settings, ...parsed.data };
      await saveSiteSettings(merged);
      setSettings(merged);
      notify('Social links saved.');
    } catch {
      setErrorMsg('Could not save social links.');
    } finally {
      setBusyId(null);
    }
  };

  if (!authReady || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <p className="text-sm text-muted-foreground">Loading studio…</p>
      </div>
    );
  }

  if (!user) return null;

  if (!isAdmin) {
    return (
      <main className="min-h-screen flex items-center justify-center px-6 py-16">
        <div className="max-w-md w-full border border-[var(--border)] bg-[var(--card)] p-8">
          <span className="eyebrow mb-3">Restricted</span>
          <h1 className="font-display font-bold text-2xl mb-2">
            Studio access required
          </h1>
          <p className="text-sm text-muted-foreground mb-6">
            Signed in as {user.email}. This account does not have administrator
            access to the studio dashboard.
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={async () => {
                await signOut();
                onNavigate('/');
              }}
              className="px-5 py-2.5 bg-primary text-primary-foreground text-sm font-semibold"
            >
              Sign out
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="px-5 py-2.5 border border-[var(--border)] text-sm font-semibold"
            >
              Back home
            </button>
          </div>
        </div>
      </main>
    );
  }

  const inputClass =
    'w-full h-10 px-3 bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--foreground)] focus:border-primary focus:outline-none';

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-[var(--border)] bg-[var(--card)]">
        <div className="page-width h-20 flex items-center justify-between gap-6">
          <div className="flex items-center gap-5 min-w-0">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-primary whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Portfolio
            </a>
            <span className="text-[var(--border)]">|</span>
            <h1 className="font-display font-bold text-lg whitespace-nowrap truncate">
              Studio admin
            </h1>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden sm:inline text-xs text-muted-foreground truncate max-w-[200px]">
              {user.email}
            </span>
            <button
              type="button"
              onClick={async () => {
                await signOut();
                onNavigate('/');
              }}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 border border-[var(--border)] text-xs font-semibold hover:border-primary hover:text-primary transition-colors whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="page-width py-10 flex-1 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
          <div className="flex items-center gap-2" role="tablist" aria-label="Admin sections">
            {(
              [
                ['inquiries', 'Inquiries'],
                ['insights', 'Insights'],
                ['availability', 'Availability'],
                ['social', 'Social links'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className={`px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  tab === key
                    ? 'bg-primary text-primary-foreground'
                    : 'border border-[var(--border)] text-[var(--foreground)] hover:border-primary'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="min-h-[20px] text-xs font-semibold">
            {toast && (
              <span className="inline-flex items-center gap-1.5 text-primary">
                <Check className="w-3.5 h-3.5" />
                {toast}
              </span>
            )}
            {errorMsg && (
              <span className="text-[var(--destructive)]" role="alert">
                {errorMsg}
              </span>
            )}
          </div>
        </div>

        {tab === 'inquiries' && (
          <div className="space-y-6">
            {emailConfigured === false && (
              <div className="border border-[var(--border)] bg-[var(--secondary)] px-4 py-3 text-xs text-muted-foreground">
                Email notifications are prepared but not yet active. Add{' '}
                <strong className="text-[var(--foreground)]">RESEND_API_KEY</strong> and{' '}
                <strong className="text-[var(--foreground)]">NOTIFICATION_EMAIL</strong> to
                your server environment to enable email alerts. Inquiries are saved securely
                in Firestore regardless.
              </div>
            )}

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3 flex-1">
                <div className="relative flex-1 min-w-[220px] max-w-sm">
                  <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search name, email, or project…"
                    className={`${inputClass} pl-9`}
                  />
                </div>
                <select
                  aria-label="Filter by project type"
                  value={projectTypeFilter}
                  onChange={(e) => setProjectTypeFilter(e.target.value)}
                  className={`${inputClass} w-auto`}
                >
                  <option value="all">All project types</option>
                  {PROJECT_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter by inquiry status"
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as 'all' | InquiryStatus)
                  }
                  className={`${inputClass} w-auto`}
                >
                  <option value="all">All statuses ({inquiries.length})</option>
                  {INQUIRY_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {INQUIRY_STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={handleExportCsv}
                disabled={filteredInquiries.length === 0}
                className="inline-flex items-center gap-2 h-10 px-4 border border-[var(--border)] text-xs font-semibold hover:border-primary hover:text-primary disabled:opacity-40 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            </div>

            {filteredInquiries.length === 0 ? (
              <div className="border border-[var(--border)] bg-[var(--card)] p-12 text-center">
                <p className="text-sm text-muted-foreground">
                  {inquiries.length === 0
                    ? 'No inquiries received yet.'
                    : 'No inquiries match these filters.'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-5 border border-[var(--border)] bg-[var(--card)] divide-y divide-[var(--border)]">
                  {filteredInquiries.map((inq) => (
                    <button
                      key={inq.id}
                      type="button"
                      onClick={() => selectInquiry(inq)}
                      className={`w-full text-left p-4 hover:bg-[var(--secondary)] transition-colors ${
                        selectedInquiry?.id === inq.id ? 'bg-[var(--secondary)]' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-semibold text-sm truncate">
                          {inq.fullName}
                        </span>
                        <span className="text-[11px] text-muted-foreground tabular-nums shrink-0">
                          {INQUIRY_STATUS_LABELS[inq.status]} · {formatDate(inq.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground truncate">
                        {inq.projectType}
                        {inq.budget ? ` · ${inq.budget}` : ''}
                      </p>
                    </button>
                  ))}
                </div>

                {selectedInquiry && (
                  <div className="lg:col-span-7 border border-[var(--border)] bg-[var(--card)] p-6 space-y-6">
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] pb-5">
                      <div>
                        <h2 className="font-display font-bold text-2xl mb-1">
                          {selectedInquiry.fullName}
                        </h2>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                          <span>{selectedInquiry.email}</span>
                          <button
                            type="button"
                            onClick={() => handleCopyEmail(selectedInquiry.email)}
                            className="inline-flex items-center gap-1 text-primary hover:underline"
                          >
                            <Copy className="w-3 h-3" />
                            Copy
                          </button>
                          {selectedInquiry.company && (
                            <span>· {selectedInquiry.company}</span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          aria-label="Inquiry status"
                          value={normalizeInquiryStatus(selectedInquiry.status)}
                          disabled={busyId === selectedInquiry.id}
                          onChange={(e) =>
                            handleStatusChange(
                              selectedInquiry,
                              e.target.value as InquiryStatus,
                            )
                          }
                          className={`${inputClass} w-auto`}
                        >
                          {INQUIRY_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {INQUIRY_STATUS_LABELS[s]}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(selectedInquiry.id)}
                          aria-label="Delete inquiry"
                          className="w-10 h-10 inline-flex items-center justify-center border border-[var(--border)] text-muted-foreground hover:text-[var(--destructive)] hover:border-[var(--destructive)]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                      <div>
                        <span className="text-muted-foreground block mb-1">
                          Project type
                        </span>
                        <span className="font-semibold">
                          {selectedInquiry.projectType}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block mb-1">
                          Collaboration
                        </span>
                        <span className="font-semibold">
                          {selectedInquiry.collaboration || 'Not specified'}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block mb-1">
                          Budget range
                        </span>
                        <span className="font-semibold">
                          {selectedInquiry.budget || 'Not specified'}
                        </span>
                      </div>
                    </div>

                    {selectedInquiry.website && (
                      <div className="text-xs">
                        <span className="text-muted-foreground block mb-1">
                          Reference link
                        </span>
                        <a
                          href={selectedInquiry.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline break-all"
                        >
                          {selectedInquiry.website}
                        </a>
                      </div>
                    )}

                    <div>
                      <span className="text-xs text-muted-foreground block mb-2">
                        Message
                      </span>
                      <p className="text-sm leading-relaxed whitespace-pre-wrap border border-[var(--border)] bg-[var(--background)] p-4">
                        {selectedInquiry.message}
                      </p>
                    </div>

                    <div className="space-y-3 pt-4 border-t border-[var(--border)]">
                      <label htmlFor="privateNotes" className="text-xs font-semibold block">
                        Private notes
                      </label>
                      <textarea
                        id="privateNotes"
                        rows={3}
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                        placeholder="Add internal notes for this inquiry…"
                        className="w-full p-3 bg-[var(--background)] border border-[var(--border)] text-sm focus:border-primary focus:outline-none resize-y"
                      />
                      <button
                        type="button"
                        disabled={
                          busyId === selectedInquiry.id ||
                          noteDraft === selectedInquiry.privateNotes
                        }
                        onClick={handleSaveNotes}
                        className="h-9 px-5 bg-primary text-primary-foreground text-xs font-semibold disabled:opacity-40"
                      >
                        Save notes
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {tab === 'availability' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="font-display font-bold text-xl">
                  Availability statuses
                </h2>
                {missingDefaultPresets.length > 0 && (
                  <button
                    type="button"
                    disabled={busyId === 'seed'}
                    onClick={handleSeedDefaultPresets}
                    className="inline-flex items-center gap-1.5 h-9 px-4 border border-[var(--border)] text-xs font-semibold hover:border-primary"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {presets.length === 0
                      ? 'Add 7 standard templates'
                      : `Add ${missingDefaultPresets.length} missing templates`}
                  </button>
                )}
              </div>

              {presets.length === 0 ? (
                <div className="border border-[var(--border)] bg-[var(--card)] p-8 text-sm text-muted-foreground">
                  No availability statuses configured yet. Create one using the
                  form or add starter statuses.
                </div>
              ) : (
                <div className="border border-[var(--border)] bg-[var(--card)] divide-y divide-[var(--border)]">
                  {presets.map((preset) => {
                    const isCurrent = settings.currentStatusId === preset.id;
                    return (
                      <div
                        key={preset.id}
                        className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: preset.indicatorColor }}
                              aria-hidden="true"
                            />
                            <span className="font-semibold text-sm">
                              {preset.displayText}
                            </span>
                            {!preset.isActive && (
                              <span className="text-[11px] text-muted-foreground">
                                (Hidden from visitors)
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground pl-5">
                            {preset.supportingMessage || preset.name}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={isCurrent || busyId === 'current-status'}
                            onClick={() => handleSetCurrentStatus(preset.id)}
                            className={`h-8 px-3 text-xs font-semibold border transition-colors ${
                              isCurrent
                                ? 'bg-primary text-primary-foreground border-primary'
                                : 'border-[var(--border)] hover:border-primary'
                            }`}
                          >
                            {isCurrent ? 'Current' : 'Set active'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPresetId(preset.id);
                              setPresetName(preset.name);
                              setPresetDisplay(preset.displayText);
                              setPresetColor(preset.indicatorColor);
                              setPresetMessage(preset.supportingMessage);
                              setPresetActive(preset.isActive);
                              setPresetOrder(preset.sortOrder);
                            }}
                            className="h-8 px-3 text-xs font-semibold border border-[var(--border)] hover:border-primary"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${preset.name}`}
                            onClick={() => handleDeletePreset(preset.id)}
                            className="w-8 h-8 inline-flex items-center justify-center border border-[var(--border)] text-muted-foreground hover:text-[var(--destructive)]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {(() => {
                const liveSchedule = evaluateTemporarySchedule(
                  {
                    temporaryEnabled: settings.temporaryEnabled,
                    temporaryStatusId: settings.temporaryStatusId,
                    temporaryStartAt: settings.temporaryStartAt,
                    temporaryEndAt: settings.temporaryEndAt,
                    temporaryTimezone: settings.temporaryTimezone,
                  },
                  serverNowMs,
                );
                const stateLabel =
                  liveSchedule.state === 'active'
                    ? 'Active now'
                    : liveSchedule.state === 'scheduled'
                      ? 'Scheduled'
                      : liveSchedule.state === 'expired'
                        ? 'Expired (reverted to default)'
                        : 'Disabled';

                return (
                  <form
                    onSubmit={handleSaveTemporary}
                    className="border border-[var(--border)] bg-[var(--card)] p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <h3 className="font-display font-bold text-lg">
                          Temporary schedule override
                        </h3>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Current state:{' '}
                          <strong className="text-[var(--foreground)]">
                            {stateLabel}
                          </strong>
                          {liveSchedule.endUtcMs !== null && (
                            <>
                              {' '}
                              · Ends{' '}
                              {formatUtcInTimezone(
                                liveSchedule.endUtcMs,
                                liveSchedule.timezone,
                              )}{' '}
                              ({liveSchedule.timezone})
                            </>
                          )}
                        </p>
                      </div>
                      <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={tempDraft.temporaryEnabled}
                          onChange={(e) =>
                            setTempDraft((prev) => ({
                              ...prev,
                              temporaryEnabled: e.target.checked,
                            }))
                          }
                        />
                        Enabled
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="temp-status"
                          className="block text-xs font-semibold mb-1.5"
                        >
                          Availability status
                        </label>
                        <select
                          id="temp-status"
                          value={tempDraft.temporaryStatusId}
                          onChange={(e) =>
                            setTempDraft((prev) => ({
                              ...prev,
                              temporaryStatusId: e.target.value,
                            }))
                          }
                          className={inputClass}
                        >
                          <option value="">Select status</option>
                          {presets.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.displayText}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="temp-timezone"
                          className="block text-xs font-semibold mb-1.5"
                        >
                          Timezone
                        </label>
                        <select
                          id="temp-timezone"
                          value={
                            TIMEZONE_OPTIONS.some(
                              (tz) => tz.value === tempDraft.temporaryTimezone,
                            )
                              ? tempDraft.temporaryTimezone
                              : 'custom'
                          }
                          onChange={(e) => {
                            if (e.target.value !== 'custom') {
                              setTempDraft((prev) => ({
                                ...prev,
                                temporaryTimezone: e.target.value,
                              }));
                            }
                          }}
                          className={inputClass}
                        >
                          {TIMEZONE_OPTIONS.map((tz) => (
                            <option key={tz.value} value={tz.value}>
                              {tz.label}
                            </option>
                          ))}
                          <option value="custom">Custom IANA timezone</option>
                        </select>
                        {!TIMEZONE_OPTIONS.some(
                          (tz) => tz.value === tempDraft.temporaryTimezone,
                        ) && (
                          <input
                            type="text"
                            aria-label="Custom IANA timezone"
                            placeholder="e.g. Asia/Karachi"
                            value={tempDraft.temporaryTimezone}
                            onChange={(e) =>
                              setTempDraft((prev) => ({
                                ...prev,
                                temporaryTimezone: e.target.value,
                              }))
                            }
                            className={`${inputClass} mt-2`}
                          />
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="temp-start-date"
                          className="block text-xs font-semibold mb-1.5"
                        >
                          Start date
                        </label>
                        <input
                          id="temp-start-date"
                          type="date"
                          value={tempDraft.startDate}
                          onChange={(e) =>
                            setTempDraft((prev) => ({
                              ...prev,
                              startDate: e.target.value,
                            }))
                          }
                          className={inputClass}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label
                            htmlFor="temp-end-date"
                            className="block text-xs font-semibold mb-1.5"
                          >
                            End date
                          </label>
                          <input
                            id="temp-end-date"
                            type="date"
                            value={tempDraft.endDate}
                            onChange={(e) =>
                              setTempDraft((prev) => ({
                                ...prev,
                                endDate: e.target.value,
                              }))
                            }
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="temp-end-time"
                            className="block text-xs font-semibold mb-1.5"
                          >
                            End time
                          </label>
                          <input
                            id="temp-end-time"
                            type="time"
                            value={tempDraft.endTime}
                            onChange={(e) =>
                              setTempDraft((prev) => ({
                                ...prev,
                                endTime: e.target.value,
                              }))
                            }
                            className={inputClass}
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="temp-message"
                        className="block text-xs font-semibold mb-1.5"
                      >
                        Optional status message
                      </label>
                      <input
                        id="temp-message"
                        type="text"
                        maxLength={240}
                        placeholder="e.g. Available for new projects from January 16."
                        value={tempDraft.temporaryMessage}
                        onChange={(e) =>
                          setTempDraft((prev) => ({
                            ...prev,
                            temporaryMessage: e.target.value,
                          }))
                        }
                        className={inputClass}
                      />
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        When the end date and time pass in {tempDraft.temporaryTimezone},
                        the site automatically restores your default availability status.
                      </p>
                    </div>

                    <button
                      type="submit"
                      disabled={busyId === 'temp'}
                      className="h-9 px-5 bg-primary text-primary-foreground text-xs font-semibold disabled:opacity-50"
                    >
                      Save schedule
                    </button>
                  </form>
                );
              })()}
            </div>

            <form
              onSubmit={handleSavePreset}
              className="lg:col-span-5 border border-[var(--border)] bg-[var(--card)] p-6 space-y-4"
            >
              <h3 className="font-display font-bold text-lg">
                {editingPresetId ? 'Edit status' : 'Add status'}
              </h3>

              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  Internal name
                </label>
                <input
                  type="text"
                  required
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  placeholder="e.g. Available"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  Public display text
                </label>
                <input
                  type="text"
                  required
                  value={presetDisplay}
                  onChange={(e) => setPresetDisplay(e.target.value)}
                  placeholder="e.g. Available for new projects"
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Indicator color
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      aria-label="Pick indicator color"
                      value={presetColor}
                      onChange={(e) => setPresetColor(e.target.value)}
                      className="w-10 h-10 p-0.5 bg-[var(--background)] border border-[var(--border)]"
                    />
                    <input
                      type="text"
                      value={presetColor}
                      onChange={(e) => setPresetColor(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 mt-2">
                    {INDICATOR_COLOR_PRESETS.map((swatch) => (
                      <button
                        key={swatch.value}
                        type="button"
                        onClick={() => setPresetColor(swatch.value)}
                        title={swatch.label}
                        aria-label={swatch.label}
                        className={`w-5 h-5 rounded-full border ${
                          presetColor.toLowerCase() === swatch.value.toLowerCase()
                            ? 'border-[var(--foreground)] scale-110'
                            : 'border-[var(--border)]'
                        } transition-transform`}
                        style={{ backgroundColor: swatch.value }}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Sort order
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={1000}
                    value={presetOrder}
                    onChange={(e) => setPresetOrder(Number(e.target.value))}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  Supporting message
                </label>
                <input
                  type="text"
                  value={presetMessage}
                  onChange={(e) => setPresetMessage(e.target.value)}
                  placeholder="Short note shown beneath the status"
                  className={inputClass}
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={presetActive}
                  onChange={(e) => setPresetActive(e.target.checked)}
                />
                Visible to visitors when active
              </label>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  disabled={busyId === 'preset'}
                  className="h-9 px-5 bg-primary text-primary-foreground text-xs font-semibold disabled:opacity-50"
                >
                  {editingPresetId ? 'Update status' : 'Create status'}
                </button>
                {editingPresetId && (
                  <button
                    type="button"
                    onClick={resetPresetForm}
                    className="h-9 px-4 border border-[var(--border)] text-xs font-semibold"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>
        )}

        {tab === 'social' && (
          <form
            onSubmit={handleSaveSocials}
            className="max-w-xl border border-[var(--border)] bg-[var(--card)] p-6 sm:p-8 space-y-5"
          >
            <div>
              <h2 className="font-display font-bold text-xl mb-1">
                Social links
              </h2>
              <p className="text-xs text-muted-foreground">
                Only platforms with a saved URL appear on the public contact
                section.
              </p>
            </div>

            {SOCIAL_PLATFORMS.map((platform) => (
              <div key={platform.key}>
                <label
                  htmlFor={`social-${platform.key}`}
                  className="block text-xs font-semibold mb-1.5"
                >
                  {platform.label}
                </label>
                <input
                  id={`social-${platform.key}`}
                  type="url"
                  placeholder="https://"
                  value={socialDraft[platform.key]}
                  onChange={(e) =>
                    setSocialDraft((prev) => ({
                      ...prev,
                      [platform.key]: e.target.value,
                    }))
                  }
                  className={inputClass}
                />
              </div>
            ))}

            <button
              type="submit"
              disabled={busyId === 'social'}
              className="h-10 px-6 bg-primary text-primary-foreground text-xs font-semibold disabled:opacity-50"
            >
              Save social links
            </button>
          </form>
        )}

        {tab === 'insights' && (
          <AdminInsightsTab
            onNotify={notify}
            onError={setErrorMsg}
            onNavigate={onNavigate}
          />
        )}
      </main>

      {confirmDeleteId && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-sm w-full border border-[var(--border)] bg-[var(--card)] p-6 space-y-4">
            <h3 className="font-display font-bold text-lg">Delete inquiry?</h3>
            <p className="text-sm text-muted-foreground">
              Delete this inquiry permanently? This cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="h-9 px-4 border border-[var(--border)] text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === confirmDeleteId}
                onClick={() => handleDeleteInquiry(confirmDeleteId)}
                className="h-9 px-4 bg-[var(--destructive)] text-white text-xs font-semibold"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
