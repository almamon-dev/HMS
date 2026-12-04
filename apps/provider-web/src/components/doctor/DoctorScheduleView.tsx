import {
  Calendar,
  CheckCircle2,
  Clock,
  Pencil,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import {
  DoctorScheduleRecord,
  createDoctorSchedule,
  deleteDoctorSchedule,
  fetchDoctorSchedules,
  updateDoctorSchedule,
} from '../../services/doctorApi';
import { DataTable, DataTableColumn } from '../common/DataTable';
import { DropdownSelect } from '../common/DropdownSelect';
import { Input } from '../common/Input';
import { SummaryCard, SummaryCardGrid } from '../common/SummaryCard';

export const DoctorScheduleView: React.FC = () => {
  const [schedules, setSchedules] = useState<DoctorScheduleRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  // Slot Form
  const [day, setDay] = useState('Monday');
  const [branch, setBranch] = useState('Dhanmondi Main');
  const [room, setRoom] = useState('Room 302, Level 3');
  const [session, setSession] = useState('Evening Chamber');
  const [timeRange, setTimeRange] = useState('05:00 PM - 09:00 PM');
  const [slotDuration, setSlotDuration] = useState('10');
  const [maxPatients, setMaxPatients] = useState('20');

  const loadSchedules = () => {
    setLoading(true);
    fetchDoctorSchedules()
      .then((rows) => {
        setSchedules(rows);
        setErrorMsg('');
      })
      .catch((err) => {
        setErrorMsg(err instanceof Error ? err.message : 'Could not load chamber schedules.');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadSchedules();
  }, []);

  // 4 Superadmin-Styled KPI Cards
  const stats = useMemo(() => {
    const totalSlots = schedules.length;
    const activeSlots = schedules.filter((s) => s.status === 'Active').length;
    const totalCapacity = schedules.reduce((acc, s) => acc + s.max_patients, 0);
    const totalBooked = schedules.reduce((acc, s) => acc + (s.booked_count ?? 0), 0);
    return { totalSlots, activeSlots, totalCapacity, totalBooked };
  }, [schedules]);

  const filteredSchedules = useMemo(() => {
    return schedules.filter((slot) => {
      const matchesStatus = statusFilter === 'All' || slot.status === statusFilter;
      return matchesStatus;
    });
  }, [schedules, statusFilter]);

  const handleToggleStatus = async (slot: DoctorScheduleRecord) => {
    const nextStatus = slot.status === 'Active' ? 'On Leave' : 'Active';
    try {
      const updated = await updateDoctorSchedule(slot.id, { status: nextStatus });
      setSchedules((prev) =>
        prev.map((s) => (s.id === slot.id ? { ...s, ...updated } : s)),
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update schedule status.');
    }
  };

  const handleDeleteSlot = async (id: number) => {
    try {
      await deleteDoctorSchedule(id);
      setSchedules((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete schedule slot.');
    }
  };

  const openCreateModal = () => {
    setEditingId(null);
    setDay('Monday');
    setBranch('Dhanmondi Main');
    setRoom('Room 302, Level 3');
    setSession('Evening Chamber');
    setTimeRange('05:00 PM - 09:00 PM');
    setSlotDuration('10');
    setMaxPatients('20');
    setShowAddModal(true);
  };

  const openEditModal = (slot: DoctorScheduleRecord) => {
    setEditingId(slot.id);
    setDay(slot.day_of_week);
    setBranch(slot.branch);
    setRoom(slot.room || '');
    setSession(slot.session);
    setTimeRange(slot.time_range);
    setSlotDuration(String(slot.slot_duration_minutes || 10));
    setMaxPatients(String(slot.max_patients || 20));
    setShowAddModal(true);
  };

  const handleCreateSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setErrorMsg('');
    const payload = {
      day_of_week: day,
      session,
      branch,
      room,
      time_range: timeRange,
      slot_duration_minutes: Number(slotDuration) || 10,
      max_patients: Number(maxPatients) || 20,
    };
    try {
      if (editingId !== null) {
        const updated = await updateDoctorSchedule(editingId, payload);
        setSchedules((prev) =>
          prev.map((s) => (s.id === editingId ? { ...s, ...updated } : s)),
        );
      } else {
        const created = await createDoctorSchedule(payload);
        setSchedules((prev) => [...prev, created]);
      }
      setShowAddModal(false);
      setEditingId(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save schedule slot.');
    } finally {
      setSaving(false);
    }
  };

  const columns: DataTableColumn<DoctorScheduleRecord>[] = [
    {
      key: 'day',
      header: 'Day & Session',
      sortable: true,
      sortValue: (r) => r.day_of_week,
      render: (r) => (
        <div>
          <div className="font-extrabold text-slate-900 leading-tight">{r.day_of_week}</div>
          <div className="text-[11px] font-semibold text-[#006a4e]">{r.session}</div>
        </div>
      ),
    },
    {
      key: 'branch',
      header: 'Hospital Branch Campus',
      sortable: true,
      sortValue: (r) => r.branch,
      render: (r) => (
        <span className="font-semibold text-slate-800">
          {r.branch}
        </span>
      ),
    },
    {
      key: 'room',
      header: 'Chamber Room',
      render: (r) => (
        <span className="text-slate-600 whitespace-nowrap">
          {r.room || '—'}
        </span>
      ),
    },
    {
      key: 'timeRange',
      header: 'Duty Hours',
      sortable: true,
      sortValue: (r) => r.time_range,
      render: (r) => (
        <div>
          <div className="font-bold text-slate-800 whitespace-nowrap">{r.time_range}</div>
          {r.generated_slots && r.generated_slots.length > 0 && (
            <div className="text-[10px] text-slate-500">
              {r.generated_slots.length} booking slots
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'slotDuration',
      header: 'Slot Duration',
      render: (r) => (
        <span className="text-slate-500 whitespace-nowrap">
          {r.slot_duration_minutes} mins
        </span>
      ),
    },
    {
      key: 'bookedCount',
      header: 'Patient Load / Capacity',
      sortable: true,
      sortValue: (r) => r.booked_count ?? 0,
      render: (r) => (
        <div className="whitespace-nowrap">
          <span className="font-extrabold text-slate-900">{r.booked_count ?? 0}</span>
          <span className="text-slate-400"> / {r.max_patients} patients</span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (r) => r.status,
      render: (r) => (
        <span
          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap ${r.status === 'Active'
            ? 'bg-emerald-100 text-emerald-800'
            : 'bg-rose-100 text-rose-800'
            }`}
        >
          {r.status}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Action',
      align: 'right',
      render: (r) => (
        <div className="flex items-center justify-end gap-1.5 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => openEditModal(r)}
            title="Edit slot & duration"
            className="p-1 rounded text-slate-500 hover:text-[#006a4e] hover:bg-emerald-50 transition-colors cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => handleToggleStatus(r)}
            className={`px-2.5 py-0.5 rounded text-[11px] font-semibold transition-colors cursor-pointer ${r.status === 'Active'
              ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
              : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
              }`}
          >
            {r.status === 'Active' ? 'Mark Leave' : 'Mark Active'}
          </button>
          <button
            type="button"
            onClick={() => handleDeleteSlot(r.id)}
            title="Delete slot"
            className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const toolbarFilters = (
    <DropdownSelect
      value={statusFilter}
      onChange={(val) => setStatusFilter(val)}
      width="w-40"
      options={[
        { label: 'All Statuses', value: 'All' },
        { label: 'Active', value: 'Active' },
        { label: 'Full', value: 'Full' },
        { label: 'On Leave', value: 'On Leave' },
      ]}
    />
  );

  const toolbarActions = (
    <button
      type="button"
      onClick={openCreateModal}
      className="h-8 px-3 rounded-[3px] bg-[#006a4e] hover:bg-[#00553e] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 shadow-xs"
    >
      <Plus className="w-3.5 h-3.5" />
      <span>Add Chamber Slot</span>
    </button>
  );

  return (
    <div className="space-y-2">
      {/* 4 Summary Metric Cards matching Appointment format */}
      <SummaryCardGrid>
        <SummaryCard
          title="Weekly Chamber Slots"
          icon={Calendar}
          iconColor="text-[#006a4e]"
          value={`${stats.totalSlots} Slots`}
          subtitle="Across Dhanmondi & Uttara"
        />
        <SummaryCard
          title="Active Sessions"
          icon={CheckCircle2}
          iconColor="text-emerald-600"
          value={`${stats.activeSlots} Available`}
          valueColor="text-emerald-700"
          subtitle="Open for patient booking"
        />
        <SummaryCard
          title="Total Patient Capacity"
          icon={Users}
          iconColor="text-cyan-600"
          value={`${stats.totalCapacity} Slots`}
          valueColor="text-cyan-700"
          subtitle="Maximum weekly patient capacity"
        />
        <SummaryCard
          title="Current Bookings"
          icon={Clock}
          iconColor="text-amber-600"
          value={`${stats.totalBooked} Booked`}
          valueColor="text-amber-700"
          subtitle="Reserved consultation tokens"
        />
      </SummaryCardGrid>

      {/* Appointment-Styled Enterprise DataTable */}
      {errorMsg && (
        <div className="px-3 py-2 rounded bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
          {errorMsg}
        </div>
      )}
      <DataTable<DoctorScheduleRecord>
        data={filteredSchedules}
        columns={columns}
        keyExtractor={(item) => String(item.id)}
        searchPlaceholder="Search by day, branch, session or room..."
        searchFilter={(item, query) =>
          item.day_of_week.toLowerCase().includes(query.toLowerCase()) ||
          item.branch.toLowerCase().includes(query.toLowerCase()) ||
          item.session.toLowerCase().includes(query.toLowerCase()) ||
          (item.room ?? '').toLowerCase().includes(query.toLowerCase())
        }
        filters={toolbarFilters}
        actionButton={toolbarActions}
        emptyMessage={loading ? 'Loading chamber schedules...' : 'No timetable slots found. Click "Add Chamber Slot" to define your schedule.'}
        showSerial={true}
      />

      {/* Add Slot Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md overflow-visible animate-in fade-in duration-150">
            <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 rounded-t-xl flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                {editingId !== null ? 'Edit Doctor Chamber Slot' : 'Add Doctor Chamber Timetable Slot'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSlot} className="p-5 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <DropdownSelect
                  label="Day of Week"
                  width="w-full"
                  size="lg"
                  value={day}
                  onChange={setDay}
                  options={[
                    'Saturday',
                    'Sunday',
                    'Monday',
                    'Tuesday',
                    'Wednesday',
                    'Thursday',
                    'Friday',
                  ]}
                />
                <DropdownSelect
                  label="Chamber Session"
                  width="w-full"
                  size="lg"
                  value={session}
                  onChange={setSession}
                  options={[
                    'Morning Chamber',
                    'Afternoon OPD',
                    'Evening Chamber',
                    'Teleconsultation',
                  ]}
                />
              </div>

              <DropdownSelect
                label="Hospital Branch Campus"
                width="w-full"
                size="lg"
                value={branch}
                onChange={setBranch}
                options={[
                  'Dhanmondi Main',
                  'Uttara Branch',
                  'Mirpur Branch',
                ]}
              />

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Chamber Room No."
                  type="text"
                  value={room}
                  onChange={(e) => setRoom(e.target.value)}
                  placeholder="Room 302, Level 3"
                />
                <Input
                  label="Max Patient Quota"
                  type="number"
                  min={1}
                  value={maxPatients}
                  onChange={(e) => setMaxPatients(e.target.value)}
                  placeholder="20"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Time Range *"
                  type="text"
                  required
                  value={timeRange}
                  onChange={(e) => setTimeRange(e.target.value)}
                  placeholder="05:00 PM - 09:00 PM"
                />
                <DropdownSelect
                  label="Slot Duration"
                  width="w-full"
                  size="lg"
                  value={slotDuration}
                  onChange={setSlotDuration}
                  options={[
                    { label: '10 mins (Default)', value: '10' },
                    { label: '15 mins', value: '15' },
                    { label: '20 mins', value: '20' },
                    { label: '30 mins', value: '30' },
                    { label: '45 mins', value: '45' },
                    { label: '60 mins', value: '60' },
                  ]}
                />
              </div>

              <div className="pt-2 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3.5 py-1.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 rounded-md bg-[#006a4e] hover:bg-[#00553e] disabled:opacity-60 text-white text-xs font-bold cursor-pointer shadow-xs"
                >
                  {saving ? 'Saving...' : 'Save Schedule Slot'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
