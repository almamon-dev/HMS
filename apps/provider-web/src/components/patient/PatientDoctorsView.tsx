import {
  CalendarCheck,
  Clock,
  Mail,
  Phone,
  Stethoscope,
  Video,
  X,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { usePublicDoctors } from '../../hooks/usePublicDoctors';
import { fetchPatientAppointments } from '../../services/appointmentApi';
import { DataTable, DataTableColumn } from '../common/DataTable';
import { DropdownSelect } from '../common/DropdownSelect';
import { SummaryCard, SummaryCardGrid } from '../common/SummaryCard';

interface SpecialistDirectoryItem {
  id: string;
  name: string;
  title: string;
  department: string;
  room: string;
  branch: string;
  days: string;
  timeSlot: string;
  fee: number;
  phone: string;
  email: string;
  telehealth: boolean;
}

interface PatientDoctorsViewProps {
  mode?: 'find' | 'my';
  onBookDoctor?: (doctorName: string) => void;
}

export const PatientDoctorsView: React.FC<PatientDoctorsViewProps> = ({
  mode = 'find',
  onBookDoctor,
}) => {
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [selectedSpecialist, setSelectedSpecialist] = useState<SpecialistDirectoryItem | null>(null);

  const { doctors, error } = usePublicDoctors();
  const [myAppointments, setMyAppointments] = useState<{ doctor_name: string; doctor_staff_id?: string | null }[]>([]);
  React.useEffect(() => {
    if (mode !== 'my') return;
    let active = true;
    fetchPatientAppointments().then(result => {
      if (active) setMyAppointments(result.appointments);
    }).catch(() => { if (active) setMyAppointments([]); });
    return () => { active = false; };
  }, [mode]);

  const specialists = useMemo(() => doctors.filter(d => mode !== 'my' || myAppointments.some(a =>
    a.doctor_staff_id ? a.doctor_staff_id === d.staff_id : a.doctor_name === d.name
  )).map(d => ({
    id: String(d.id), name: d.name, title: d.title, department: d.department, room: d.chamber_room,
    branch: (d.branches ?? []).join(', '), days: (d.days ?? []).join(', '), timeSlot: '—',
    fee: d.opd_fee, phone: d.phone ?? '', email: d.email ?? '', telehealth: d.video_fee > 0,
  })), [doctors, mode, myAppointments]);
  const departments = [...new Set(specialists.map(d => d.department))];
  const displayList = specialists.filter(d => departmentFilter === 'All' || d.department === departmentFilter);

  const columns: DataTableColumn<SpecialistDirectoryItem>[] = [
    {
      key: 'name',
      header: 'Specialist Name',
      sortable: true,
      sortValue: (r) => r.name,
      render: (r) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setSelectedSpecialist(r);
          }}
          className="font-bold text-[#006a4e] hover:underline text-left cursor-pointer whitespace-nowrap block"
        >
          {r.name}
          <span className="block text-[10px] text-slate-500 font-normal">{r.title}</span>
        </button>
      ),
    },
    {
      key: 'department',
      header: 'Department / Specialty',
      sortable: true,
      sortValue: (r) => r.department,
      render: (r) => (
        <span className="font-semibold text-slate-900 text-xs">{r.department}</span>
      ),
    },
    {
      key: 'room',
      header: 'Chamber / Branch',
      render: (r) => (
        <div>
          <div className="font-medium text-slate-800 text-xs">{r.room}</div>
          <div className="text-[10px] text-slate-500">{r.branch}</div>
        </div>
      ),
    },
    {
      key: 'days',
      header: 'OPD Schedule & Timing',
      render: (r) => (
        <div>
          <div className="text-slate-800 font-medium text-xs">{r.days}</div>
          <div className="text-[10px] text-[#006a4e] font-semibold flex items-center gap-1">
            <Clock className="w-2.5 h-2.5" />
            {r.timeSlot}
          </div>
        </div>
      ),
    },
    {
      key: 'fee',
      header: 'Consultation Fee',
      sortable: true,
      sortValue: (r) => r.fee,
      render: (r) => (
        <span className="font-bold text-slate-900 text-xs">
          ৳{r.fee.toFixed(2)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (r) => (
        <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => {
              if (onBookDoctor) {
                onBookDoctor(r.name);
              } else {
                alert(`Redirecting to booking appointment with ${r.name}`);
              }
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#006a4e] hover:bg-[#00523d] text-white text-[11px] font-bold rounded cursor-pointer transition-colors shadow-xs"
          >
            <CalendarCheck className="w-3 h-3" />
            Book
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-2">
      {/* 4 Summary Metric Cards */}
      <SummaryCardGrid>
        <SummaryCard
          title={mode === 'my' ? 'Primary Care Team' : 'Hospital Specialists'}
          icon={Stethoscope}
          iconColor="text-[#006a4e]"
          value={`${specialists.length} Doctors`}
          subtitle={mode === 'my' ? 'Managing regular health' : 'All clinical faculties'}
        />
        <SummaryCard
          title="Clinical Specialties"
          icon={Stethoscope}
          iconColor="text-cyan-600"
          value={departments.length.toString()}
          valueColor="text-cyan-700"
          subtitle="Super-specialized OPDs"
        />
        <SummaryCard
          title="Telehealth Video OPD"
          icon={Video}
          iconColor="text-emerald-600"
          value={String(specialists.filter(d => d.telehealth).length)}
          valueColor="text-emerald-700"
          subtitle="Instant virtual consultations"
        />
        <SummaryCard
          title="OPD Chamber Hours"
          icon={Clock}
          iconColor="text-[#006a4e]"
          value="8 AM - 10 PM"
          valueColor="text-[#006a4e]"
          subtitle="Morning & Evening sessions"
        />
      </SummaryCardGrid>

      {error && <p role="alert">{error}</p>}
      {/* Main Table Card */}
      <div className="bg-white border border-slate-300 rounded-[3px] shadow-xs">
        <div className="p-2 sm:p-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-800">Filter Department:</span>
            <DropdownSelect
              options={[
                { value: 'All', label: 'All Departments' },
                ...departments.map(value => ({ value, label: value })),
              ]}
              value={departmentFilter}
              onChange={setDepartmentFilter}
              className="w-48"
            />
          </div>

          <span className="text-[11px] text-slate-500">
            Showing {displayList.length} specialists in {mode === 'my' ? 'My Doctors' : 'Doctor Directory'}
          </span>
        </div>

        <DataTable<SpecialistDirectoryItem>
          columns={columns}
          data={displayList}
          keyExtractor={(item) => item.id}
          searchPlaceholder="Search doctors by name, specialty or qualification..."
          searchFilter={(item, query) =>
            item.name.toLowerCase().includes(query.toLowerCase()) ||
            item.department.toLowerCase().includes(query.toLowerCase()) ||
            item.title.toLowerCase().includes(query.toLowerCase())
          }
          defaultSort={{ key: 'name', order: 'asc' }}
          showSerial={true}
          emptyMessage="No doctors found matching criteria."
          onRowClick={(item) => setSelectedSpecialist(item)}
        />
      </div>

      {/* Doctor Quick View Card */}
      {selectedSpecialist && (
        <div className="bg-white border border-[#006a4e]/25 rounded-[3px] p-3 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-2">
            <div className="flex items-center gap-2">
              <Stethoscope className="w-4 h-4 text-[#006a4e]" />
              <h4 className="text-xs font-bold text-slate-900">
                Specialist Profile: {selectedSpecialist.name}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setSelectedSpecialist(null)}
              className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="space-y-1.5">
              <div>
                <span className="text-slate-500 block text-[10px]">Academic Title &amp; Rank:</span>
                <span className="font-bold text-slate-900">{selectedSpecialist.title}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">Specialization:</span>
                <span className="font-semibold text-slate-800">{selectedSpecialist.department}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">Consultation Fee:</span>
                <span className="font-extrabold text-[#006a4e]">৳{selectedSpecialist.fee.toFixed(2)}</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <div>
                <span className="text-slate-500 block text-[10px]">Chamber Location:</span>
                <span className="font-semibold text-slate-800">{selectedSpecialist.room} ({selectedSpecialist.branch})</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">OPD Schedule:</span>
                <span className="font-semibold text-slate-800">{selectedSpecialist.days} ({selectedSpecialist.timeSlot})</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">Telehealth Available:</span>
                <span className="font-semibold text-emerald-700">
                  {selectedSpecialist.telehealth ? 'Yes · Online Video Chamber Active' : 'No · In-Person OPD Only'}
                </span>
              </div>
            </div>

            <div className="space-y-2 flex flex-col justify-between">
              <div className="p-2 bg-slate-50 border border-slate-200 rounded space-y-1">
                <div className="flex items-center gap-1.5 text-slate-700">
                  <Phone className="w-3 h-3 text-[#006a4e]" />
                  <span>{selectedSpecialist.phone}</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-700 truncate">
                  <Mail className="w-3 h-3 text-[#006a4e]" />
                  <span>{selectedSpecialist.email}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (onBookDoctor) {
                    onBookDoctor(selectedSpecialist.name);
                  } else {
                    alert(`Booking consultation with ${selectedSpecialist.name}`);
                  }
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-[#006a4e] hover:bg-[#00523d] text-white text-xs font-bold rounded cursor-pointer transition-colors shadow-xs"
              >
                <CalendarCheck className="w-3.5 h-3.5" />
                Book Consultation Now
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
