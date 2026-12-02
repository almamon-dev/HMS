import { fetchDoctorAppointments, type AppointmentRecord, type AppointmentDoctor } from '../../services/appointmentApi';
import { mapApiToDoctorAppointment, patientsFromAppointments, queueFromAppointments } from './doctorWorkspaceData';
import React, { useEffect, useState } from 'react';
import { getAuthSession } from '../../utils/auth';
import { RoleCard } from '../../data/rolesData';
import {
  DOCTOR_MODULE_ROUTE_MAP,
  DOCTOR_ROUTE_TO_MODULE_MAP,
} from '../../data/doctorPortalData';
import { DoctorSidebar } from './DoctorSidebar';
import { DoctorTopbar } from './DoctorTopbar';
import { DoctorDashboardHome } from './DoctorDashboardHome';
import { DoctorAppointmentsView } from './DoctorAppointmentsView';
import { DoctorPatientsView } from './DoctorPatientsView';
import { DoctorQueueView } from './DoctorQueueView';
import { DoctorConsultationsView } from './DoctorConsultationsView';
import { DoctorClinicalRecordsView } from './DoctorClinicalRecordsView';
import { DoctorPrescriptionsView } from './DoctorPrescriptionsView';
import { DoctorLabInvestigationsView } from './DoctorLabInvestigationsView';
import { DoctorRadiologyResultsView } from './DoctorRadiologyResultsView';
import { DoctorInpatientsView } from './DoctorInpatientsView';
import { DoctorReferralsView } from './DoctorReferralsView';
import { DoctorScheduleView } from './DoctorScheduleView';
import { DoctorTasksView } from './DoctorTasksView';
import { DoctorNotificationsView } from './DoctorNotificationsView';
import { DoctorReportsView } from './DoctorReportsView';
import { DoctorProfileSettingsView } from './DoctorProfileSettingsView';

interface DoctorDashboardProps {
  role?: RoleCard;
  initialModule?: string;
  onSwitchRole: () => void;
  onGoHome: () => void;
}

export function DoctorDashboard(props: DoctorDashboardProps) {
  const token = getAuthSession()?.token;
  const [access, setAccess] = useState<'checking' | 'allowed' | 'denied'>('checking');
  useEffect(() => {
    const controller = new AbortController();
    const base = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8005/api';
    setAccess('checking');
    fetch(`${base}/v1/doctor/dashboard`, {
      headers: { Accept: 'application/json', Authorization: `Bearer ${token ?? ''}` },
      signal: controller.signal,
    }).then(response => {
      if (!controller.signal.aborted) setAccess(response.ok ? 'allowed' : 'denied');
    }).catch(() => {
      if (!controller.signal.aborted) setAccess('denied');
    });
    return () => controller.abort();
  }, [token]);
  if (access === 'allowed') return <VerifiedDoctorDashboard {...props} />;
  return <main className="mx-auto max-w-md p-8">
    <p role="status">{access === 'checking' ? 'Checking dashboard access…' : 'Doctor dashboard access could not be verified.'}</p>
    {access === 'denied' && <button onClick={props.onSwitchRole} className="mt-4 rounded bg-[#006a4e] px-4 py-2 text-white">Back to sign in</button>}
  </main>;
}

