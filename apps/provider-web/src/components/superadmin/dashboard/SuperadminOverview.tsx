import {
  Activity,
  AlertTriangle,
  BedDouble,
  Building2,
  CalendarCheck,
  Clock,
  Droplets,
  Plus,
  RefreshCw,
  Stethoscope,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import { DataTable, DataTableColumn } from '../../common/DataTable';
import { SummaryCard, SummaryCardGrid } from '../../common/SummaryCard';
import { TableActionButtons } from '../../common/TableActionButtons';

interface SuperadminOverviewProps {
  onSelectModule: (module: string) => void;
}

interface TokenRecord {
  token: string;
  uhid: string;
  patientName: string;
  ageGender: string;
  doctor: string;
  department: string;
  chamber: string;
  visitType: string;
  priority: 'Normal' | 'Urgent' | 'Emergency';
  time: string;
  status: 'In Consultation' | 'Calling' | 'Waiting' | 'Completed';
}

interface WardRecord {
  ward: string;
  building: string;
  total: number;
  occupied: number;
  vacant: number;
  rate: number;
  status: 'Near Full' | 'Normal' | 'Available';
}

interface RosterRecord {
  doctor: string;
  specialty: string;
  chamber: string;
  shift: string;
  queued: number;
  status: 'In Chamber' | 'In Surgery' | 'On Break';
}

const INITIAL_QUEUE: TokenRecord[] = [
  {
    token: 'TK-01',
    uhid: 'UHID-1072',
    patientName: 'Aadish Mody',
    ageGender: '34y • Female',
    doctor: 'Dr. Reyan Jain (9011)',
    department: 'Cardiology',
    chamber: 'Ch-101',
    visitType: 'First Visit',
    priority: 'Normal',
    time: '02:00 PM',
    status: 'In Consultation',
  },
  {
    token: 'TK-02',
    uhid: 'UHID-1026',
    patientName: 'Sultana Razia',
    ageGender: '38y • Female',
    doctor: 'Dr. Farhana Yasmin (9013)',
    department: 'Gynecology',
    chamber: 'Ch-104',
    visitType: 'Follow-up',
    priority: 'Urgent',
    time: '10:00 AM',
    status: 'Calling',
  },
  {
    token: 'TK-03',
    uhid: 'UHID-1027',
    patientName: 'Tanveer Chowdhury',
    ageGender: '45y • Male',
    doctor: 'Dr. Kamrul Islam (9014)',
    department: 'Orthopedics',
    chamber: 'Ch-202',
    visitType: 'First Visit',
    priority: 'Normal',
    time: '10:30 AM',
    status: 'Waiting',
  },
  {
    token: 'TK-04',
    uhid: 'UHID-1028',
    patientName: 'Jannatul Ferdous',
    ageGender: '29y • Female',
    doctor: 'Dr. Tariqul Anwar (9015)',
    department: 'Neuromedicine',
    chamber: 'Ch-301',
    visitType: 'Emergency Triage',
    priority: 'Emergency',
    time: '11:00 AM',
    status: 'In Consultation',
  },
  {
    token: 'TK-05',
    uhid: 'UHID-1029',
    patientName: 'Monirul Haque',
    ageGender: '52y • Male',
    doctor: 'Dr. Nafisa Chowdhury (9016)',
    department: 'Pediatrics',
    chamber: 'Ch-205',
    visitType: 'Report Review',
    priority: 'Normal',
    time: '11:30 AM',
    status: 'Waiting',
  },
  {
    token: 'TK-06',
    uhid: 'UHID-1030',
    patientName: 'Nusrat Jahan',
    ageGender: '24y • Female',
    doctor: 'Prof. Dr. Tanvir Ahmed (9010)',
    department: 'Cardiology',
    chamber: 'Ch-102',
    visitType: 'Follow-up',
    priority: 'Urgent',
    time: '12:00 PM',
    status: 'Waiting',
  },
  {
    token: 'TK-07',
    uhid: 'UHID-1031',
    patientName: 'Mohammad Rahim',
    ageGender: '61y • Male',
    doctor: 'Dr. Reyan Jain (9011)',
    department: 'Cardiology',
    chamber: 'Ch-101',
    visitType: 'Follow-up',
    priority: 'Normal',
    time: '02:30 PM',
    status: 'Waiting',
  },
  {
    token: 'TK-08',
    uhid: 'UHID-1032',
    patientName: 'Farhana Kabir',
    ageGender: '41y • Female',
    doctor: 'Dr. Farhana Yasmin (9013)',
    department: 'Gynecology',
    chamber: 'Ch-104',
    visitType: 'Report Review',
    priority: 'Normal',
    time: '10:45 AM',
    status: 'Completed',
  },
];

const WARD_MATRIX: WardRecord[] = [
  { ward: 'ICU / CCU (Critical Care)', building: 'Bldg A, 2nd Fl', total: 15, occupied: 14, vacant: 1, rate: 93, status: 'Near Full' },
  { ward: 'Male General Ward', building: 'Bldg B, 3rd Fl', total: 35, occupied: 25, vacant: 10, rate: 71, status: 'Normal' },
  { ward: 'Female General Ward', building: 'Bldg B, 4th Fl', total: 35, occupied: 26, vacant: 9, rate: 74, status: 'Normal' },
  { ward: 'Pediatric / NICU Ward', building: 'Bldg A, 1st Fl', total: 15, occupied: 9, vacant: 6, rate: 60, status: 'Normal' },
  { ward: 'Post-Operative Recovery', building: 'Bldg A, 3rd Fl', total: 10, occupied: 6, vacant: 4, rate: 60, status: 'Normal' },
  { ward: 'VIP Executive Cabins', building: 'Bldg C, 5th Fl', total: 10, occupied: 4, vacant: 6, rate: 40, status: 'Available' },
];

const DOCTOR_ROSTER: RosterRecord[] = [
  { doctor: 'Dr. Reyan Jain (9011)', specialty: 'Cardiology', chamber: 'Ch-101', shift: '08:00 - 14:00', queued: 18, status: 'In Chamber' },
  { doctor: 'Dr. Farhana Yasmin (9013)', specialty: 'Gynecology & Obs', chamber: 'Ch-104', shift: '09:00 - 15:00', queued: 14, status: 'In Chamber' },
  { doctor: 'Dr. Kamrul Islam (9014)', specialty: 'Orthopedic Surgery', chamber: 'Ch-202', shift: '08:00 - 14:00', queued: 12, status: 'In Surgery' },
  { doctor: 'Dr. Tariqul Anwar (9015)', specialty: 'Neuromedicine', chamber: 'Ch-301', shift: '10:00 - 16:00', queued: 8, status: 'In Chamber' },
  { doctor: 'Dr. Nafisa Chowdhury (9016)', specialty: 'Pediatrics', chamber: 'Ch-205', shift: '08:00 - 14:00', queued: 15, status: 'On Break' },
  { doctor: 'Prof. Dr. Tanvir Ahmed (9010)', specialty: 'Cardiothoracic', chamber: 'Ch-102', shift: '08:00 - 14:00', queued: 20, status: 'In Chamber' },
];

/**
 * Superadmin Overview matching DoctorDashboardHome (/dashboard/doctor) architecture:
 * - 4 SummaryCard KPIs
 * - Central Operations Bar (#0c2e4b left accent) with primary actions
 * - Critical Facility Alert strip (rose left accent)
 * - Clean single-surface DataTable workspace (Queue / Doctor Roster / Ward Occupancy) + Inspector Card
 */
export const SuperadminOverview: React.FC<SuperadminOverviewProps> = ({
  onSelectModule,
}) => {
  const [queue, setQueue] = useState<TokenRecord[]>(INITIAL_QUEUE);
  const [activeRegister, setActiveRegister] = useState<'queue' | 'roster' | 'wards'>('queue');
  const [selectedDeptFilter, setSelectedDeptFilter] = useState<string>('All');
  const [selectedToken, setSelectedToken] = useState<TokenRecord | null>(null);
  const [lastRefreshed, setLastRefreshed] = useState<string>('10:42 AM');

  const handleRefresh = () => {
    const now = new Date();
    setLastRefreshed(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  };

  const handleCycleTokenStatus = (tokenNum: string) => {
    setQueue((prev) =>
      prev.map((t) => {
        if (t.token !== tokenNum) return t;
        const nextStatus: TokenRecord['status'] =
          t.status === 'Waiting'
            ? 'Calling'
            : t.status === 'Calling'
              ? 'In Consultation'
              : t.status === 'In Consultation'
                ? 'Completed'
                : 'Waiting';
        const updated = { ...t, status: nextStatus };
        if (selectedToken?.token === tokenNum) setSelectedToken(updated);
        return updated;
      })
    );
  };

  const filteredQueue = queue.filter(
    (item) => selectedDeptFilter === 'All' || item.department === selectedDeptFilter
  );

  // Table 1: Consultation Queue Columns matching DoctorDashboardHome table style
  const queueColumns: DataTableColumn<TokenRecord>[] = [
    {
      key: 'token',
      header: 'Token',
      sortable: true,
      sortValue: (r) => r.token,
      render: (r) => (
        <span className="font-extrabold text-[#006a4e] whitespace-nowrap">
          {r.token}
        </span>
      ),
    },
    {
      key: 'time',
      header: 'Slot Time',
      sortable: true,
      sortValue: (r) => r.time,
      render: (r) => (
        <span className="font-semibold text-slate-800 whitespace-nowrap">
          {r.time}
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
              setSelectedToken(r);
            }}
            className="text-slate-900 font-bold hover:text-[#0c2e4b] hover:underline text-left cursor-pointer whitespace-nowrap block text-xs"
          >
            {r.patientName}
          </button>
          <span className="text-[11px] text-slate-600 font-medium">
            {r.uhid} • {r.ageGender}
          </span>
        </div>
      ),
    },
    {
      key: 'doctor',
      header: 'Assigned Doctor & Chamber',
      sortable: true,
      sortValue: (r) => r.doctor,
      render: (r) => (
        <div>
          <span className="font-semibold text-slate-800 text-xs block whitespace-nowrap">
            {r.doctor}
          </span>
          <span className="text-[11px] text-slate-500">
            {r.department} • {r.chamber}
          </span>
        </div>
      ),
    },
    {
      key: 'priority',
      header: 'Priority & Type',
      sortable: true,
      sortValue: (r) => r.priority,
      render: (r) => (
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <span
            className={`px-2 py-0.5 rounded-[3px] text-[11px] font-semibold border ${
              r.priority === 'Emergency'
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : r.priority === 'Urgent'
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-slate-100 text-slate-700 border-slate-200'
            }`}
          >
            {r.priority}
          </span>
          <span className="text-[11px] text-slate-500 hidden xl:inline">{r.visitType}</span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      align: 'center',
      sortable: true,
      sortValue: (r) => r.status,
      render: (r) => {
        let cls = 'bg-slate-100 text-slate-700 border-slate-200';
        if (r.status === 'In Consultation') cls = 'bg-emerald-50 text-emerald-800 border-emerald-300 font-bold';
        else if (r.status === 'Calling') cls = 'bg-cyan-50 text-cyan-800 border-cyan-200 font-semibold';
        else if (r.status === 'Waiting') cls = 'bg-amber-50 text-amber-800 border-amber-200 font-semibold';

        return (
          <span className={`px-2 py-0.5 rounded-[3px] text-xs border whitespace-nowrap ${cls}`}>
            {r.status}
          </span>
        );
      },
    },
    {
      key: 'actions',
      header: 'Action',
      align: 'right',
      render: (r) => (
        <div
          className="flex items-center justify-end gap-1.5 whitespace-nowrap"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => handleCycleTokenStatus(r.token)}
            className="px-2 py-1 rounded-[3px] bg-[#0c2e4b] hover:bg-[#081e31] text-white text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer shadow-xs"
            title="Advance token stage"
          >
            <Stethoscope className="w-3 h-3" />
            <span>Advance</span>
          </button>
          <TableActionButtons
            onView={() => setSelectedToken(r)}
            onEdit={() => onSelectModule('appointment')}
            viewTitle="Inspect token details"
            editTitle="Open full appointment module"
          />
        </div>
      ),
    },
  ];

  // Table 2: Doctor Roster Columns
  const rosterColumns: DataTableColumn<RosterRecord>[] = [
    {
      key: 'doctor',
      header: 'Consultant Doctor',
      sortable: true,
      sortValue: (r) => r.doctor,
      render: (r) => <span className="font-bold text-slate-900 text-xs">{r.doctor}</span>,
    },
    {
      key: 'specialty',
      header: 'Department / Specialty',
      sortable: true,
      sortValue: (r) => r.specialty,
      render: (r) => <span className="text-xs text-slate-700 font-medium">{r.specialty}</span>,
    },
    {
      key: 'chamber',
      header: 'Chamber & Shift',
      render: (r) => (
        <div className="text-xs">
          <span className="font-semibold text-slate-800">{r.chamber}</span>
          <span className="text-slate-400 mx-1.5">•</span>
          <span className="text-slate-500 font-mono text-[11px]">{r.shift}</span>
        </div>
      ),
    },
    {
      key: 'queued',
      header: 'Patients Queued',
      align: 'center',
      sortable: true,
      sortValue: (r) => r.queued,
      render: (r) => <span className="font-mono font-bold text-slate-900 text-xs">{r.queued}</span>,
    },
    {
      key: 'status',
      header: 'Duty Status',
      align: 'center',
      render: (r) => (
        <span
          className={`px-2 py-0.5 rounded-[3px] text-xs font-semibold border whitespace-nowrap ${
            r.status === 'In Chamber'
              ? 'bg-emerald-50 text-[#006a4e] border-emerald-200'
              : r.status === 'In Surgery'
                ? 'bg-amber-50 text-amber-800 border-amber-200'
                : 'bg-slate-100 text-slate-700 border-slate-200'
          }`}
        >
          {r.status}
        </span>
      ),
    },
  ];

  // Table 3: Ward Occupancy Columns
  const wardColumns: DataTableColumn<WardRecord>[] = [
    {
      key: 'ward',
      header: 'Ward / Unit & Location',
      sortable: true,
      sortValue: (r) => r.ward,
      render: (r) => (
        <div>
          <span className="font-bold text-slate-900 text-xs block">{r.ward}</span>
          <span className="text-[11px] text-slate-500">{r.building}</span>
        </div>
      ),
    },
    {
      key: 'total',
      header: 'Total Beds',
      align: 'center',
      sortable: true,
      sortValue: (r) => r.total,
      render: (r) => <span className="font-mono font-bold text-slate-800 text-xs">{r.total}</span>,
    },
    {
      key: 'occupied',
      header: 'Occupied',
      align: 'center',
      sortable: true,
      sortValue: (r) => r.occupied,
      render: (r) => <span className="font-mono font-bold text-slate-900 text-xs">{r.occupied}</span>,
    },
    {
      key: 'vacant',
      header: 'Vacant',
      align: 'center',
      sortable: true,
      sortValue: (r) => r.vacant,
      render: (r) => <span className="font-mono font-bold text-[#006a4e] text-xs">{r.vacant}</span>,
    },
    {
      key: 'rate',
      header: 'Occupancy Rate',
      sortable: true,
      sortValue: (r) => r.rate,
      render: (r) => (
        <div className="flex items-center gap-2 min-w-[130px]">
          <div className="flex-1 bg-slate-100 h-2 rounded-full overflow-hidden">
            <div
              className={`h-full ${
                r.rate >= 90 ? 'bg-rose-500' : r.rate >= 70 ? 'bg-[#006a4e]' : 'bg-sky-500'
              }`}
              style={{ width: `${r.rate}%` }}
            />
          </div>
          <span className="text-xs font-mono font-bold text-slate-700 w-9 text-right">
            {r.rate}%
          </span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      align: 'center',
      render: (r) => (
        <span
          className={`px-2 py-0.5 rounded-[3px] text-xs font-semibold border whitespace-nowrap ${
            r.status === 'Near Full'
              ? 'bg-rose-50 text-rose-700 border-rose-200'
              : r.status === 'Available'
                ? 'bg-sky-50 text-sky-700 border-sky-200'
                : 'bg-emerald-50 text-[#006a4e] border-emerald-200'
          }`}
        >
          {r.status}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-2">
      {/* 1. 4 Enterprise Summary KPI Cards matching DoctorDashboardHome */}
      <SummaryCardGrid>
        <SummaryCard
          title="OPD Registrations Today"
          icon={Users}
          iconColor="text-[#006a4e]"
          value="142 Patients"
          subtitle="98 General • 44 Specialist • 71% Done"
        />
        <SummaryCard
          title="IPD Bed Occupancy"
          icon={BedDouble}
          iconColor="text-cyan-600"
          value="84 / 120 Beds"
          valueColor="text-cyan-700"
          subtitle="70% Occupied • 36 Vacant • 14 ICU"
        />
        <SummaryCard
          title="Diagnostics & OT Cases"
          icon={Activity}
          iconColor="text-amber-600"
          value="48 Lab • 6 OT"
          valueColor="text-amber-600"
          subtitle="24 Done • 2 Running Surgeries"
        />
        <SummaryCard
          title="Emergency & Critical Alerts"
          icon={AlertTriangle}
          iconColor="text-rose-600"
          value="9 Active Cases"
          valueColor="text-rose-700"
          subtitle="3 Red Triage • 1 Blood Bank Alert"
        />
      </SummaryCardGrid>

      {/* 2. Central Operations Session Bar matching Doctor Active Chamber Bar */}
      <div className="bg-white p-3 rounded-[4px] border border-slate-200/90 border-l-4 border-l-[#0c2e4b] shadow-xs flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-9 rounded-[3px] bg-slate-100 text-slate-800 flex items-center justify-center font-bold text-xs border border-slate-200 shrink-0 font-mono">
            DHN
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                <span className="text-xs font-bold text-slate-900 truncate">
                  Central Operations Station • Dhanmondi • Uttara • Mirpur
                </span>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded-[3px] bg-slate-100 text-slate-700 font-semibold border border-slate-200 whitespace-nowrap">
                All 5 Campuses Online
              </span>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5 truncate">
              Morning OPD (08:00–14:00) • 6 Consultants In Chamber • 156 QR Staff Checked-In • Synced {lastRefreshed}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSelectModule('patient')}
            className="px-3 py-1.5 rounded-[3px] bg-[#0c2e4b] hover:bg-[#081e31] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Register Patient</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectModule('appointment')}
            className="px-3 py-1.5 rounded-[3px] bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <CalendarCheck className="w-3.5 h-3.5 text-slate-600" />
            <span>Appointments</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectModule('opd')}
            className="px-3 py-1.5 rounded-[3px] bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Building2 className="w-3.5 h-3.5 text-slate-600" />
            <span>OPD / IPD</span>
          </button>

          <button
            type="button"
            onClick={handleRefresh}
            title="Sync telemetry"
            className="px-2.5 py-1.5 rounded-[3px] bg-white hover:bg-slate-50 border border-slate-300 text-slate-600 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 3. Critical Operations Alert Strip matching Doctor STAT Alert */}
      <div className="bg-white border border-slate-200/90 border-l-4 border-l-rose-500 rounded-[4px] p-2.5 sm:p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <Droplets className="w-4 h-4 text-rose-500 shrink-0" />
          <div className="text-xs min-w-0">
            <span className="font-extrabold text-slate-900">
              Hospital Operations Alert:
            </span>{' '}
            <span className="text-slate-700">
              ICU / CCU Bed Occupancy at <strong className="text-rose-700 font-bold">93% (14/15 Beds)</strong> • Blood Bank Group A+ Low (<strong className="text-rose-700 font-bold">4 Units Remaining</strong>) • 1 Ambulance Dispatched
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onSelectModule('blood-bank')}
          className="px-3 py-1 rounded-[3px] bg-white border border-rose-300 hover:bg-rose-50 text-rose-700 text-xs font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          Inspect Blood Bank
        </button>
      </div>

      {/* 4. Selected Queue Token Inspector Card (when row clicked, matching DoctorDashboardHome) */}
      {selectedToken && (
        <div className="bg-white border border-slate-200/90 rounded-[4px] p-4 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-10 rounded-[3px] bg-slate-100 text-slate-800 border border-slate-200 font-bold text-xs flex items-center justify-center shrink-0 font-mono">
                {selectedToken.token}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {selectedToken.patientName}
                  </h3>
                  <span className="px-2 py-0.5 rounded-[3px] bg-slate-100 text-slate-700 text-[11px] font-medium border border-slate-200">
                    {selectedToken.uhid}
                  </span>
                  <span className="text-xs text-slate-500">{selectedToken.ageGender}</span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Consultant: <span className="font-medium text-slate-800">{selectedToken.doctor}</span> ({selectedToken.department} • {selectedToken.chamber})
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCycleTokenStatus(selectedToken.token)}
                className="px-3 py-1.5 rounded-[3px] bg-[#0c2e4b] hover:bg-[#081e31] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Advance Stage ({selectedToken.status})</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedToken(null)}
                className="w-8 h-8 rounded-[3px] border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-50 flex items-center justify-center cursor-pointer"
                aria-label="Close details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. Clean Register Switcher + Enterprise DataTable */}
      <div className="space-y-2 pt-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center bg-white border border-slate-200 rounded-[4px] p-0.5 shadow-2xs">
            <button
              type="button"
              onClick={() => setActiveRegister('queue')}
              className={`px-3 py-1.5 rounded-[3px] text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                activeRegister === 'queue'
                  ? 'bg-[#0c2e4b] text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Live OPD Queue ({queue.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveRegister('roster')}
              className={`px-3 py-1.5 rounded-[3px] text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                activeRegister === 'roster'
                  ? 'bg-[#0c2e4b] text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Doctor On-Duty Roster ({DOCTOR_ROSTER.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveRegister('wards')}
              className={`px-3 py-1.5 rounded-[3px] text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                activeRegister === 'wards'
                  ? 'bg-[#0c2e4b] text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <BedDouble className="w-3.5 h-3.5" />
              <span>Ward &amp; Bed Matrix ({WARD_MATRIX.length})</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              onSelectModule(
                activeRegister === 'roster'
                  ? 'duty-roster'
                  : activeRegister === 'wards'
                    ? 'opd'
                    : 'appointment'
              )
            }
            className="text-xs font-semibold text-[#0c2e4b] hover:underline cursor-pointer"
          >
            Open Full Module &rarr;
          </button>
        </div>

        {activeRegister === 'queue' && (
          <DataTable<TokenRecord>
            data={filteredQueue}
            columns={queueColumns}
            keyExtractor={(item) => item.token}
            showSerial={true}
            searchPlaceholder="Search token, patient name, UHID, doctor..."
            searchFilter={(item, q) =>
              item.patientName.toLowerCase().includes(q.toLowerCase()) ||
              item.uhid.toLowerCase().includes(q.toLowerCase()) ||
              item.token.toLowerCase().includes(q.toLowerCase()) ||
              item.doctor.toLowerCase().includes(q.toLowerCase())
            }
            onRowClick={(item) => setSelectedToken(item)}
            toolbarFilters={
              <select
                value={selectedDeptFilter}
                onChange={(e) => setSelectedDeptFilter(e.target.value)}
                className="h-8 px-2.5 bg-white border border-slate-300 rounded-[3px] text-xs text-slate-700 font-medium cursor-pointer"
              >
                <option value="All">All Departments</option>
                <option value="Cardiology">Cardiology</option>
                <option value="Gynecology">Gynecology</option>
                <option value="Orthopedics">Orthopedics</option>
                <option value="Neuromedicine">Neuromedicine</option>
                <option value="Pediatrics">Pediatrics</option>
              </select>
            }
          />
        )}

        {activeRegister === 'roster' && (
          <DataTable<RosterRecord>
            data={DOCTOR_ROSTER}
            columns={rosterColumns}
            keyExtractor={(item) => item.doctor}
            showSerial={true}
            searchPlaceholder="Search consultant doctor, specialty, chamber..."
            searchFilter={(item, q) =>
              item.doctor.toLowerCase().includes(q.toLowerCase()) ||
              item.specialty.toLowerCase().includes(q.toLowerCase()) ||
              item.chamber.toLowerCase().includes(q.toLowerCase())
            }
          />
        )}

        {activeRegister === 'wards' && (
          <DataTable<WardRecord>
            data={WARD_MATRIX}
            columns={wardColumns}
            keyExtractor={(item) => item.ward}
            showSerial={true}
            searchPlaceholder="Search ward, floor, occupancy status..."
            searchFilter={(item, q) =>
              item.ward.toLowerCase().includes(q.toLowerCase()) ||
              item.building.toLowerCase().includes(q.toLowerCase()) ||
              item.status.toLowerCase().includes(q.toLowerCase())
            }
          />
        )}
      </div>
    </div>
  );
};
