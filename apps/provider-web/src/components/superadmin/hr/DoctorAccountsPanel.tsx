import { SummaryCard } from '../../common/SummaryCard';
import { Input } from '../../common/Input';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  KeyRound,
  Plus,
  Stethoscope,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { DataTable, DataTableColumn } from '../../common/DataTable';
import { DropdownSelect } from '../../common/DropdownSelect';
import {
  DoctorRecord,
  createDoctorWithAccount,
  deleteDoctor,
  fetchDoctors,
  rejectDoctor,
  updateDoctor,
  verifyDoctor,
  downloadDoctorDocument,
} from '../../../services/doctorApi';

const DEPARTMENTS = [
  'Cardiology',
  'Neurology',
  'Medicine',
  'Orthopedics',
  'Gynecology',
  'Pediatrics',
  'Dermatology',
  'ENT & Head-Neck',
];

const DESIGNATIONS = [
  'Professor',
  'Associate Professor',
  'Assistant Professor',
  'Senior Consultant',
  'Consultant',
];

export const DoctorAccountsPanel: React.FC<{ reviewOnly?: boolean }> = ({ reviewOnly = false }) => {
  const [doctors, setDoctors] = useState<DoctorRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [deptFilter, setDeptFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [showAddForm, setShowAddForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  // New Doctor + Account form
  const [name, setName] = useState('');
  const [designation, setDesignation] = useState('Consultant');
  const [department, setDepartment] = useState('Cardiology');
  const [title, setTitle] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('+88017');
  const [chamberRoom, setChamberRoom] = useState('Chamber 305 (3rd Floor)');
  const [opdFee, setOpdFee] = useState('1200');
  const [videoFee, setVideoFee] = useState('1000');

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const loadDoctors = () => {
    setLoading(true);
    fetchDoctors()
      .then((res) => {
        setDoctors(res.doctors || []);
      })
      .catch((err) => {
        notify(err instanceof Error ? err.message : 'Could not load doctor accounts.');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDoctors();
  }, []);

  const pendingCount = useMemo(
    () => doctors.filter((d) => d.verification_status === 'Pending').length,
    [doctors],
  );

  const filteredDoctors = useMemo(() => {
    return doctors.filter((d) => {
      const matchDept = deptFilter === 'All' || d.department === deptFilter;
      const matchStatus =
        statusFilter === 'All' ||
        d.status === statusFilter ||
        d.verification_status === statusFilter;
      return matchDept && matchStatus;
    });
  }, [doctors, deptFilter, statusFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      setErrorMsg('Doctor name and login email are required.');
      return;
    }
    setErrorMsg('');
    setSubmitting(true);
    try {
      const created = await createDoctorWithAccount({
        name: name.trim(),
        designation,
        department,
        title: title.trim() || `${designation}, ${department}`,
        email: email.trim(),
        password,
        phone: phone.trim(),
        chamber_room: chamberRoom.trim(),
        branches: ['Dhanmondi Main', 'Uttara Branch'],
        days: ['Saturday', 'Monday', 'Wednesday'],
        opd_fee: Number(opdFee || '1200'),
        video_fee: Number(videoFee || '1000'),
        status: 'Active',
        create_account: true,
      });
      setDoctors((prev) => [created, ...prev]);
      setShowAddForm(false);
      setName('');
      setTitle('');
      setEmail('');
      setPassword('');
      notify(`Doctor "${created.name}" and login account (${created.email}) created!`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create doctor.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (doc: DoctorRecord) => {
    const nextStatus = doc.status === 'Active' ? 'On Leave' : 'Active';
    try {
      const updated = await updateDoctor(doc.id, { status: nextStatus });
      setDoctors((prev) => prev.map((d) => (d.id === doc.id ? updated : d)));
      notify(`${doc.name} marked as ${nextStatus}.`);
    } catch {
      // ignore
    }
  };

  const handleVerify = async (doc: DoctorRecord) => {
    try {
      const updated = await verifyDoctor(doc.id);
      setDoctors((prev) => prev.map((d) => (d.id === doc.id ? updated : d)));
      notify(`${doc.name} verified! Doctor Portal login is now active.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save the review.');
    }
  };

  const handleReject = async (doc: DoctorRecord) => {
    try {
      const updated = await rejectDoctor(doc.id, 'Rejected by Admin review.');
      setDoctors((prev) => prev.map((d) => (d.id === doc.id ? updated : d)));
      notify(`${doc.name} application rejected.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save the review.');
    }
  };

  const handleDelete = async (doc: DoctorRecord) => {
    try {
      await deleteDoctor(doc.id);
      setDoctors((prev) => prev.filter((d) => d.id !== doc.id));
      notify(`${doc.name} removed from active directory.`);
    } catch {
      // ignore
    }
  };

  const columns: DataTableColumn<DoctorRecord>[] = [
    {
      key: 'staff_id',
      header: 'Doctor ID',
      sortable: true,
      sortValue: (r) => r.staff_id,
      render: (r) => (
        <span className="font-mono text-xs font-bold text-[#0c2e4b]">
          {r.staff_id}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Doctor & Qualification',
      sortable: true,
      sortValue: (r) => r.name,
      render: (r) => (
        <div>
          <p className="font-bold text-slate-900">{r.name}</p>
          <p className="text-[11px] text-slate-500 truncate max-w-xs">{r.title}</p>
          {r.bmdc_number && <div className="mt-1 text-xs text-slate-600">
            <p>BMDC: {r.bmdc_number}</p>
            <p>{r.qualification} · {r.institution} ({r.graduation_year})</p>
            <p>{r.experience_years} years of experience</p>
            <p>{r.phone}</p>
            {Boolean(r.has_documents) && <div className="flex flex-wrap gap-2">
              {(['bmdc_certificate', 'degree_certificate'] as const).map(kind =>
                <button key={kind} type="button" className="text-[#006a4e] underline" onClick={() =>
                  downloadDoctorDocument(r.id, kind).catch(err => notify(err.message))
                }>{kind === 'bmdc_certificate' ? 'BMDC certificate' : 'Degree certificate'}</button>)}
            </div>}
          </div>}
        </div>
      ),
    },
    {
      key: 'department',
      header: 'Department',
      sortable: true,
      sortValue: (r) => r.department,
      render: (r) => (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-teal-50 text-[#006a4e] text-xs font-semibold">
          <Stethoscope className="w-3 h-3" />
          {r.department}
        </span>
      ),
    },
    {
      key: 'email',
      header: 'Doctor Account',
      render: (r) => (
        <div className="text-xs">
          <p className="font-medium text-slate-800">{r.user?.email || r.email || '—'}</p>
          <span
            className={`inline-flex items-center gap-1 text-[10px] font-bold ${
              r.user_id ? 'text-emerald-700' : 'text-amber-600'
            }`}
          >
            <KeyRound className="w-3 h-3" />
            {r.user_id ? 'Portal Account Linked' : 'Profile Only'}
          </span>
        </div>
      ),
    },
    {
      key: 'chamber_room',
      header: 'Chamber & Fees',
      render: (r) => (
        <div className="text-xs text-slate-700">
          <p className="font-medium">{r.chamber_room}</p>
          <p className="text-[11px] text-slate-500">
            OPD: ৳{r.opd_fee} • Video: ৳{r.video_fee}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Verification & Status',
      align: 'center',
      render: (r) => {
        if (r.verification_status === 'Pending') {
          return (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border bg-amber-50 text-amber-700 border-amber-300">
              <Clock className="w-3 h-3" />
              Pending Verification
            </span>
          );
        }
        if (r.verification_status === 'Rejected') {
          return (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border bg-rose-50 text-rose-700 border-rose-200">
              Rejected
            </span>
          );
        }
        if (reviewOnly) return <span>{r.status}</span>;
        return (
          <button
            type="button"
            onClick={() => handleToggleStatus(r)}
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border cursor-pointer ${
              r.status === 'Active'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-amber-50 text-amber-700 border-amber-200'
            }`}
            title="Verified — Click to toggle Active / On Leave"
          >
            {r.status}
          </button>
        );
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (r) => (
        <div className="inline-flex items-center justify-end gap-1">
          {r.verification_status === 'Pending' && (
            <>
              <button
                type="button"
                onClick={() => handleVerify(r)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#006a4e] hover:bg-[#00553e] text-white text-[11px] font-bold transition cursor-pointer"
                title="Verify & Activate Doctor Account"
              >
                <Check className="w-3.5 h-3.5" />
                Verify
              </button>
              <button
                type="button"
                onClick={() => handleReject(r)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold transition cursor-pointer"
                title="Reject Doctor Application"
              >
                <X className="w-3.5 h-3.5" />
                Reject
              </button>
            </>
          )}
          {!reviewOnly && <button
            type="button"
            onClick={() => handleDelete(r)}
            className="p-1.5 rounded text-rose-600 hover:bg-rose-50 transition cursor-pointer"
            title="Remove Doctor"
          >
            <Trash2 className="w-4 h-4" />
          </button>}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <SummaryCard title="Total Doctors" icon={Stethoscope} value={loading ? '—' : doctors.length} />
        <SummaryCard title="Active Doctors" icon={UserCheck} value={loading ? '—' : doctors.filter(d => d.status === 'Active').length} />
        <SummaryCard title="Pending Verification" icon={Clock} iconColor="text-amber-600" value={loading ? '—' : pendingCount} />
        <SummaryCard title="Rejected Applications" icon={X} iconColor="text-rose-600" value={loading ? '—' : doctors.filter(d => d.verification_status === 'Rejected').length} />
      </div>

      {toast && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#edf6f2] border border-[#006a4e]/30 text-[#006a4e] text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {pendingCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              {pendingCount} new doctor account{pendingCount > 1 ? 's' : ''} waiting for Admin verification.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setStatusFilter('Pending')}
            className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold cursor-pointer"
          >
            Review Pending
          </button>
        </div>
      )}

      {showAddForm && !reviewOnly && (
        <form id="add-doctor-form" onSubmit={handleCreate} className="space-y-3.5 rounded-md border border-slate-200/90 bg-white p-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <div className="flex items-center gap-2">
              <span className="grid size-7 place-items-center rounded-[3px] bg-[#edf6f2] text-[#006a4e]"><Stethoscope size={16} /></span>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Register New Doctor</h3>
                <p className="text-[11px] text-slate-500">Creates an active portal account and adds the doctor to the public directory.</p>
              </div>
            </div>
            <button type="button" disabled={submitting} aria-label="Close doctor form" onClick={() => setShowAddForm(false)} className="p-1.5 text-slate-500"><X size={16} /></button>
          </div>
          {errorMsg && <p role="alert" className="text-xs text-rose-700">{errorMsg}</p>}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Input label="Full Name *" required minLength={3} value={name} onChange={e => setName(e.target.value)} />
            <DropdownSelect native size="md" width="w-full" label="Department *" value={department} onChange={setDepartment} options={DEPARTMENTS} />
            <DropdownSelect native size="md" width="w-full" label="Designation" value={designation} onChange={setDesignation} options={DESIGNATIONS} />
            <Input label="Qualification / Title" value={title} onChange={e => setTitle(e.target.value)} />
            <Input label="Login Email *" type="email" required value={email} onChange={e => setEmail(e.target.value)} />
            <Input label="Initial Password *" type="password" required minLength={6} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} />
            <Input label="Phone" type="tel" value={phone} onChange={e => setPhone(e.target.value)} />
            <Input label="Chamber Room" value={chamberRoom} onChange={e => setChamberRoom(e.target.value)} />
            <Input label="OPD Fee (৳)" type="number" min={0} step="0.01" value={opdFee} onChange={e => setOpdFee(e.target.value)} />
            <Input label="Video Fee (৳)" type="number" min={0} step="0.01" value={videoFee} onChange={e => setVideoFee(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" disabled={submitting} onClick={() => setShowAddForm(false)} className="h-9 rounded-[3px] border border-slate-200 px-3 text-xs">Cancel</button>
            <button type="submit" disabled={submitting} className="h-9 rounded-[3px] bg-[#006a4e] px-4 text-xs font-semibold text-white disabled:opacity-60">
              {submitting ? 'Saving…' : 'Save Doctor Record'}
            </button>
          </div>
        </form>
      )}

      <DataTable
        data={filteredDoctors}
        columns={columns}
        rowKey={(r) => String(r.id)}
        searchPlaceholder="Search doctor name, ID, email, department..."
        emptyMessage={loading ? 'Loading dynamic doctors...' : 'No doctors found.'}
        headerActions={!reviewOnly && (
          <button type="button" aria-controls="add-doctor-form" aria-expanded={showAddForm} disabled={submitting}
            onClick={() => { setErrorMsg(''); setShowAddForm(open => !open); }}
            className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-[3px] bg-[#006a4e] px-3 text-xs font-semibold text-white hover:bg-[#00553e]">
            <Plus size={14} /> Add Doctor
          </button>
        )}
        toolbarFilters={
          <>
            <DropdownSelect
              value={deptFilter}
              onChange={setDeptFilter}
              width="w-44"
              options={[
                { label: 'All Departments', value: 'All' },
                ...DEPARTMENTS.map((d) => ({ label: d, value: d })),
              ]}
            />
            <DropdownSelect
              value={statusFilter}
              onChange={setStatusFilter}
              width="w-36"
              options={[
                { label: 'All Status', value: 'All' },
                { label: 'Pending Verification', value: 'Pending' },
                { label: 'Active', value: 'Active' },
                { label: 'On Leave', value: 'On Leave' },
                { label: 'Rejected', value: 'Rejected' },
              ]}
            />
          </>
        }
      />


    </div>
  );
};

