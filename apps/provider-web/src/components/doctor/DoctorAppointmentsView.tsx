import { mapApiToDoctorAppointment } from './doctorWorkspaceData';
import {
  Banknote,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  MoreVertical,
  Phone,
  Pill,
  Plus,
  Stethoscope,
  Trash2,
  UserCheck,
  Video,
  X,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import {

  DoctorAppointment,
} from '../../data/doctorPortalData';
import {
  AppointmentRecord,
  createAuthenticatedAppointment,
  AppointmentDoctor,
  updateAppointmentStatus,
} from '../../services/appointmentApi';
import { DataTable, DataTableColumn } from '../common/DataTable';
import { DropdownSelect } from '../common/DropdownSelect';
import { SummaryCard, SummaryCardGrid } from '../common/SummaryCard';

interface DoctorAppointmentsViewProps {
  records: AppointmentRecord[];
  doctor: AppointmentDoctor | null;
  onSaved: (record: AppointmentRecord) => void;
  onStartConsultation: (appointment: DoctorAppointment) => void;
  onOpenPrescription: (appointment: DoctorAppointment) => void;
}

export const DoctorAppointmentsView: React.FC<DoctorAppointmentsViewProps> = ({
  records, doctor, onSaved,
  onStartConsultation,
  onOpenPrescription,
}) => {
  const appointments = useMemo(() => records.map(mapApiToDoctorAppointment), [records]);
  const [error, setError] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedAppointment, setSelectedAppointment] = useState<DoctorAppointment | null>(null);
  const [openMenu, setOpenMenu] = useState<{ id: string; top: number; right: number; openUp: boolean } | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  useEffect(() => {
    if (!openMenu) return;
    const close = () => setOpenMenu(null);
    window.addEventListener('click', close);
    window.addEventListener('scroll', close, true);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('scroll', close, true);
    };
  }, [openMenu]);

  // New slot form state
  const [newPatientName, setNewPatientName] = useState('');
  const [newUhid, setNewUhid] = useState('');
  const [newAge, setNewAge] = useState('');
  const [newGender, setNewGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [newSlotTime, setNewSlotTime] = useState('05:30 PM');
  const [newType, setNewType] = useState<DoctorAppointment['type']>('In-Person OPD');
  const [newChiefComplaint, setNewChiefComplaint] = useState('');
  const [newContact, setNewContact] = useState('');

  // 4 KPI Summary Cards matching PatientDirectory style
  const stats = useMemo(() => {
    const total = appointments.length;
    const inChamber = appointments.filter((a) => a.status === 'In Chamber').length;
    const waiting = appointments.filter((a) => a.status === 'Waiting').length;
    const completed = appointments.filter((a) => a.status === 'Completed').length;
    const activeRecords = records.filter((r) => r.status !== 'Cancelled');
    const collectedFee = activeRecords.reduce((sum, r) => {
      const paid = Number(r.paid_amount ?? (r.payment_status === 'Paid' ? r.fee_amount : 0));
      return sum + (Number.isFinite(paid) ? paid : 0);
    }, 0);
    const totalFee = activeRecords.reduce((sum, r) => {
      if (r.payment_status === 'Free') return sum;
      return sum + (Number(r.fee_amount) || 0);
    }, 0);
    const pendingFee = Math.max(0, totalFee - collectedFee);
    const paidCount = activeRecords.filter((r) => r.payment_status === 'Paid').length;
    return { total, inChamber, waiting, completed, collectedFee, pendingFee, paidCount };
  }, [appointments, records]);

  const STATUS_PRIORITY: Record<string, number> = {
    'In Chamber': 0,
    Waiting: 1,
    'Checked In': 2,
    Approved: 3,
    Pending: 4,
    Completed: 5,
    Cancelled: 6,
  };

  const ACTIVE_ARRIVED_STATUSES = new Set(['In Chamber', 'Waiting', 'Checked In']);

  const isRowPresent = (aptId: string, status: string): boolean => {
    const rec = records.find((r) => String(r.id) === aptId);
    if (typeof rec?.is_present === 'boolean') return rec.is_present;
    return ACTIVE_ARRIVED_STATUSES.has(status);
  };

  const filteredAppointments = useMemo(() => {
    return appointments
      .filter((apt) => {
        const present = isRowPresent(apt.id, apt.status);
        const matchesType = typeFilter === 'All' || apt.type === typeFilter;
        const matchesStatus =
          statusFilter === 'All' ||
          (statusFilter === 'Present'
            ? present
            : statusFilter === 'Not Present'
              ? !present
              : apt.status === statusFilter);
        return matchesType && matchesStatus;
      })
      .sort((a, b) => {
        const aPresent = isRowPresent(a.id, a.status) ? 0 : 1;
        const bPresent = isRowPresent(b.id, b.status) ? 0 : 1;
        if (aPresent !== bPresent) return aPresent - bPresent;
        return (STATUS_PRIORITY[a.status] ?? 99) - (STATUS_PRIORITY[b.status] ?? 99);
      });
  }, [appointments, records, typeFilter, statusFilter]);

  const handleTogglePresent = async (id: string, currentPresent: boolean) => {
    const rec = records.find((r) => String(r.id) === id);
    const nextPresent = !currentPresent;
    const patch: { is_present: boolean; status?: string } = { is_present: nextPresent };
    if (nextPresent && rec && ['Pending', 'Approved'].includes(rec.status)) {
      patch.status = 'Checked In';
    }
    try {
      const updated = await updateAppointmentStatus(Number(id), patch);
      onSaved(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update presence.');
    }
  };

  const handleQuickStatusChange = async (id: string, nextStatus: string) => {
    try {
      const updated = await updateAppointmentStatus(Number(id), { status: nextStatus });
      onSaved(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status.');
    }
  };

  const handleAddNewAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPatientName.trim() || !doctor) return;
    setError('');

    const todayStr = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
    try {
      const created = await createAuthenticatedAppointment({
        patient_name: newPatientName.trim(),
        patient_uhid: newUhid.trim() || null,
        phone: newContact.trim(),
        age: newAge ? Number(newAge) : null,
        gender: newGender,
        visit_type: newType,
        branch_name: doctor.branches?.[0],
        department: doctor.department,
        doctor_name: doctor.name,
        doctor_staff_id: doctor.staff_id,
        chamber_room: doctor.chamber_room,
        appointment_date: todayStr,
        slot_time: newSlotTime,
        source: 'Reception',
        fee_amount: newType === 'Video Teleconsult' ? doctor.video_fee : doctor.opd_fee,
        payment_status: 'Paid',
        status: 'Waiting',
        notes: newChiefComplaint.trim() || null,
      });
      onSaved(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the appointment.');
      return;
    }

    setShowAddModal(false);
    setNewPatientName('');
    setNewUhid('');
    setNewAge('');
    setNewChiefComplaint('');
    setNewContact('');
  };

  const handleUpdateStatus = async (id: string, status: DoctorAppointment['status']) => {
    try {
      const updated = await updateAppointmentStatus(Number(id), { status: status === 'Scheduled' ? 'Approved' : status });
      onSaved(updated);
      if (selectedAppointment?.id === id) setSelectedAppointment(mapApiToDoctorAppointment(updated));
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update the appointment.');
    }
  };

  const columns: DataTableColumn<DoctorAppointment>[] = [
    {
      key: 'tokenNo',
      header: 'Token',
      sortable: true,
      sortValue: (r) => r.tokenNo,
      render: (r) => (
        <span className="font-extrabold text-[#006a4e]">
          {r.tokenNo}
        </span>
      ),
    },
    {
      key: 'slotTime',
      header: 'Slot Time',
      sortable: true,
      sortValue: (r) => r.slotTime,
      render: (r) => (
        <span className="font-semibold text-slate-800 whitespace-nowrap">
          {r.slotTime}
        </span>
      ),
    },
    {
      key: 'patientName',
      header: 'Patient Name & UHID',
      sortable: true,
      sortValue: (r) => r.patientName,
      render: (r) => (
        <div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedAppointment(r);
            }}
            className="text-slate-900 font-bold hover:text-[#006a4e] hover:underline text-left cursor-pointer whitespace-nowrap block"
          >
            {r.patientName}
          </button>
          <span className="text-[10px] text-slate-500">
            {r.uhid} • {r.age} yrs • {r.gender}
          </span>
        </div>
      ),
    },
    {
      key: 'chiefComplaint',
      header: 'Chief Complaint',
      render: (r) => (
        <span className="text-slate-600 line-clamp-1 max-w-xs block" title={r.chiefComplaint}>
          {r.chiefComplaint}
        </span>
      ),
    },
    {
      key: 'type',
      header: 'Consultation Type',
      sortable: true,
      sortValue: (r) => r.type,
      render: (r) => (
        <span
          className={`px-2 py-0.5 rounded-[3px] text-[11px] font-semibold border whitespace-nowrap ${r.type === 'Emergency Priority'
            ? 'bg-rose-50 text-rose-700 border-rose-200'
            : r.type === 'Video Teleconsult'
              ? 'bg-cyan-50 text-cyan-700 border-cyan-200'
              : 'bg-slate-100 text-slate-700 border-slate-200'
            }`}
        >
          {r.type}
        </span>
      ),
    },
    {
      key: 'feeStatus',
      header: 'Fee & Payment',
      align: 'center',
      render: (r) => {
        const rec = records.find((item) => String(item.id) === r.id);
        const fee = Number(rec?.fee_amount ?? 0);
        const paid = Number(rec?.paid_amount ?? (r.feeStatus === 'Paid' ? fee : 0));
        const badgeCls =
          r.feeStatus === 'Paid'
            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
            : r.feeStatus === 'Partial'
              ? 'bg-cyan-50 text-cyan-700 border-cyan-200'
              : r.feeStatus === 'Free'
                ? 'bg-slate-100 text-slate-600 border-slate-200'
                : 'bg-amber-50 text-amber-700 border-amber-200';
        return (
          <div className="inline-flex flex-col items-center gap-0.5 whitespace-nowrap">
            <span className={`px-1.5 py-0.5 rounded-[3px] border text-[10px] font-bold ${badgeCls}`}>
              {r.feeStatus} {fee > 0 ? `• ৳${(r.feeStatus === 'Partial' ? paid : fee).toLocaleString()}` : ''}
            </span>
            {r.feeStatus === 'Partial' && fee > 0 && (
              <span className="text-[10px] text-slate-500">of ৳{fee.toLocaleString()}</span>
            )}
            {rec?.payment_method && (
              <span className="text-[10px] text-slate-500">
                {rec.payment_method}
                {rec.payment_reference ? ` • ${rec.payment_reference}` : ''}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'present',
      header: 'Present',
      align: 'center',
      sortable: true,
      sortValue: (r) => (isRowPresent(r.id, r.status) ? 0 : 1),
      render: (r) => {
        const present = isRowPresent(r.id, r.status);
        return (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleTogglePresent(r.id, present);
            }}
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border transition-colors cursor-pointer whitespace-nowrap ${
              present
                ? 'bg-emerald-600 text-white border-emerald-700 hover:bg-emerald-700'
                : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200'
            }`}
            title={present ? 'Marked Present (click to mark Not Present)' : 'Not Present (click to mark Present)'}
          >
            {present ? 'Present' : 'Not Present'}
          </button>
        );
      },
    },
    {
      key: 'status',
      header: 'Queue Status',
      align: 'center',
      sortable: true,
      sortValue: (r) => STATUS_PRIORITY[r.status] ?? 99,
      render: (r) => {
        let cls = 'bg-slate-100 text-slate-700 border-slate-200';
        if (r.status === 'In Chamber') cls = 'bg-[#edf6f2] text-[#006a4e] border-[#006a4e]/30 font-bold';
        else if (r.status === 'Waiting') cls = 'bg-amber-50 text-amber-700 border-amber-200 font-semibold';
        else if (r.status === 'Checked In') cls = 'bg-cyan-50 text-cyan-700 border-cyan-200 font-semibold';
        else if (r.status === 'Completed') cls = 'bg-emerald-50 text-emerald-700 border-emerald-200';
        else if (r.status === 'Cancelled') cls = 'bg-rose-50 text-rose-700 border-rose-200';

        return (
          <span className={`px-2 py-0.5 rounded-[3px] text-[11px] border whitespace-nowrap ${cls}`}>
            {r.status}
          </span>
        );
      },
    },
    {
      key: 'actions',
      header: 'Action',
      align: 'right',
      render: (r) => {
        const present = isRowPresent(r.id, r.status);
        const isOpen = openMenu?.id === r.id;
        return (
          <div className="inline-flex justify-end" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              aria-label={`Actions for ${r.patientName}`}
              onClick={(e) => {
                if (isOpen) {
                  setOpenMenu(null);
                  return;
                }
                const rect = e.currentTarget.getBoundingClientRect();
                const openUp = window.innerHeight - rect.bottom < 220;
                setOpenMenu({
                  id: r.id,
                  top: openUp ? rect.top - 4 : rect.bottom + 4,
                  right: Math.max(8, window.innerWidth - rect.right),
                  openUp,
                });
              }}
              className="w-7 h-7 rounded-md bg-transparent hover:bg-slate-100 text-slate-500 hover:text-slate-900 flex items-center justify-center cursor-pointer transition-colors"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {isOpen && openMenu && (
              <div
                style={{
                  position: 'fixed',
                  top: openMenu.top,
                  right: openMenu.right,
                  transform: openMenu.openUp ? 'translateY(-100%)' : undefined,
                }}
                className="z-[9999] w-44 rounded-md border border-slate-200 bg-white py-1 shadow-xl text-left text-xs"
              >
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    handleTogglePresent(r.id, present);
                  }}
                  className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-50 text-slate-700 cursor-pointer"
                >
                  <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{present ? 'Mark Not Present' : 'Mark Present'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onStartConsultation(r);
                  }}
                  className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-50 text-slate-700 cursor-pointer"
                >
                  <Stethoscope className="w-3.5 h-3.5 text-[#0c2e4b]" />
                  <span>Consult</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenPrescription(r);
                  }}
                  className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-50 text-slate-700 cursor-pointer"
                >
                  <Pill className="w-3.5 h-3.5 text-[#006a4e]" />
                  <span>℞ Prescribe</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    setSelectedAppointment(r);
                  }}
                  className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-50 text-slate-700 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-emerald-600" />
                  <span>View Details</span>
                </button>
                <div className="my-1 border-t border-slate-100" />
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    handleQuickStatusChange(r.id, 'Cancelled');
                  }}
                  className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-rose-50 text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Cancel</span>
                </button>
              </div>
            )}
          </div>
        );
      },
    },
  ];

  const toolbarFilters = (
    <>
      <DropdownSelect
        value={typeFilter}
        onChange={(val) => setTypeFilter(val)}
        width="w-40"
        options={[
          { label: 'All Visit Types', value: 'All' },
          { label: 'In-Person OPD', value: 'In-Person OPD' },
          { label: 'Follow-up', value: 'Follow-up' },
          { label: 'Video Teleconsult', value: 'Video Teleconsult' },
          { label: 'Emergency Priority', value: 'Emergency Priority' },
        ]}
      />

      <DropdownSelect
        value={statusFilter}
        onChange={(val) => setStatusFilter(val)}
        width="w-36"
        options={[
          { label: 'All Statuses', value: 'All' },
          { label: 'Present Only', value: 'Present' },
          { label: 'Not Present', value: 'Not Present' },
          { label: 'In Chamber', value: 'In Chamber' },
          { label: 'Waiting', value: 'Waiting' },
          { label: 'Checked In', value: 'Checked In' },
          { label: 'Scheduled', value: 'Scheduled' },
          { label: 'Completed', value: 'Completed' },
        ]}
      />
    </>
  );

  return (
    <div className="space-y-2">
      {error && <p role="alert">{error}</p>}
      {/* 4 Summary Metric Cards matching PatientDirectory format */}
      <SummaryCardGrid>
        <SummaryCard
          title="Total Bookings"
          icon={CalendarCheck}
          iconColor="text-[#006a4e]"
          value={stats.total}
          subtitle="Across all appointment dates"
        />
        <SummaryCard
          title="Inside Chamber"
          icon={Stethoscope}
          iconColor="text-[#006a4e]"
          value={stats.inChamber}
          valueColor="text-[#006a4e]"
          subtitle="Currently in consultation"
        />
        <SummaryCard
          title="Waiting in Hall"
          icon={Clock}
          iconColor="text-amber-600"
          value={stats.waiting}
          valueColor="text-amber-600"
          subtitle="Arrived & ready in queue"
        />
        <SummaryCard
          title="Collected Fee"
          icon={Banknote}
          iconColor="text-emerald-600"
          value={`৳${stats.collectedFee.toLocaleString()}`}
          valueColor="text-emerald-700"
          subtitle={`Pending: ৳${stats.pendingFee.toLocaleString()} • ${stats.paidCount} Paid`}
        />
      </SummaryCardGrid>

      {/* Selected Appointment Quick View Card matching PatientDirectory */}
      {selectedAppointment && (
        <div className="bg-white border border-[#006a4e]/25 rounded-md p-4">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-3">
              <div className="h-10 min-w-[3.25rem] px-2.5 rounded-[3px] bg-[#edf6f2] text-[#006a4e] font-bold text-xs flex items-center justify-center shrink-0 whitespace-nowrap">
                {selectedAppointment.tokenNo}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {selectedAppointment.patientName}
                  </h3>
                  <span className="px-2 py-0.5 rounded-[3px] bg-slate-100 text-slate-700 text-[11px] font-medium">
                    {selectedAppointment.uhid}
                  </span>
                  <span className="px-2 py-0.5 rounded-[3px] bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold">
                    {selectedAppointment.status}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Slot: {selectedAppointment.slotTime} · {selectedAppointment.age} yrs · {selectedAppointment.gender} · {selectedAppointment.type}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <DropdownSelect
                value={selectedAppointment.status}
                onChange={(val) =>
                  handleUpdateStatus(selectedAppointment.id, val as DoctorAppointment['status'])
                }
                options={['In Chamber', 'Waiting', 'Checked In', 'Scheduled', 'Completed']}
                width="w-32"
              />

              <button
                type="button"
                onClick={() => onStartConsultation(selectedAppointment)}
                className="h-8 px-3 rounded-[3px] bg-[#006a4e] hover:bg-[#00523c] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
              >
                <Stethoscope className="w-3.5 h-3.5" />
                <span>Start Consultation</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedAppointment(null)}
                className="w-8 h-8 rounded-[3px] border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-50 flex items-center justify-center cursor-pointer"
                aria-label="Close details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 text-xs">
            <div className="flex items-center gap-2">
              <Phone className="w-3.5 h-3.5 text-[#006a4e] shrink-0" />
              <div>
                <p className="text-[11px] text-slate-400">Contact</p>
                <p className="font-medium text-slate-800">{selectedAppointment.contact}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-[#006a4e] shrink-0" />
              <div>
                <p className="text-[11px] text-slate-400">Scheduled Time</p>
                <p className="font-medium text-slate-800">{selectedAppointment.slotTime}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <FileText className="w-3.5 h-3.5 text-[#006a4e] shrink-0" />
              <div>
                <p className="text-[11px] text-slate-400">Chief Complaint</p>
                <p className="font-medium text-slate-800 truncate max-w-xs">{selectedAppointment.chiefComplaint}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Banknote className="w-3.5 h-3.5 text-[#006a4e] shrink-0" />
              <div>
                <p className="text-[11px] text-slate-400">Fee Status</p>
                <p className="font-semibold text-emerald-700">{selectedAppointment.feeStatus}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CarrierDirect-Style Reusable DataTable matching PatientDirectory */}
      <DataTable<DoctorAppointment>
        data={filteredAppointments}
        columns={columns}
        rowKey={(r) => r.id}
        searchable
        searchPlaceholder="Search patient, UHID, or token..."
        searchFilter={(row, query) =>
          row.patientName.toLowerCase().includes(query) ||
          row.uhid.toLowerCase().includes(query) ||
          row.tokenNo.toLowerCase().includes(query) ||
          row.chiefComplaint.toLowerCase().includes(query)
        }
        toolbarFilters={toolbarFilters}
        headerActions={
          <button
            type="button"
            disabled={!doctor} onClick={() => setShowAddModal(true)}
            className="h-8 px-3 rounded-[3px] bg-[#006a4e] hover:bg-[#00553e] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shadow-2xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Slot</span>
          </button>
        }
        defaultPageSize={30}
        pageSizeOptions={[15, 30, 50, 100]}
        emptyTitle="No matching appointments found"
        emptyDescription="Try clearing the search query or selecting a different status filter."
        onRowClick={(r) => setSelectedAppointment(r)}
        showSerial={true}
      />

      {/* Add Appointment Slot Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-md border border-slate-200 shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center gap-2">
                <CalendarCheck className="w-4 h-4 text-[#006a4e]" />
                <h3 className="text-xs font-bold text-slate-800">
                  Book Walk-in / Urgent Chamber Slot
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddNewAppointment} className="p-4 space-y-3 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Patient Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newPatientName}
                  onChange={(e) => setNewPatientName(e.target.value)}
                  placeholder="e.g. Al-Amin Sikder"
                  className="w-full h-8 px-2.5 rounded-[3px] border border-slate-300 text-slate-800 focus:outline-hidden focus:border-[#006a4e]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Existing UHID (Optional)
                  </label>
                  <input
                    type="text"
                    value={newUhid}
                    onChange={(e) => setNewUhid(e.target.value)}
                    placeholder="UHID-2024-XXXX"
                    className="w-full h-8 px-2.5 rounded-[3px] border border-slate-300 text-slate-800 focus:outline-hidden focus:border-[#006a4e]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Contact Phone
                  </label>
                  <input
                    type="text"
                    required minLength={6} value={newContact}
                    onChange={(e) => setNewContact(e.target.value)}
                    placeholder="+880 17XX-XXXXXX"
                    className="w-full h-8 px-2.5 rounded-[3px] border border-slate-300 text-slate-800 focus:outline-hidden focus:border-[#006a4e]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Age</label>
                  <input
                    type="number"
                    value={newAge}
                    onChange={(e) => setNewAge(e.target.value)}
                    placeholder="45"
                    className="w-full h-8 px-2.5 rounded-[3px] border border-slate-300 text-slate-800 focus:outline-hidden focus:border-[#006a4e]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Gender</label>
                  <DropdownSelect
                    value={newGender}
                    onChange={(val) => setNewGender(val as any)}
                    options={['Male', 'Female', 'Other']}
                    width="w-full"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Slot Time</label>
                  <input
                    type="text"
                    value={newSlotTime}
                    onChange={(e) => setNewSlotTime(e.target.value)}
                    className="w-full h-8 px-2.5 rounded-[3px] border border-slate-300 text-slate-800 focus:outline-hidden focus:border-[#006a4e]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Consultation Type
                </label>
                <DropdownSelect
                  value={newType}
                  onChange={(val) => setNewType(val as any)}
                  options={['In-Person OPD', 'Follow-up', 'Video Teleconsult', 'Emergency Priority']}
                  width="w-full"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Chief Complaint
                </label>
                <textarea
                  rows={2}
                  value={newChiefComplaint}
                  onChange={(e) => setNewChiefComplaint(e.target.value)}
                  placeholder="Primary clinical symptom or reason for visit..."
                  className="w-full p-2.5 rounded-[3px] border border-slate-300 text-slate-800 focus:outline-hidden focus:border-[#006a4e]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="h-8 px-3 rounded-[3px] border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-8 px-4 rounded-[3px] bg-[#006a4e] hover:bg-[#00523c] text-white font-semibold cursor-pointer transition-colors shadow-2xs"
                >
                  Book Slot
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
