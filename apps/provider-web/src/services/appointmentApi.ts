import { getAuthSession } from '../utils/auth';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8005/api';

export interface AppointmentRecord {
  id: number;
  ticket_no: string;
  token_serial: string;
  patient_user_id: number | null;
  patient_uhid: string | null;
  patient_name: string;
  phone: string;
  gender: string | null;
  age: number | null;
  visit_type: string;
  branch_name: string;
  department: string;
  doctor_name: string;
  doctor_staff_id: string | null;
  chamber_room: string | null;
  appointment_date: string;
  slot_time: string;
  priority: 'Normal' | 'Urgent' | 'Very Urgent' | 'Emergency' | 'Low' | string;
  source: string;
  fee_amount: number;
  paid_amount?: number;
  payment_status: 'Paid' | 'Pending' | 'Partial' | 'Free' | string;
  payment_method?: string | null;
  payment_reference?: string | null;
  collected_at?: string | null;
  status:
    | 'Pending'
    | 'Approved'
    | 'Waiting'
    | 'Calling'
    | 'In Chamber'
    | 'In Consultation'
    | 'Completed'
    | 'Cancelled'
    | string;
  notes: string | null;
  is_present?: boolean;
  bp?: string | null;
  weight?: string | null;
  pulse?: string | null;
  temperature?: string | null;
  spo2?: string | null;
  initial_complaints?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface AppointmentSummary {
  total: number;
  today: number;
  approved: number;
  waiting: number;
  pending: number;
  completed: number;
  cancelled: number;
}

export interface BookAppointmentPayload {
  patient_name: string;
  phone: string;
  patient_uhid?: string | null;
  gender?: string | null;
  age?: number | null;
  visit_type?: string;
  branch_name?: string;
  department: string;
  doctor_name: string;
  doctor_staff_id?: string | null;
  chamber_room?: string | null;
  appointment_date: string;
  slot_time: string;
  priority?: string;
  source?: string;
  fee_amount?: number;
  payment_status?: string;
  status?: string;
  notes?: string | null;
}

export interface BookedSlotsResponse {
  available_slots?: string[];
  day_of_week?: string | null;
  booked_slots: string[];
  next_token_serial: string;
  total_booked: number;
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
    const firstValidationError =
      data?.errors && typeof data.errors === 'object'
        ? Object.values(data.errors).flat()[0]
        : null;
    const message =
      (typeof firstValidationError === 'string' && firstValidationError) ||
      data?.message ||
      `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export async function fetchBookedSlots(
  doctorName: string,
  appointmentDate: string,
): Promise<BookedSlotsResponse> {
  const params = new URLSearchParams({
    doctor_name: doctorName,
    appointment_date: appointmentDate,
  });
  const res = await fetch(`${API_BASE_URL}/v1/appointments/slots?${params.toString()}`, {
    headers: { Accept: 'application/json' },
  });
  return parseJson<BookedSlotsResponse>(res);
}

export async function bookPublicAppointment(
  payload: BookAppointmentPayload,
): Promise<AppointmentRecord> {
  const res = await fetch(`${API_BASE_URL}/v1/appointments/book`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  const data = await parseJson<{ appointment: AppointmentRecord }>(res);
  return data.appointment;
}

export async function lookupAppointmentTicket(
  query: string,
): Promise<{ appointment: AppointmentRecord; matches: AppointmentRecord[] }> {
  const params = new URLSearchParams({ query: query.trim() });
  const res = await fetch(`${API_BASE_URL}/v1/appointments/lookup?${params.toString()}`, {
    headers: { Accept: 'application/json' },
  });
  return parseJson<{ appointment: AppointmentRecord; matches: AppointmentRecord[] }>(res);
}

export async function fetchAppointments(filters?: {
  search?: string;
  doctor_name?: string;
  branch_name?: string;
  status?: string;
  date?: string;
  tab?: 'today' | 'upcoming' | 'past' | 'all';
}): Promise<{ appointments: AppointmentRecord[]; summary: AppointmentSummary }> {
  const params = new URLSearchParams();
  if (filters) {
    Object.entries(filters).forEach(([k, v]) => {
      if (v && v !== 'all') params.set(k, v);
    });
  }
  const qs = params.toString();
  const res = await fetch(`${API_BASE_URL}/v1/appointments${qs ? `?${qs}` : ''}`, {
    headers: authHeaders(),
  });
  return parseJson<{ appointments: AppointmentRecord[]; summary: AppointmentSummary }>(res);
}

export interface AppointmentDoctor {
  staff_id: string;
  name: string;
  department: string;
  designation: string;
  chamber_room: string;
  bmdc_number: string | null;
  opd_fee: number;
  video_fee: number;
  branches: string[] | null;
}

export async function fetchDoctorAppointments(filters?: {
  doctor_name?: string;
  date?: string;
}): Promise<{ doctor: AppointmentDoctor | null; appointments: AppointmentRecord[]; summary: AppointmentSummary }> {
  const params = new URLSearchParams();
  if (filters?.doctor_name) params.set('doctor_name', filters.doctor_name);
  if (filters?.date) params.set('date', filters.date);
  const qs = params.toString();
  const res = await fetch(
    `${API_BASE_URL}/v1/doctor/appointments${qs ? `?${qs}` : ''}`,
    { headers: authHeaders() },
  );
  return parseJson<{ doctor: AppointmentDoctor | null; appointments: AppointmentRecord[]; summary: AppointmentSummary }>(res);
}

export async function callNextDoctorPatient(nextId: number): Promise<AppointmentRecord[]> {
  const res = await fetch(`${API_BASE_URL}/v1/doctor/queue/call-next`, { method: 'POST', headers: authHeaders(), body: JSON.stringify({ next_id: nextId }) });
  return (await parseJson<{ appointments: AppointmentRecord[] }>(res)).appointments;
}

export async function fetchPatientAppointments(): Promise<{
  appointments: AppointmentRecord[];
  summary: AppointmentSummary;
}> {
  const res = await fetch(`${API_BASE_URL}/v1/patient/appointments`, {
    headers: authHeaders(),
  });
  return parseJson<{ appointments: AppointmentRecord[]; summary: AppointmentSummary }>(res);
}

export async function createAuthenticatedAppointment(
  payload: BookAppointmentPayload,
): Promise<AppointmentRecord> {
  const res = await fetch(`${API_BASE_URL}/v1/appointments`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await parseJson<{ appointment: AppointmentRecord }>(res);
  return data.appointment;
}

export async function updateAppointmentStatus(
  id: number,
  patch: {
    status?: string;
    is_present?: boolean;
    priority?: string;
    token_serial?: string;
    fee_amount?: number;
    paid_amount?: number;
    payment_status?: string;
    payment_method?: string | null;
    payment_reference?: string | null;
    notes?: string | null;
    bp?: string;
    weight?: string;
    pulse?: string;
    temperature?: string;
    spo2?: string;
    initial_complaints?: string;
  },
): Promise<AppointmentRecord> {
  const res = await fetch(`${API_BASE_URL}/v1/appointments/${id}/status`, {
    method: 'PATCH',
    headers: authHeaders(),
    body: JSON.stringify(patch),
  });
  const data = await parseJson<{ appointment: AppointmentRecord }>(res);
  return data.appointment;
}

export async function deleteAppointment(id: number): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/v1/appointments/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  await parseJson<{ message: string }>(res);
}

