import type { ReactNode } from 'react';
import { Activity, ArrowLeft, Phone, ShieldCheck } from 'lucide-react';
import { HospitalLogo } from '../common/HospitalLogo';

interface PortalFormLayoutProps {
  children: ReactNode;
  onBack: () => void;
  backLabel?: string;
  wide?: boolean;
}

export function PortalFormLayout({ children, onBack, backLabel, wide = false }: PortalFormLayoutProps) {
  return (
    <div className="min-h-screen bg-[#f8faf9] grid grid-cols-1 lg:grid-cols-12 font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Left Column: Hospital Brand Showcase */}
      <aside className={`hidden lg:flex ${wide ? 'lg:col-span-4' : 'lg:col-span-5'} bg-gradient-to-br from-[#003b2a] via-[#006a4e] to-[#008ba8] text-white p-10 xl:p-12 flex-col justify-between relative overflow-hidden`}>
        <div
          aria-hidden="true"
          className="absolute -right-24 -bottom-24 w-80 h-80 rounded-full bg-white/5 pointer-events-none"
        />

        {/* Top Navigation + Brand Logo */}
        <div className="space-y-10 relative z-10">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-100 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{backLabel ?? "Back to Hospital Website"}</span>
          </button>

          <HospitalLogo
            size="lg"
            theme="dark"
            title="Green Life Hospital"
            subtitle="Clinical ERP & Healthcare Portal"
          />

          <div className="space-y-4 max-w-md pt-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[3px] bg-white/15 text-emerald-100 text-[11px] font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 text-cyan-200" />
              <span>Unified HMS Portal Suite</span>
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight leading-snug">
              Role-Based Hospital &amp; Clinical Workspace
            </h1>

            <p className="text-sm text-emerald-50/85 leading-relaxed">
              Sign in once to access dedicated dashboards across administration,
              OPD consultations, nursing stations, pharmacy, pathology, imaging,
              accounts, and front-desk reception.
            </p>
          </div>
        </div>

        {/* Bottom Highlights */}
        <div className="space-y-4 relative z-10 pt-8 border-t border-white/15">
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className="bg-white/10 rounded-[3px] p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-cyan-200">
                <Activity className="w-3.5 h-3.5" />
                <span>Real-Time HMS</span>
              </div>
              <p className="text-[11px] text-emerald-100/85">
                OPD, IPD, PACS &amp; Pharmacy synchronized
              </p>
            </div>

            <div className="bg-white/10 rounded-[3px] p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-cyan-200">
                <Phone className="w-3.5 h-3.5" />
                <span>Hotline 10678</span>
              </div>
              <p className="text-[11px] text-emerald-100/85">
                Dhanmondi • Uttara • Mirpur Campuses
              </p>
            </div>
          </div>

          <p className="text-[11px] text-emerald-100/70">
            &copy; {new Date().getFullYear()} Green Hospital of Bangladesh. All
            rights reserved.
          </p>
        </div>
      </aside>

      {/* Right Column: Clean Login Form + Quick Demo Login Grid */}
      <main className={`${wide ? 'lg:col-span-8' : 'lg:col-span-7'} flex flex-col justify-center px-6 py-8 sm:px-12 bg-white lg:bg-[#f8faf9]`}>
        <div className={`w-full ${wide ? 'max-w-6xl' : 'max-w-[580px]'} mx-auto bg-white lg:rounded-[3px] lg:border lg:border-slate-200/90 lg:shadow-xs sm:p-8 lg:p-9 space-y-6`}>
          {/* Mobile Back & Mini Brand */}
          <div className="flex items-center justify-between lg:hidden pb-2 border-b border-slate-100">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#006a4e]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{backLabel ?? "Back to Home"}</span>
            </button>
            <span className="text-xs font-extrabold text-[#006a4e]">
              GREEN HOSPITAL
            </span>
          </div>

          {children}
        </div>
      </main>
    </div>
  );
}
