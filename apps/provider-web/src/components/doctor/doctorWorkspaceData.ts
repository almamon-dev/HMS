import type { AppointmentRecord } from '../../services/appointmentApi';
import type { DoctorAppointment, DoctorQueueItem } from '../../data/doctorPortalData';

export function mapApiToDoctorAppointment(item: AppointmentRecord): DoctorAppointment {
  const aliases: Record<string, DoctorAppointment['status']> = {
    Approved: 'Scheduled', 'In Consultation': 'In Chamber', Cancel: 'Cancelled',
  };
  return {
    id: String(item.id),
    tokenNo: item.token_serial,
    uhid: item.patient_uhid || '—',
    patientName: item.patient_name,
    age: item.age ?? '—',
    gender: (['Male', 'Female', 'Other'].includes(item.gender || '')
      ? item.gender
      : '—') as DoctorAppointment['gender'],
    slotTime: item.slot_time,
    type:
      item.visit_type === 'Video Teleconsult'
        ? 'Video Teleconsult'
        : 'In-Person OPD',
    status: aliases[item.status] ?? item.status as DoctorAppointment['status'],
    chiefComplaint: item.notes || `Ticket ${item.ticket_no} (${item.department})`,
    contact: item.phone,
    feeStatus: item.payment_status === 'Paid' ? 'Paid' : 'Pending',
  };
}

export function patientsFromAppointments(records: AppointmentRecord[]) {
  const patients = new Map<string, AppointmentRecord>();
  for (const record of records) {
    if (['Cancel', 'Cancelled'].includes(record.status)) continue;
    const identity = record.patient_uhid ? 'uhid:' + record.patient_uhid : record.patient_user_id
      ? 'user:' + record.patient_user_id : JSON.stringify([record.patient_name.trim().toLowerCase(), record.phone.replace(/\D/g, '')]);
    const previous = patients.get(identity);
    if (!previous || record.appointment_date > previous.appointment_date ||
        (record.appointment_date === previous.appointment_date && record.id > previous.id)) patients.set(identity, record);
  }
  return [...patients.values()];
}

export function queueFromAppointments(today: AppointmentRecord[]): DoctorQueueItem[] {
  const states: Record<string, DoctorQueueItem['status']> = {
    'In Consultation': 'In Chamber', 'In Chamber': 'In Chamber', 'Checked In': 'Waiting',
    Calling: 'Waiting', Waiting: 'Waiting', Hold: 'Hold', 'In Diagnostics': 'In Diagnostics', Completed: 'Completed',
  };
  return today.filter(a => states[a.status]).sort((a, b) => a.token_serial.localeCompare(b.token_serial, 'en', { numeric: true }))
    .map(a => ({
      id: String(a.id), tokenNo: a.token_serial, uhid: a.patient_uhid || '—', patientName: a.patient_name,
      age: a.age ?? '—', gender: a.gender || '—', arrivalTime: a.slot_time, waitTime: 'Not recorded',
      visitType: a.visit_type, status: states[a.status], priority: a.priority,
    }));
}