const VerifiedDoctorDashboard: React.FC<DoctorDashboardProps> = ({
  initialModule,
  onSwitchRole,
  onGoHome,
}) => {
  const resolveInitial = (slug?: string) => {
    if (!slug) {
      const pathSlug = window.location.pathname.replace(/^\/dashboard\/doctor\/?/, '').trim();
      return DOCTOR_ROUTE_TO_MODULE_MAP[pathSlug] || 'dashboard';
    }
    return DOCTOR_ROUTE_TO_MODULE_MAP[slug] || slug;
  };

  const [records, setRecords] = useState<AppointmentRecord[]>([]);
  const [doctor, setDoctor] = useState<AppointmentDoctor | null>(null);
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading');
  const version = React.useRef(0);
  useEffect(() => {
    let active = true;
    async function load() {
      const request = ++version.current;
      try {
        const result = await fetchDoctorAppointments();
        if (active && request === version.current) {
          setRecords(result.appointments);
          setDoctor(result.doctor);
          setLoadState('ready');
        }
      } catch {
        if (active && request === version.current) setLoadState('error');
      }
    }
    void load();
    const timer = window.setInterval(load, 15000);
    window.addEventListener('focus', load);
    return () => { active = false; window.clearInterval(timer); window.removeEventListener('focus', load); };
  }, []);
  const saveRecord = (record: AppointmentRecord) => {
    version.current++;
    setRecords(prev => [record, ...prev.filter(a => a.id !== record.id)]);
  };
  const date = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
  const todaysRecords = records.filter(a => a.appointment_date.slice(0, 10) === date);
  const patients = patientsFromAppointments(records);
  const queue = queueFromAppointments(
    records.filter(
      a =>
        a.appointment_date.slice(0, 10) === date ||
        a.is_present ||
        ['Checked In', 'Waiting', 'Calling', 'In Chamber', 'In Consultation', 'Hold', 'In Diagnostics'].includes(a.status),
    ),
  );
  const [currentModule, setCurrentModule] = useState<string>(() => resolveInitial(initialModule));
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);

  // Synchronize when initialModule prop changes
  useEffect(() => {
    if (initialModule) {
      const matched = DOCTOR_ROUTE_TO_MODULE_MAP[initialModule] || initialModule;
      setCurrentModule(matched);
    }
  }, [initialModule]);

  // Handle browser back and forward button popstate
  useEffect(() => {
    const handlePopState = () => {
      const pathname = window.location.pathname;
      if (pathname.startsWith('/dashboard/doctor')) {
        const slug = pathname.replace(/^\/dashboard\/doctor\/?/, '').trim();
        const matched = DOCTOR_ROUTE_TO_MODULE_MAP[slug] || 'dashboard';
        setCurrentModule(matched);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateToModule = (modId: string) => {
    setCurrentModule(modId);
    const targetRoute = DOCTOR_MODULE_ROUTE_MAP[modId] || `/dashboard/doctor/${modId}`;
    if (window.location.pathname !== targetRoute) {
      window.history.pushState(null, '', targetRoute);
    }
  };

  // Cross-screen selected patient for starting consultation / prescription
  const [activePatientForConsult, setActivePatientForConsult] = useState<{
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
  } | null>(null);
  const [activePatientForRx, setActivePatientForRx] = useState<{
    name: string;
    uhid: string;
    age: number;
    gender: string;
  } | null>(null);

  const handleStartConsultation = (patientOrApt?: any) => {
    if (patientOrApt) {
      const matchedRecord = records.find((rec) => String(rec.id) === String(patientOrApt.id));
      setActivePatientForConsult({
        appointment_id: matchedRecord ? matchedRecord.id : (typeof patientOrApt.id === 'number' ? patientOrApt.id : null),
        name: patientOrApt.patientName || patientOrApt.patient_name || patientOrApt.name || '',
        uhid: patientOrApt.uhid || patientOrApt.patient_uhid || '',
        age: Number(patientOrApt.age) || 45,
        gender: patientOrApt.gender || 'Male',
        token_serial: matchedRecord?.token_serial,
        status: matchedRecord?.status,
        fee_amount: matchedRecord?.fee_amount,
        paid_amount: matchedRecord?.paid_amount,
        payment_status: matchedRecord?.payment_status,
        payment_method: matchedRecord?.payment_method,
        payment_reference: matchedRecord?.payment_reference,
        bp: matchedRecord?.bp ?? patientOrApt.bp ?? null,
        weight: matchedRecord?.weight ?? patientOrApt.weight ?? null,
        pulse: matchedRecord?.pulse ?? patientOrApt.pulse ?? null,
        initial_complaints: matchedRecord?.initial_complaints ?? patientOrApt.initial_complaints ?? patientOrApt.chiefComplaint ?? null,
      });
    } else {
      setActivePatientForConsult(null);
    }
    navigateToModule('consultations');
  };

  const handleOpenPrescription = (patientOrApt: any) => {
    setActivePatientForRx({
      name: patientOrApt.patientName || patientOrApt.name || '',
      uhid: patientOrApt.uhid || '',
      age: patientOrApt.age || 45,
      gender: patientOrApt.gender || 'Male',
    });
    navigateToModule('prescriptions');
  };

  const renderModuleContent = () => {
    switch (currentModule) {
      case 'dashboard':
        return (
          <DoctorDashboardHome appointments={todaysRecords.map(mapApiToDoctorAppointment)} queue={queue} patientCount={patients.length} doctor={doctor}
            onNavigate={(mod) => navigateToModule(mod)}
            onOpenPrescriptionModal={() => navigateToModule('prescriptions')}
            onOpenPrescription={handleOpenPrescription}
          />
        );

      case 'my-appointments':
        return (
          <DoctorAppointmentsView records={records} doctor={doctor} onSaved={saveRecord}
            onStartConsultation={handleStartConsultation}
            onOpenPrescription={handleOpenPrescription}
          />
        );

      case 'my-patients':
        return (
          <DoctorPatientsView patients={patients}
            onOpenConsultation={handleStartConsultation}
            onOpenPrescription={handleOpenPrescription}
          />
        );

      case 'patient-queue':
        return (
          <DoctorQueueView queue={queue} onSaved={saveRecord}
            onStartConsultation={handleStartConsultation}
          />
        );

      case 'consultations':
        return <DoctorConsultationsView initialPatient={activePatientForConsult} onAppointmentSaved={saveRecord} />;

      case 'clinical-records':
        return <DoctorClinicalRecordsView />;

      case 'prescriptions':
        return (
          <DoctorPrescriptionsView
            initialPatient={activePatientForRx}
          />
        );

      case 'lab-investigations':
        return <DoctorLabInvestigationsView />;

      case 'radiology-results':
        return <DoctorRadiologyResultsView />;

      case 'my-inpatients':
        return <DoctorInpatientsView />;

      case 'referrals':
        return <DoctorReferralsView />;

      case 'my-schedule':
        return <DoctorScheduleView />;

      case 'clinical-tasks':
        return <DoctorTasksView />;

      case 'notifications':
        return <DoctorNotificationsView />;

      case 'my-reports':
        return <DoctorReportsView />;

      case 'profile-settings':
        return <DoctorProfileSettingsView />;

      default:
        return (
          <DoctorDashboardHome appointments={todaysRecords.map(mapApiToDoctorAppointment)} queue={queue} patientCount={patients.length} doctor={doctor}
            onNavigate={(mod) => navigateToModule(mod)}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#F1F3F6] flex font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Superadmin-Style Doctor Portal Sidebar */}
      <DoctorSidebar counts={loadState === 'ready' ? {
          'my-appointments': records.length, 'my-patients': patients.length, 'patient-queue': queue.filter(a => a.status !== 'Completed').length,
        } : {}}
        currentModule={currentModule}
        onSelectModule={(mod) => navigateToModule(mod)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        onExpandDesktop={() => setSidebarCollapsed(false)}
        isOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onSwitchRole={onSwitchRole}
        onGoHome={onGoHome}
      />

      {/* Main Content Area matching Superadmin Full-Width layout */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${
          sidebarCollapsed ? 'lg:pl-[68px]' : 'lg:pl-64'
        }`}
      >
        <DoctorTopbar doctor={doctor}
          currentModule={currentModule}
          onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
          onToggleMobileSidebar={() => setMobileSidebarOpen(true)}
          onSelectModule={(mod) => navigateToModule(mod)}
          onSwitchRole={onSwitchRole}
          onGoHome={onGoHome}
        />

        {/* Full-Width Main Workstation Body without any max-width constraints */}
        <main className="w-full max-w-none p-2 sm:p-2.5 space-y-2 min-w-0 overflow-x-hidden flex-1">
          {loadState !== 'ready' && ['dashboard', 'my-appointments', 'my-patients', 'patient-queue'].includes(currentModule)
            ? <p role="status" className="p-4 text-sm">{loadState === 'loading' ? 'Loading doctor records…' : 'Could not load doctor records. Retrying…'}</p>
            : renderModuleContent()}
        </main>
      </div>
    </div>
  );
};
