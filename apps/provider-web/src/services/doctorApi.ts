import { getAuthSession } from '../utils/auth';
import type { DoctorOption } from '../data/appointmentData';
import type { ConsultationNote, EPrescription } from '../data/doctorPortalData';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8005/api';

export interface DoctorScheduleRecord {
  id: number;
  doctor_id: number;
  day_of_week: string;
  session: string;
  branch: string;
  room: string | null;
  time_range: string;
  slot_duration_minutes: number;
  max_patients: number;
  booked_count?: number;
  status: 'Active' | 'On Leave' | string;
  generated_slots?: string[];
}

export interface DoctorRecord {
  id: number;
  user_id: number | null;
  staff_id: string;
  name: string;
  title: string;
  designation: string;
  department: string;
  email: string | null;
  phone: string | null;
  chamber_room: string;
  branches: string[] | null;
  days: string[] | null;
  opd_fee: number;
  video_fee: number;
  experience_years: number;
  status: 'Active' | 'On Leave' | 'Inactive' | 'Pending Verification' | string;
  verification_status?: 'Verified' | 'Pending' | 'Rejected' | string;
  bmdc_number?: string;
  qualification?: string;
  institution?: string;
  graduation_year?: number;
  has_documents?: number;
  rejection_reason?: string | null;
  schedules?: DoctorScheduleRecord[];
  user?: {
    id: number;
    email: string;
    role: string;
    status: string;
  } | null;
}

export interface DoctorSummary {
  total: number;
  active: number;
  on_leave: number;
  with_accounts: number;
}

export interface CreateDoctorPayload {
  name: string;
  staff_id?: string;
  title?: string;
  designation?: string;
  department: string;
  email: string;
  password?: string;
  phone?: string;
  chamber_room?: string;
  branches?: string[];
  days?: string[];
  opd_fee?: number;
  video_fee?: number;
  experience_years?: number;
  status?: 'Active' | 'On Leave' | 'Inactive';
  create_account?: boolean;
}

function authHeaders(): Record<string, string> {
  const session = getAuthSession();
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };
  if (session?.token) {
    headers.Authorization = `Bearer ${session.token}`;
  }
  return headers;
}

