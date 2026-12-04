import { useState } from 'react';
import { Users, Phone, Stethoscope, Pill } from 'lucide-react';
import type { AppointmentRecord } from '../../services/appointmentApi';
import { DataTable, type DataTableColumn } from '../common/DataTable';
import { SummaryCard } from '../common/SummaryCard';

type PatientSelection = { name: string; uhid: string; age: number | null; gender: string | null };
interface DoctorPatientsViewProps {
  patients: AppointmentRecord[];
  onOpenConsultation: (patient: PatientSelection) => void;
  onOpenPrescription: (patient: PatientSelection) => void;
}

export function DoctorPatientsView({ patients, onOpenConsultation, onOpenPrescription }: DoctorPatientsViewProps) {
  const [selectedId, setSelectedId] = useState<number>();
  const selected = patients.find(a => a.id === selectedId);
  const columns: DataTableColumn<AppointmentRecord>[] = [
    { key: 'patient_name', header: 'Patient', sortable: true, render: a => a.patient_name },
    { key: 'patient_uhid', header: 'UHID', render: a => a.patient_uhid || '—' },
    { key: 'phone', header: 'Contact', render: a => a.phone },
    { key: 'appointment_date', header: 'Latest booking', sortable: true, render: a => a.appointment_date.slice(0, 10) },
    { key: 'status', header: 'Booking status', render: a => a.status },
    { key: 'actions', header: 'Actions', render: a => {
      const patient = { name: a.patient_name, uhid: a.patient_uhid ?? '', age: a.age, gender: a.gender };
      return <div className="flex gap-3 text-xs text-[#006a4e]">
        <button onClick={() => onOpenConsultation(patient)} className="inline-flex items-center gap-1"><Stethoscope size={14} /> Consult</button>
        <button onClick={() => onOpenPrescription(patient)} className="inline-flex items-center gap-1"><Pill size={14} /> Prescribe</button>
      </div>;
    } },
  ];
  return <div className="space-y-2">
    <SummaryCard title="My Patients" icon={Users} value={patients.length} />
    {selected && <div className="flex flex-wrap items-center gap-3 rounded bg-white p-3 text-sm">
      <strong>{selected.patient_name}</strong><span>{selected.patient_uhid || 'UHID not recorded'}</span>
      <Phone size={14} /> {selected.phone}<span>{selected.gender || '—'} · {selected.age ?? '—'} yrs</span>
      <button onClick={() => setSelectedId(undefined)} className="ml-auto">Close</button>
    </div>}
    <DataTable data={patients} columns={columns} rowKey={a => String(a.id)} onRowClick={a => setSelectedId(a.id)}
      searchPlaceholder="Search patient, UHID or phone…" searchFilter={(a, q) => [a.patient_name, a.patient_uhid, a.phone].some(v => v?.toLowerCase().includes(q.toLowerCase()))}
      emptyMessage="No patients found in your appointments." />
  </div>;
}
