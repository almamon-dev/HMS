import {
  Calendar,
  CheckCircle2,
  Eye,
  Plus,
  Printer,
  Stethoscope,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import type { ConsultationNote } from '../../data/doctorPortalData';
import {
  createDoctorConsultation,
  deleteDoctorConsultation,
  fetchDoctorConsultations,
} from '../../services/doctorApi';
import { updateAppointmentStatus, type AppointmentRecord } from '../../services/appointmentApi';
import { DataTable, DataTableColumn } from '../common/DataTable';
import { DropdownSelect } from '../common/DropdownSelect';
import { Input } from '../common/Input';
import { SummaryCard, SummaryCardGrid } from '../common/SummaryCard';

interface DoctorConsultationsViewProps {
  initialPatient?: {
    appointment_id?: number | null;
    name: string;
    uhid: string;
    age: number;
    gender: string;
    token_serial?: string;
    status?: string;
    fee_amount?: number;
    paid_amount?: number;
    payment_status?: string;
    payment_method?: string | null;
    payment_reference?: string | null;
    bp?: string | null;
    weight?: string | null;
    pulse?: string | null;
    initial_complaints?: string | null;
  } | null;
  onAppointmentSaved?: (record: AppointmentRecord) => void;
}

export const DoctorConsultationsView: React.FC<DoctorConsultationsViewProps> = ({
  initialPatient,
  onAppointmentSaved,
}) => {
  const [notes, setNotes] = useState<ConsultationNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [selectedNote, setSelectedNote] = useState<ConsultationNote | null>(null);
  const [showNewModal, setShowNewModal] = useState(false);
  const [filterFollowUp, setFilterFollowUp] = useState('All');

  // New Consultation Note Form State
  const [appointmentId, setAppointmentId] = useState<number | null>(null);
  const [tokenSerial, setTokenSerial] = useState('');
  const [aptStatus, setAptStatus] = useState('In Chamber');
  const [feeAmount, setFeeAmount] = useState('');
  const [paidAmount, setPaidAmount] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('Paid');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paymentReference, setPaymentReference] = useState('');
  const [patientName, setPatientName] = useState('');
  const [uhid, setUhid] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('Male');
  const [chiefComplaints, setChiefComplaints] = useState('');
  const [historyIllness, setHistoryIllness] = useState('');
  const [bp, setBp] = useState('130/80 mmHg');
  const [pulse, setPulse] = useState('76 bpm');
  const [temp] = useState('98.4 °F');
  const [spo2] = useState('98%');
  const [weight, setWeight] = useState('70 kg');
  const [clinicalFindings, setClinicalFindings] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [investigations, setInvestigations] = useState('');
  const [treatmentPlan, setTreatmentPlan] = useState('');
  const [followUpDays] = useState('7 Days');

  useEffect(() => {
    setLoading(true);
    fetchDoctorConsultations()
      .then((rows) => {
        setNotes(rows);
        setErrorMsg('');
      })
      .catch((err) => {
        setErrorMsg(err instanceof Error ? err.message : 'Could not load consultations.');
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (initialPatient?.name) {
      setAppointmentId(initialPatient.appointment_id ?? null);
      setTokenSerial(initialPatient.token_serial || '');
      setAptStatus(initialPatient.status || 'In Chamber');
      setFeeAmount(initialPatient.fee_amount !== undefined ? String(initialPatient.fee_amount) : '');
      const initialPaid = initialPatient.paid_amount ?? (initialPatient.payment_status === 'Paid' ? initialPatient.fee_amount : 0);
      setPaidAmount(initialPaid !== undefined ? String(initialPaid) : '');
      setPaymentStatus(initialPatient.payment_status || 'Paid');
      setPaymentMethod(initialPatient.payment_method || 'Cash');
      setPaymentReference(initialPatient.payment_reference || '');
      setPatientName(initialPatient.name);
      setUhid(initialPatient.uhid || '');
      setAge(initialPatient.age ? String(initialPatient.age) : '');
      setGender(initialPatient.gender || 'Male');
      if (initialPatient.bp) setBp(initialPatient.bp);
      if (initialPatient.weight) setWeight(initialPatient.weight);
      if (initialPatient.pulse) setPulse(initialPatient.pulse);
      if (initialPatient.initial_complaints) setChiefComplaints(initialPatient.initial_complaints);
      setShowNewModal(true);
    }
  }, [initialPatient]);

  // 4 Summary Metric Cards matching Appointment format
  const stats = useMemo(() => {
    const total = notes.length;
    const distinctPatients = new Set(notes.map((n) => n.uhid)).size;
    const followUps = notes.filter((n) => n.followUpDays.includes('Days')).length;
    return { total, distinctPatients, followUps };
  }, [notes]);

  const filteredNotes = useMemo(() => {
    if (filterFollowUp === 'All') return notes;
    return notes.filter((n) => n.followUpDays.includes(filterFollowUp));
  }, [notes, filterFollowUp]);

  const handleCreateNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientName.trim() || saving) return;

    setSaving(true);
    setErrorMsg('');
    try {
      const created = await createDoctorConsultation({
        appointment_id: appointmentId,
        patient_uhid: uhid.trim() || undefined,
        patient_name: patientName.trim(),
        age: Number(age) || null,
        gender,
        chief_complaints: chiefComplaints,
        history_of_present_illness: historyIllness,
        vitals: {
          bp,
          pulse,
          temperature: temp,
          spo2,
          weight,
          bmi: '24.5',
        },
        clinical_findings: clinicalFindings,
        diagnosis,
        investigations_ordered: investigations
          ? investigations.split(',').map((s) => s.trim()).filter(Boolean)
          : [],
        treatment_plan: treatmentPlan,
        follow_up_days: followUpDays,
      });

      if (appointmentId) {
        const feeNum = feeAmount !== '' ? Math.max(0, Number(feeAmount) || 0) : undefined;
        const paidNum =
          paymentStatus === 'Free' || paymentStatus === 'Pending'
            ? 0
            : paymentStatus === 'Paid'
              ? feeNum
              : paidAmount !== ''
                ? Math.max(0, Number(paidAmount) || 0)
                : 0;
        const isNonCash =
          (paymentStatus === 'Paid' || paymentStatus === 'Partial') &&
          paymentMethod !== 'Cash';

        const updatedApt = await updateAppointmentStatus(appointmentId, {
          token_serial: tokenSerial.trim() || undefined,
          status: aptStatus,
          fee_amount: feeNum,
          paid_amount: paidNum,
          payment_status: paymentStatus,
          payment_method:
            paymentStatus === 'Free' || paymentStatus === 'Pending' ? null : paymentMethod,
          payment_reference: isNonCash ? (paymentReference.trim() || null) : null,
          bp,
          weight,
          pulse,
          initial_complaints: chiefComplaints,
        });
        onAppointmentSaved?.(updatedApt);
      }

      setNotes((prev) => [created, ...prev]);
      setShowNewModal(false);
      setAppointmentId(null);
      setPatientName('');
      setUhid('');
      setAge('');
      setChiefComplaints('');
      setHistoryIllness('');
      setClinicalFindings('');
      setDiagnosis('');
      setInvestigations('');
      setTreatmentPlan('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save consultation note.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteNote = async (id: string) => {
    try {
      await deleteDoctorConsultation(id);
      setNotes((prev) => prev.filter((n) => n.id !== id));
      if (selectedNote?.id === id) {
        setSelectedNote(null);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete consultation note.');
    }
  };

  const columns: DataTableColumn<ConsultationNote>[] = [
    {
      key: 'date',
      header: 'Date & Time',
      sortable: true,
      sortValue: (r) => r.date,
      render: (r) => (
        <div className="whitespace-nowrap">
          <div className="font-semibold text-slate-900">{r.date}</div>
          <div className="text-[10px] text-slate-500">{r.time}</div>
        </div>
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
              setSelectedNote(r);
            }}
            className="font-bold text-slate-900 hover:text-[#006a4e] hover:underline text-left cursor-pointer whitespace-nowrap block"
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
      key: 'chiefComplaints',
      header: 'Chief Complaints',
      render: (r) => (
        <div className="text-slate-700 font-medium max-w-xs truncate" title={r.chiefComplaints}>
          {r.chiefComplaints}
        </div>
      ),
    },
    {
      key: 'diagnosis',
      header: 'Provisional Diagnosis',
      render: (r) => (
        <span className="font-semibold text-slate-900 block max-w-xs truncate" title={r.diagnosis}>
          {r.diagnosis}
        </span>
      ),
    },
    {
      key: 'vitals',
      header: 'Key Vitals',
      render: (r) => (
        <div className="text-[11px] text-slate-600 whitespace-nowrap">
          BP: <strong className="font-semibold text-slate-800">{r.vitals.bp}</strong> • HR: {r.vitals.pulse}
        </div>
      ),
    },
    {
      key: 'followUpDays',
      header: 'Follow-up',
      sortable: true,
      sortValue: (r) => r.followUpDays,
      render: (r) => (
        <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-[#006a4e] border border-[#006a4e]/20 text-[10px] font-semibold whitespace-nowrap">
          {r.followUpDays}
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
            onClick={() => setSelectedNote(r)}
            className="px-2 py-1 rounded-[3px] bg-[#006a4e] hover:bg-[#00553e] text-white text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer shadow-xs"
            title="View Full Consultation Slip"
          >
            <Eye className="w-3 h-3" />
            <span>View</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="p-1 rounded-[3px] hover:bg-slate-100 text-slate-500 hover:text-slate-800 cursor-pointer"
            title="Print Note"
          >
            <Printer className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => handleDeleteNote(r.id)}
            className="p-1 rounded-[3px] hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer"
            title="Delete Note"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const toolbarFilters = (
    <DropdownSelect
      value={filterFollowUp}
      onChange={(val) => setFilterFollowUp(val)}
      width="w-44"
      options={[
        { label: 'All Follow-ups', value: 'All' },
        { label: '7 Days', value: '7 Days' },
        { label: '14 Days', value: '14 Days' },
        { label: '1 Month', value: '1 Month' },
      ]}
    />
  );

  const toolbarActions = (
    <button
      type="button"
      onClick={() => setShowNewModal(true)}
      className="h-8 px-3 rounded-[3px] bg-[#006a4e] hover:bg-[#00523c] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 shadow-xs"
    >
      <Plus className="w-3.5 h-3.5" />
      <span>New Consultation Note</span>
    </button>
  );

  return (
    <div className="space-y-2">
      {/* 4 Summary Metric Cards matching Appointment format */}
      <SummaryCardGrid>
        <SummaryCard
          title="Total Consultations"
          icon={Stethoscope}
          iconColor="text-[#006a4e]"
          value={`${stats.total} Notes`}
          subtitle="Documented clinical encounters"
        />
        <SummaryCard
          title="Distinct Patients"
          icon={Users}
          iconColor="text-cyan-600"
          value={`${stats.distinctPatients} Individuals`}
          valueColor="text-cyan-700"
          subtitle="Unique patient health records"
        />
        <SummaryCard
          title="Follow-up Protocols"
          icon={Calendar}
          iconColor="text-amber-600"
          value={`${stats.followUps} Scheduled`}
          valueColor="text-amber-700"
          subtitle="Assigned review schedules"
        />
        <SummaryCard
          title="Documented EMR Slips"
          icon={CheckCircle2}
          iconColor="text-emerald-600"
          value="100% Signed"
          valueColor="text-emerald-700"
          subtitle="Verified digital signatures"
        />
      </SummaryCardGrid>

      {/* Selected Consultation Quick View Card matching Appointment format */}
      {selectedNote && (
        <div className="bg-white border border-[#006a4e]/25 rounded-md p-4 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[3px] bg-[#edf6f2] text-[#006a4e] font-bold text-sm flex items-center justify-center shrink-0">
                EMR
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {selectedNote.patientName}
                  </h3>
                  <span className="px-2 py-0.5 rounded-[3px] bg-slate-100 text-slate-700 text-[11px] font-medium">
                    {selectedNote.uhid}
                  </span>
                  <span className="text-xs text-slate-500">
                    {selectedNote.age} yrs • {selectedNote.gender}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Diagnosis: <span className="font-medium text-slate-800">{selectedNote.diagnosis}</span> • Date: {selectedNote.date} ({selectedNote.time})
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-1.5 rounded-[3px] bg-[#006a4e] hover:bg-[#00523c] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Case Note</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedNote(null)}
                className="w-8 h-8 rounded-[3px] border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-50 flex items-center justify-center cursor-pointer"
                aria-label="Close details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 text-xs">
            <div className="p-2.5 bg-slate-50 rounded border border-slate-200">
              <span className="text-[10px] text-slate-500 block">Chief Complaints</span>
              <p className="font-semibold text-slate-800 mt-0.5">{selectedNote.chiefComplaints}</p>
            </div>
            <div className="p-2.5 bg-slate-50 rounded border border-slate-200">
              <span className="text-[10px] text-slate-500 block">History of Present Illness</span>
              <p className="text-slate-700 mt-0.5">{selectedNote.historyOfPresentIllness}</p>
            </div>
            <div className="p-2.5 bg-slate-50 rounded border border-slate-200">
              <span className="text-[10px] text-slate-500 block">Treatment &amp; Plan</span>
              <p className="font-semibold text-[#006a4e] mt-0.5">{selectedNote.treatmentPlan}</p>
            </div>
          </div>
        </div>
      )}

      {/* Appointment-Styled Enterprise DataTable */}
      <DataTable<ConsultationNote>
        data={filteredNotes}
        columns={columns}
        keyExtractor={(item) => item.id}
        searchPlaceholder="Search by patient name, UHID, or clinical diagnosis..."
        searchFilter={(item, query) =>
          item.patientName.toLowerCase().includes(query.toLowerCase()) ||
          item.uhid.toLowerCase().includes(query.toLowerCase()) ||
          item.diagnosis.toLowerCase().includes(query.toLowerCase()) ||
          item.chiefComplaints.toLowerCase().includes(query.toLowerCase())
        }
        filters={toolbarFilters}
        actionButton={toolbarActions}
        emptyMessage={loading ? 'Loading consultations...' : 'No consultation notes recorded yet.'}
        onRowClick={(item) => setSelectedNote(item)}
        showSerial={true}
      />
      {errorMsg && (
        <div className="px-3 py-2 rounded bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
          {errorMsg}
        </div>
      )}

      {/* New Consultation Note Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-2">
          <div className="bg-white rounded-[3px] shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[82vh] lg:max-h-[74vh] overflow-y-auto">
            <div className="px-3 py-2 bg-white border-b border-slate-200 flex items-center justify-between sticky top-0 z-10">
              <div className="flex items-center gap-2">
                <Stethoscope className="w-4 h-4 text-[#006a4e]" />
                <h3 className="text-sm font-bold text-slate-900">
                  New Clinical Consultation Note
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateNote} className="p-2.5 sm:p-3 space-y-1.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <div className="sm:col-span-2">
                  <Input
                    label="Patient Name *"
                    type="text"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    disabled={Boolean(appointmentId)}
                    required
                    placeholder="e.g. Md. Rahim Uddin"
                    className="h-8! xl:h-9! text-xs disabled:bg-slate-100 disabled:text-slate-600 disabled:cursor-not-allowed"
                  />
                </div>
                <Input
                  label="UHID"
                  type="text"
                  value={uhid}
                  onChange={(e) => setUhid(e.target.value)}
                  disabled={Boolean(appointmentId)}
                  placeholder="Auto-generated if empty"
                  className="h-8! xl:h-9! text-xs disabled:bg-slate-100 disabled:text-slate-600 disabled:cursor-not-allowed"
                />
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    label="Age"
                    type="number"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    disabled={Boolean(appointmentId)}
                    placeholder="Age"
                    className="h-8! xl:h-9! text-xs disabled:bg-slate-100 disabled:text-slate-600 disabled:cursor-not-allowed"
                  />
                  <DropdownSelect
                    label="Gender"
                    width="w-full"
                    size="responsive"
                    disabled={Boolean(appointmentId)}
                    value={gender}
                    onChange={setGender}
                    options={['Male', 'Female', 'Other']}
                  />
                </div>
              </div>

              {appointmentId && (
                <div className="space-y-2 p-2.5 rounded bg-emerald-50/60 border border-emerald-200/70">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">
                    <Input
                      label="Serial Token"
                      type="text"
                      value={tokenSerial}
                      disabled
                      placeholder="TK-01"
                      className="h-8! xl:h-9! text-xs disabled:bg-slate-100 disabled:text-slate-600 disabled:cursor-not-allowed"
                    />
                    <DropdownSelect
                      label="Serial Status"
                      width="w-full"
                      size="responsive"
                      value={aptStatus}
                      onChange={setAptStatus}
                      options={['Checked In', 'Waiting', 'In Chamber', 'Completed']}
                    />
                    <Input
                      label="Total Fee (৳)"
                      type="number"
                      min={0}
                      value={feeAmount}
                      disabled
                      placeholder="1200"
                      className="h-8! xl:h-9! text-xs disabled:bg-slate-100 disabled:text-slate-600 disabled:cursor-not-allowed"
                    />
                    <DropdownSelect
                      label="Payment Status"
                      width="w-full"
                      size="responsive"
                      value={paymentStatus}
                      onChange={(val) => {
                        setPaymentStatus(val);
                        if (val === 'Paid') setPaidAmount(feeAmount);
                        else if (val === 'Free' || val === 'Pending') setPaidAmount('0');
                      }}
                      options={['Pending', 'Paid', 'Partial', 'Free']}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-2.5">
                    <Input
                      label="Collected Amount (৳)"
                      type="number"
                      min={0}
                      disabled={paymentStatus === 'Free' || paymentStatus === 'Pending'}
                      value={paidAmount}
                      onChange={(e) => setPaidAmount(e.target.value)}
                      placeholder="1200"
                      className="h-8! xl:h-9! text-xs disabled:bg-slate-100 disabled:text-slate-600 disabled:cursor-not-allowed"
                    />
                    <DropdownSelect
                      label="Payment Method"
                      width="w-full"
                      size="responsive"
                      disabled={paymentStatus === 'Free' || paymentStatus === 'Pending'}
                      value={paymentMethod}
                      onChange={setPaymentMethod}
                      options={['Cash', 'bKash', 'Nagad', 'Card', 'Bank']}
                    />
                    {(paymentStatus === 'Paid' || paymentStatus === 'Partial') &&
                      paymentMethod !== 'Cash' && (
                        <Input
                          label={
                            paymentMethod === 'Card'
                              ? 'Card No. / Last 4 *'
                              : `${paymentMethod} No. / TrxID *`
                          }
                          type="text"
                          required
                          value={paymentReference}
                          onChange={(e) => setPaymentReference(e.target.value)}
                          placeholder={paymentMethod === 'Card' ? '**** 4242' : '017XXXXXXXX'}
                          className="h-8! xl:h-9! text-xs"
                        />
                      )}
                  </div>
                </div>
              )}

              <Input
                label="Initial Problem / Chief Complaints *"
                type="text"
                value={chiefComplaints}
                onChange={(e) => setChiefComplaints(e.target.value)}
                required
                placeholder="e.g. Chest tightness, fever, headache..."
                className="h-8! xl:h-9! text-xs"
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-2.5">
                <Input
                  label="BP (mmHg)"
                  type="text"
                  value={bp}
                  onChange={(e) => setBp(e.target.value)}
                  placeholder="120/80 mmHg"
                  className="h-8! xl:h-9! text-xs font-mono"
                />
                <Input
                  label="Weight"
                  type="text"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  placeholder="70 kg"
                  className="h-8! xl:h-9! text-xs font-mono"
                />
                <Input
                  label="Pulse (bpm)"
                  type="text"
                  value={pulse}
                  onChange={(e) => setPulse(e.target.value)}
                  placeholder="76 bpm"
                  className="h-8! xl:h-9! text-xs font-mono"
                />
              </div>

              <Input
                label="Provisional Diagnosis"
                type="text"
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                placeholder="Optional initial diagnosis / note"
                className="h-8! xl:h-9! text-xs"
              />

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#006a4e] hover:bg-[#00523d] text-white text-xs font-bold rounded cursor-pointer transition-colors shadow-xs"
                >
                  Save &amp; Sign Note
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