async function parseJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const firstErr =
      data?.errors && typeof data.errors === 'object'
        ? Object.values(data.errors).flat()[0]
        : null;
    const message =
      (typeof firstErr === 'string' && firstErr) ||
      data?.message ||
      `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export async function fetchPublicDoctors(): Promise<{
  doctors: DoctorRecord[];
  grouped_by_department: Record<string, DoctorRecord[]>;
}> {
  const res = await fetch(`${API_BASE_URL}/v1/doctors/public`, {
    headers: { Accept: 'application/json' },
  });
  return parseJson(res);
}

export async function fetchDoctors(filters?: {
  department?: string;
  status?: string;
  search?: string;
}): Promise<{ doctors: DoctorRecord[]; summary: DoctorSummary }> {
  const params = new URLSearchParams();
  if (filters) {
    Object.entries(filters).forEach(([k, v]) => {
      if (v && v !== 'All') params.set(k, v);
    });
  }
  const qs = params.toString();
  const res = await fetch(`${API_BASE_URL}/v1/doctors${qs ? `?${qs}` : ''}`, {
    headers: authHeaders(),
  });
  return parseJson(res);
}

export async function createDoctorWithAccount(
  payload: CreateDoctorPayload,
): Promise<DoctorRecord> {
  const res = await fetch(`${API_BASE_URL}/v1/doctors`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await parseJson<{ doctor: DoctorRecord }>(res);
  return data.doctor;
}

export async function updateDoctor(
  id: number,
  patch: Partial<CreateDoctorPayload> & { status?: string; password?: string },
): Promise<DoctorRecord> {
  const res = await fetch(`${API_BASE_URL}/v1/doctors/${id}`, {
    method: 'PATCH',
    headers: authHeaders(),
    body: JSON.stringify(patch),
  });
  const data = await parseJson<{ doctor: DoctorRecord }>(res);
  return data.doctor;
}

export async function deleteDoctor(id: number): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/v1/doctors/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  await parseJson<{ message: string }>(res);
}

export async function registerDoctorAccount(payload: {
  bmdc_certificate: File;
  degree_certificate: File;
  name: string;
  bmdc_number: string;
  qualification: string;
  institution: string;
  graduation_year: number;
  experience_years: number;
  designation?: string;
  department: string;
  title?: string;
  email: string;
  password: string;
  phone?: string;
  chamber_room?: string;
  opd_fee?: number;
  video_fee?: number;
}): Promise<{ message: string; doctor: DoctorRecord }> {
  const form = new FormData();
  for (const [key, value] of Object.entries(payload)) {
    if (value !== undefined) form.append(key, value instanceof File ? value : String(value));
  }
  const res = await fetch(`${API_BASE_URL}/v1/doctors/register`, {
    method: 'POST', headers: { Accept: 'application/json' }, body: form,
  });
  return parseJson<{ message: string; doctor: DoctorRecord }>(res);
}

export async function downloadDoctorDocument(id: number, kind: 'bmdc_certificate' | 'degree_certificate') {
  const res = await fetch(`${API_BASE_URL}/v1/doctors/${id}/documents/${kind}`, { headers: authHeaders() });
  if (!res.ok) throw new Error('Could not download the certificate.');
  const file = await res.blob();
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${kind}.${file.type === 'application/pdf' ? 'pdf' : file.type === 'image/png' ? 'png' : 'jpg'}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export async function verifyDoctor(id: number): Promise<DoctorRecord> {
  const res = await fetch(`${API_BASE_URL}/v1/doctors/${id}/verify`, {
    method: 'POST',
    headers: authHeaders(),
  });
  const data = await parseJson<{ doctor: DoctorRecord }>(res);
  return data.doctor;
}

export async function rejectDoctor(
  id: number,
  reason?: string,
): Promise<DoctorRecord> {
  const res = await fetch(`${API_BASE_URL}/v1/doctors/${id}/reject`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ reason }),
  });
  const data = await parseJson<{ doctor: DoctorRecord }>(res);
  return data.doctor;
}

export function mapDoctorRecordsToDepartmentMap(
  doctors: DoctorRecord[],
): Record<string, DoctorOption[]> {
  const grouped: Record<string, DoctorOption[]> = {};
  doctors.forEach((doc) => {
    const dept = doc.department || 'General Medicine';
    if (!grouped[dept]) grouped[dept] = [];
    grouped[dept].push({
      staffId: doc.staff_id,
      name: doc.name,
      title: doc.title,
      designation: (doc.designation || 'Consultant') as DoctorOption['designation'],
      room: doc.chamber_room,
      fee: `৳${Number(doc.opd_fee).toLocaleString()}`,
      videoFee: `৳${Number(doc.video_fee).toLocaleString()}`,
      experience: `${doc.experience_years}+ yrs`,
      branches: (doc.branches ?? []) as DoctorOption['branches'],
      days: (doc.days ?? []) as DoctorOption['days'],
      schedules: doc.schedules ?? [],
    });
  });
  return grouped;
}

export async function fetchDoctorSchedules(): Promise<DoctorScheduleRecord[]> {
  const res = await fetch(`${API_BASE_URL}/v1/doctor/schedules`, {
    headers: authHeaders(),
  });
  const data = await parseJson<{ schedules: DoctorScheduleRecord[] }>(res);
  return data.schedules ?? [];
}

export async function createDoctorSchedule(payload: {
  day_of_week: string;
  session: string;
  branch: string;
  room?: string;
  time_range: string;
  slot_duration_minutes?: number;
  max_patients?: number;
}): Promise<DoctorScheduleRecord> {
  const res = await fetch(`${API_BASE_URL}/v1/doctor/schedules`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await parseJson<{ schedule: DoctorScheduleRecord }>(res);
  return data.schedule;
}

export async function updateDoctorSchedule(
  id: number,
  payload: Partial<{
    day_of_week: string;
    session: string;
    branch: string;
    room: string;
    time_range: string;
    slot_duration_minutes: number;
    max_patients: number;
    status: 'Active' | 'On Leave';
  }>,
): Promise<DoctorScheduleRecord> {
  const res = await fetch(`${API_BASE_URL}/v1/doctor/schedules/${id}`, {
    method: 'PATCH',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await parseJson<{ schedule: DoctorScheduleRecord }>(res);
  return data.schedule;
}

export async function deleteDoctorSchedule(id: number): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/v1/doctor/schedules/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  await parseJson<{ message: string }>(res);
}

export async function fetchDoctorConsultations(): Promise<ConsultationNote[]> {
  const res = await fetch(`${API_BASE_URL}/v1/doctor/consultations`, {
    headers: authHeaders(),
  });
  const data = await parseJson<{ consultations: ConsultationNote[] }>(res);
  return data.consultations ?? [];
}

export async function createDoctorConsultation(payload: {
  appointment_id?: number | null;
  patient_uhid?: string;
  patient_name: string;
  age?: number | null;
  gender?: string;
  chief_complaints?: string;
  history_of_present_illness?: string;
  vitals?: {
    bp: string;
    pulse: string;
    temperature: string;
    spo2: string;
    weight: string;
    bmi: string;
  };
  clinical_findings?: string;
  diagnosis?: string;
  investigations_ordered?: string[];
  treatment_plan?: string;
  follow_up_days?: string;
}): Promise<ConsultationNote> {
  const res = await fetch(`${API_BASE_URL}/v1/doctor/consultations`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await parseJson<{ consultation: ConsultationNote }>(res);
  return data.consultation;
}

export async function deleteDoctorConsultation(id: string): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/v1/doctor/consultations/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  await parseJson<{ message: string }>(res);
}

export async function fetchDoctorPrescriptions(): Promise<EPrescription[]> {
  const res = await fetch(`${API_BASE_URL}/v1/doctor/prescriptions`, {
    headers: authHeaders(),
  });
  const data = await parseJson<{ prescriptions: EPrescription[] }>(res);
  return data.prescriptions ?? [];
}

export async function createDoctorPrescription(
  payload: Omit<EPrescription, 'id' | 'rxNumber' | 'date'>,
): Promise<EPrescription> {
  const res = await fetch(`${API_BASE_URL}/v1/doctor/prescriptions`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await parseJson<{ prescription: EPrescription }>(res);
  return data.prescription;
}

export async function deleteDoctorPrescription(id: string): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/v1/doctor/prescriptions/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  await parseJson<{ message: string }>(res);
}

