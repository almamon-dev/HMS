import React from 'react';
import {
  Printer,
  X,
  CheckCircle2,
  Calendar,
  Clock,
  MapPin,
  UserCheck,
  QrCode,
  Phone,
  Stethoscope,
} from 'lucide-react';
import type { AppointmentRecord } from '../../services/appointmentApi';

interface AppointmentTicketSlipProps {
  appointment: AppointmentRecord;
  onClose?: () => void;
  inline?: boolean;
}

export const AppointmentTicketSlip: React.FC<AppointmentTicketSlipProps> = ({
  appointment,
  onClose,
  inline = false,
}) => {
  const handlePrint = () => {
    window.print();
  };

  const statusTone =
    appointment.status === 'Cancelled'
      ? 'bg-rose-50 text-rose-700 border-rose-200'
      : appointment.status === 'Completed'
        ? 'bg-slate-100 text-slate-700 border-slate-300'
        : appointment.status === 'In Chamber' || appointment.status === 'In Consultation'
          ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
          : 'bg-teal-50 text-[#006a4e] border-teal-200';

  const card = (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden max-w-xl w-full print:shadow-none print:border-slate-400">
      {/* Top Hospital Ticket Header */}
      <div className="bg-gradient-to-r from-[#0c2e4b] to-[#006a4e] text-white px-6 py-4 flex items-center justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-emerald-200 font-semibold">
            CareDirect Hospital • OPD Queue Ticket
          </p>
          <h3 className="text-lg font-bold tracking-tight mt-0.5">
            {appointment.ticket_no}
          </h3>
        </div>
        <div className="flex items-center gap-3">
          <div className="bg-white text-[#0c2e4b] rounded-xl px-3.5 py-2 text-center shadow-sm">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Token
            </span>
            <span className="block text-xl font-extrabold leading-tight">
              {appointment.token_serial}
            </span>
          </div>
          {onClose && !inline && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition print:hidden"
              aria-label="Close ticket modal"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Ticket Body */}
      <div className="p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-dashed border-slate-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-[#006a4e]" />
            <span className="text-sm font-semibold text-slate-800">
              {appointment.visit_type}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${statusTone}`}
            >
              {appointment.status}
            </span>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
              {appointment.priority}
            </span>
          </div>
        </div>

        {/* Patient & Doctor Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Patient Details
            </p>
            <p className="font-bold text-slate-900 flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-[#006a4e]" />
              {appointment.patient_name}
            </p>
            <p className="text-xs text-slate-600 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-slate-400" />
              {appointment.phone}
            </p>
            <p className="text-xs text-slate-500">
              UHID: <span className="font-mono font-semibold text-slate-700">{appointment.patient_uhid || 'Walk-In'}</span>
              {appointment.age ? ` • ${appointment.age} yrs` : ''}
              {appointment.gender ? ` • ${appointment.gender}` : ''}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Consultant & Chamber
            </p>
            <p className="font-bold text-slate-900 flex items-center gap-1.5">
              <Stethoscope className="w-4 h-4 text-[#0c2e4b]" />
              {appointment.doctor_name}
            </p>
            <p className="text-xs font-medium text-[#006a4e]">
              {appointment.department}
            </p>
            <p className="text-xs text-slate-600 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-slate-400" />
              {appointment.chamber_room || 'OPD Desk'} • {appointment.branch_name}
            </p>
          </div>
        </div>

        {/* Date / Slot / Fee Bar */}
        <div className="grid grid-cols-3 gap-3 p-3.5 rounded-xl bg-[#f0f7f4] border border-[#cde5da] text-center">
          <div>
            <p className="text-[11px] font-semibold text-slate-500 flex items-center justify-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-[#006a4e]" /> Date
            </p>
            <p className="text-sm font-bold text-slate-900 mt-0.5">
              {appointment.appointment_date}
            </p>
          </div>
          <div className="border-x border-[#cde5da]">
            <p className="text-[11px] font-semibold text-slate-500 flex items-center justify-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#006a4e]" /> Slot
            </p>
            <p className="text-sm font-bold text-slate-900 mt-0.5">
              {appointment.slot_time}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-500">Fee</p>
            <p className="text-sm font-bold text-slate-900 mt-0.5">
              ৳{Number(appointment.fee_amount || 0).toLocaleString()}{' '}
              <span className="text-[10px] font-semibold text-[#006a4e]">
                ({appointment.payment_status})
              </span>
            </p>
          </div>
        </div>

        {/* Verification QR Footer */}
        <div className="flex items-center justify-between gap-4 pt-3 border-t border-dashed border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
              <QrCode className="w-8 h-8" />
            </div>
            <div className="text-xs text-slate-500 leading-relaxed">
              <p className="font-semibold text-slate-700">
                Show this Ticket / Token at OPD Reception
              </p>
              <p>Arrive 15 mins before your scheduled slot.</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0c2e4b] text-white text-xs font-bold hover:bg-[#13426b] transition shrink-0 print:hidden"
          >
            <Printer className="w-4 h-4" />
            Print Ticket
          </button>
        </div>
      </div>
    </div>
  );

  if (inline) {
    return card;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4 print:bg-white print:p-0">
      {card}
    </div>
  );
};

