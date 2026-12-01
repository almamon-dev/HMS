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
  const [statusFilter, setStatusFilter] = useState(reviewOnly ? 'Pending' : 'All');
  const [showAddModal, setShowAddModal] = useState(false);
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
        opd_fee: Number(opdFee) || 1200,
        video_fee: Number(videoFee) || 1000,
        status: 'Active',
        create_account: true,
      });
      setDoctors((prev) => [created, ...prev]);
      setShowAddModal(false);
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
    <div className="space-y-4">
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

      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200">
        <div>
          <h3 className="text-sm font-bold text-[#0c2e4b] flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-[#006a4e]" />
            {reviewOnly ? 'Doctor applications' : 'Doctor Directory & Portal Login Accounts'}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Verify a pending application to activate portal access and publish the doctor in the public directory.
          </p>
        </div>

        {!reviewOnly && <button
          type="button"
          onClick={() => {
            setErrorMsg('');
            setShowAddModal(true);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#006a4e] hover:bg-[#00553e] text-white text-xs font-bold transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Doctor &amp; Account
        </button>}
      </div>

      <DataTable
        data={filteredDoctors}
        columns={columns}
        rowKey={(r) => String(r.id)}
        searchPlaceholder="Search doctor name, ID, email, department..."
        emptyMessage={loading ? 'Loading dynamic doctors...' : 'No doctors found.'}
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

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <form
            onSubmit={handleCreate}
            className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden"
          >
            <div className="bg-[#0c2e4b] text-white px-5 py-3.5 flex items-center justify-between">
              <h4 className="text-sm font-bold">Create Doctor Profile &amp; Login Account</h4>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-white/70 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-xs">
              {errorMsg && (
                <div className="p-2.5 rounded bg-rose-50 border border-rose-200 text-rose-700 font-semibold">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Dr. Tasnim Ara"
                    className="w-full h-9 px-3 rounded border border-slate-200 focus:outline-hidden focus:border-[#006a4e]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Designation</label>
                  <select
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    className="w-full h-9 px-2.5 rounded border border-slate-200 bg-white"
                  >
                    {DESIGNATIONS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Department *</label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full h-9 px-2.5 rounded border border-slate-200 bg-white"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Chamber Room</label>
                  <input
                    type="text"
                    value={chamberRoom}
                    onChange={(e) => setChamberRoom(e.target.value)}
                    className="w-full h-9 px-3 rounded border border-slate-200"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Qualification / Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Consultant, Cardiology (MBBS, FCPS)"
                  className="w-full h-9 px-3 rounded border border-slate-200"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-slate-100">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Doctor Login Email *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="doctor.name@hospital.local"
                    className="w-full h-9 px-3 rounded border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Initial Password *</label>
                  <input
                    type="password"
                    autoComplete="new-password"
                    minLength={6}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full h-9 px-3 rounded border border-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phone</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-9 px-3 rounded border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">OPD Fee (৳)</label>
                  <input
                    type="number"
                    value={opdFee}
                    onChange={(e) => setOpdFee(e.target.value)}
                    className="w-full h-9 px-3 rounded border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Video Fee (৳)</label>
                  <input
                    type="number"
                    value={videoFee}
                    onChange={(e) => setVideoFee(e.target.value)}
                    className="w-full h-9 px-3 rounded border border-slate-200"
                  />
                </div>
              </div>
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-3.5 py-1.5 rounded border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-1.5 rounded bg-[#006a4e] hover:bg-[#00553e] text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Creating...' : 'Create Doctor & Account'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

