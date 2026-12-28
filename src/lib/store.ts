import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  evaluateTemporarySchedule,
  fetchAuthoritativeNowMs,
  type EvaluatedSchedule,
} from './availability';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  AvailabilityPresetInput,
  InquiryFormValues,
  InquiryStatus,
  SocialLinksInput,
} from './validation';

export interface InquiryRecord extends InquiryFormValues {
  id: string;
  status: InquiryStatus;
  privateNotes: string;
  idempotencyKey: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface AvailabilityPresetRecord extends AvailabilityPresetInput {
  id: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface SiteSettingsRecord extends SocialLinksInput {
  currentStatusId: string;
  temporaryEnabled: boolean;
  temporaryStatusId: string;
  temporaryStartAt: string;
  temporaryEndAt: string;
  temporaryTimezone: string;
  temporaryMessage: string;
  updatedAt: Timestamp | null;
}

export const EMPTY_SETTINGS: SiteSettingsRecord = {
  currentStatusId: '',
  temporaryEnabled: false,
  temporaryStatusId: '',
  temporaryStartAt: '',
  temporaryEndAt: '',
  temporaryTimezone: 'Asia/Karachi',
  temporaryMessage: '',
  instagram: '',
  linkedin: '',
  facebook: '',
  behance: '',
  x: '',
  updatedAt: null,
};

export interface PublicContactSettings {
  availability: AvailabilityPresetRecord | null;
  isTemporaryActive: boolean;
  temporaryEndUtcMs: number | null;
  temporarySchedule: EvaluatedSchedule;
  timeSource: 'server' | 'client-fallback';
  socialLinks: SocialLinksInput;
}

export async function fetchPublicContactSettings(): Promise<PublicContactSettings> {
  const settingsPath = 'siteSettings/studio';
  let settings: SiteSettingsRecord = EMPTY_SETTINGS;
  const [clockResult] = await Promise.all([
    fetchAuthoritativeNowMs(),
    (async () => {
      try {
        const snap = await getDoc(doc(db, 'siteSettings', 'studio'));
        if (snap.exists()) {
          const data = snap.data();
          settings = {
            currentStatusId:
              typeof data.currentStatusId === 'string' ? data.currentStatusId : '',
            temporaryEnabled: Boolean(data.temporaryEnabled),
            temporaryStatusId:
              typeof data.temporaryStatusId === 'string' ? data.temporaryStatusId : '',
            temporaryStartAt:
              typeof data.temporaryStartAt === 'string' ? data.temporaryStartAt : '',
            temporaryEndAt:
              typeof data.temporaryEndAt === 'string' ? data.temporaryEndAt : '',
            temporaryTimezone:
              typeof data.temporaryTimezone === 'string'
                ? data.temporaryTimezone
                : 'Asia/Karachi',
            temporaryMessage:
              typeof data.temporaryMessage === 'string' ? data.temporaryMessage : '',
            instagram: typeof data.instagram === 'string' ? data.instagram : '',
            linkedin: typeof data.linkedin === 'string' ? data.linkedin : '',
            facebook: typeof data.facebook === 'string' ? data.facebook : '',
            behance: typeof data.behance === 'string' ? data.behance : '',
            x: typeof data.x === 'string' ? data.x : '',
            updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt : null,
          };
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, settingsPath);
      }
    })(),
  ]);

  const schedule = evaluateTemporarySchedule(settings, clockResult.nowMs);
  const tempActive = schedule.state === 'active';
  const activePresetId = tempActive
    ? settings.temporaryStatusId
    : settings.currentStatusId;

  let availability: AvailabilityPresetRecord | null = null;
  if (activePresetId) {
    const presetPath = `availabilityPresets/${activePresetId}`;
    try {
      const presetSnap = await getDoc(doc(db, 'availabilityPresets', activePresetId));
      if (presetSnap.exists() && presetSnap.data().isActive === true) {
        const d = presetSnap.data();
        const baseMessage = String(d.supportingMessage ?? '');
        availability = {
          id: presetSnap.id,
          name: String(d.name ?? ''),
          displayText: String(d.displayText ?? ''),
          indicatorColor: String(d.indicatorColor ?? '#22C55E'),
          supportingMessage:
            tempActive && settings.temporaryMessage.trim()
              ? settings.temporaryMessage.trim()
              : baseMessage,
          sortOrder: Number(d.sortOrder ?? 0),
          isActive: Boolean(d.isActive),
          createdAt: d.createdAt instanceof Timestamp ? d.createdAt : null,
          updatedAt: d.updatedAt instanceof Timestamp ? d.updatedAt : null,
        };
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, presetPath);
    }
  }

  return {
    availability,
    isTemporaryActive: tempActive && Boolean(availability),
    temporaryEndUtcMs: tempActive ? schedule.endUtcMs : null,
    temporarySchedule: schedule,
    timeSource: clockResult.source,
    socialLinks: {
      instagram: settings.instagram,
      linkedin: settings.linkedin,
      facebook: settings.facebook,
      behance: settings.behance,
      x: settings.x,
    },
  };
}

export async function submitPublicInquiry(
  values: InquiryFormValues,
  idempotencyKey: string,
): Promise<void> {
  const path = `inquiries/${idempotencyKey}`;
  try {
    await setDoc(doc(db, 'inquiries', idempotencyKey), {
      fullName: values.fullName.trim().slice(0, 120),
      email: values.email.trim().slice(0, 200),
      company: values.company.trim().slice(0, 120),
      website: values.website.trim().slice(0, 300),
      projectType: values.projectType,
      collaboration: values.collaboration.trim().slice(0, 80),
      budget: values.budget.trim().slice(0, 120),
      message: values.message.trim().slice(0, 5000),
      status: 'new',
      privateNotes: '',
      idempotencyKey,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function triggerInquiryEmailNotification(
  values: InquiryFormValues,
  idempotencyKey: string,
): Promise<{ configured: boolean; sent: boolean }> {
  try {
    const res = await fetch('/api/inquiries/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...values, idempotencyKey }),
    });
    if (!res.ok) return { configured: true, sent: false };
    const data = (await res.json()) as { configured?: boolean; sent?: boolean };
    return {
      configured: Boolean(data.configured),
      sent: Boolean(data.sent),
    };
  } catch {
    return { configured: false, sent: false };
  }
}

export async function listInquiries(): Promise<InquiryRecord[]> {
  const path = 'inquiries';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        fullName: String(d.fullName ?? ''),
        email: String(d.email ?? ''),
        company: String(d.company ?? ''),
        website: String(d.website ?? ''),
        projectType: (d.projectType ?? 'Something else') as InquiryFormValues['projectType'],
        collaboration: String(d.collaboration ?? ''),
        budget: String(d.budget ?? ''),
        message: String(d.message ?? ''),
        status: (d.status ?? 'new') as InquiryStatus,
        privateNotes: String(d.privateNotes ?? ''),
        idempotencyKey: String(d.idempotencyKey ?? docSnap.id),
        createdAt: d.createdAt instanceof Timestamp ? d.createdAt : null,
        updatedAt: d.updatedAt instanceof Timestamp ? d.updatedAt : null,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateInquiryAdmin(
  id: string,
  updates: { status?: InquiryStatus; privateNotes?: string },
  current: InquiryRecord,
): Promise<void> {
  const path = `inquiries/${id}`;
  try {
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (updates.status !== undefined) payload.status = updates.status;
    if (updates.privateNotes !== undefined) {
      payload.privateNotes = updates.privateNotes.slice(0, 4000);
    }
    if (payload.status === undefined && payload.privateNotes === undefined) return;
    if (
      updates.status === current.status &&
      updates.privateNotes === undefined
    ) {
      return;
    }
    await updateDoc(doc(db, 'inquiries', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteInquiryAdmin(id: string): Promise<void> {
  const path = `inquiries/${id}`;
  try {
    await deleteDoc(doc(db, 'inquiries', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listAvailabilityPresets(adminMode: boolean): Promise<AvailabilityPresetRecord[]> {
  const path = 'availabilityPresets';
  try {
    const q = adminMode
      ? query(collection(db, path), orderBy('sortOrder', 'asc'), limit(50))
      : query(collection(db, path), where('isActive', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          name: String(d.name ?? ''),
          displayText: String(d.displayText ?? ''),
          indicatorColor: String(d.indicatorColor ?? '#22C55E'),
          supportingMessage: String(d.supportingMessage ?? ''),
          sortOrder: Number(d.sortOrder ?? 0),
          isActive: Boolean(d.isActive),
          createdAt: d.createdAt instanceof Timestamp ? d.createdAt : null,
          updatedAt: d.updatedAt instanceof Timestamp ? d.updatedAt : null,
        };
      })
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAvailabilityPreset(
  id: string | null,
  input: AvailabilityPresetInput,
): Promise<string> {
  const presetId = id ?? crypto.randomUUID();
  const path = `availabilityPresets/${presetId}`;
  try {
    if (id) {
      await updateDoc(doc(db, 'availabilityPresets', id), {
        name: input.name.trim().slice(0, 80),
        displayText: input.displayText.trim().slice(0, 120),
        indicatorColor: input.indicatorColor.trim(),
        supportingMessage: input.supportingMessage.trim().slice(0, 240),
        sortOrder: input.sortOrder,
        isActive: input.isActive,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'availabilityPresets', presetId), {
        name: input.name.trim().slice(0, 80),
        displayText: input.displayText.trim().slice(0, 120),
        indicatorColor: input.indicatorColor.trim(),
        supportingMessage: input.supportingMessage.trim().slice(0, 240),
        sortOrder: input.sortOrder,
        isActive: input.isActive,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return presetId;
  } catch (error) {
    handleFirestoreError(error, id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteAvailabilityPreset(id: string): Promise<void> {
  const path = `availabilityPresets/${id}`;
  try {
    await deleteDoc(doc(db, 'availabilityPresets', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchSiteSettings(): Promise<SiteSettingsRecord> {
  const path = 'siteSettings/studio';
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'studio'));
    if (!snap.exists()) return EMPTY_SETTINGS;
    const d = snap.data();
    return {
      currentStatusId: String(d.currentStatusId ?? ''),
      temporaryEnabled: Boolean(d.temporaryEnabled),
      temporaryStatusId: String(d.temporaryStatusId ?? ''),
      temporaryStartAt: String(d.temporaryStartAt ?? ''),
      temporaryEndAt: String(d.temporaryEndAt ?? ''),
      temporaryTimezone: String(d.temporaryTimezone ?? 'Asia/Karachi'),
      temporaryMessage: String(d.temporaryMessage ?? ''),
      instagram: String(d.instagram ?? ''),
      linkedin: String(d.linkedin ?? ''),
      facebook: String(d.facebook ?? ''),
      behance: String(d.behance ?? ''),
      x: String(d.x ?? ''),
      updatedAt: d.updatedAt instanceof Timestamp ? d.updatedAt : null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveSiteSettings(
  next: Omit<SiteSettingsRecord, 'updatedAt'>,
): Promise<void> {
  const path = 'siteSettings/studio';
  try {
    await setDoc(doc(db, 'siteSettings', 'studio'), {
      currentStatusId: next.currentStatusId.trim().slice(0, 128),
      temporaryEnabled: Boolean(next.temporaryEnabled),
      temporaryStatusId: next.temporaryStatusId.trim().slice(0, 128),
      temporaryStartAt: next.temporaryStartAt.trim().slice(0, 64),
      temporaryEndAt: next.temporaryEndAt.trim().slice(0, 64),
      temporaryTimezone: next.temporaryTimezone.trim().slice(0, 64),
      temporaryMessage: next.temporaryMessage.trim().slice(0, 240),
      instagram: next.instagram.trim().slice(0, 300),
      linkedin: next.linkedin.trim().slice(0, 300),
      facebook: next.facebook.trim().slice(0, 300),
      behance: next.behance.trim().slice(0, 300),
      x: next.x.trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
