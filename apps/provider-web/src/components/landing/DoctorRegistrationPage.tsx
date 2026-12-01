import { useState, type FormEvent, type InputHTMLAttributes } from 'react';
import { Check, ChevronLeft, ChevronRight, Save } from 'lucide-react';
import './DoctorRegistrationPage.css';
import { PortalFormLayout } from './PortalFormLayout';
import { registerDoctorAccount } from '../../services/doctorApi';
import { DropdownSelect } from '../common/DropdownSelect';
import { Input } from '../common/Input';

const departments = ['Cardiology', 'Neurology', 'Medicine', 'Orthopedics', 'Gynecology', 'Pediatrics', 'Dermatology', 'ENT & Head-Neck'];
const designations = ['Consultant', 'Senior Consultant', 'Assistant Professor', 'Associate Professor', 'Professor'];
const steps = ['Contact & account', 'Professional details', 'Upload documents', 'Review'];
const initial = {
  name: '', phone: '', bmdc_number: '', qualification: '', institution: '', graduation_year: '',
  department: '', designation: '', experience_years: '', email: '', password: '',
};
const button = 'inline-flex items-center justify-center gap-1 rounded-[3px] px-3 py-2 text-sm font-semibold text-white disabled:opacity-45';

interface DoctorRegistrationPageProps {
  onBack: (email?: string) => void;
  onLogout?: () => void;
}

export function DoctorRegistrationPage({ onBack, onLogout }: DoctorRegistrationPageProps) {
  const [data, setData] = useState(initial);
  const [documents, setDocuments] = useState<{ bmdc_certificate?: File; degree_certificate?: File }>({});
  const [step, setStep] = useState(0);
  const [submittedEmail, setSubmittedEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const last = step === steps.length - 1;

  function field(key: keyof typeof initial, label: string, props: InputHTMLAttributes<HTMLInputElement> = {}) {
    return <Input {...props} required name={key} label={label + ' *'} value={data[key]}
      onChange={event => setData({ ...data, [key]: event.target.value })} />;
  }

  async function advance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError('');
    if (!last) {
      setStep(step + 1);
      return;
    }
    if (!documents.bmdc_certificate || !documents.degree_certificate) {
      setStep(2);
      setError('Please attach both certificates.');
      return;
    }
    setBusy(true);
    try {
      await registerDoctorAccount({
        ...data, bmdc_certificate: documents.bmdc_certificate, degree_certificate: documents.degree_certificate,
        graduation_year: Number(data.graduation_year), experience_years: Number(data.experience_years),
      });
      setSubmittedEmail(data.email.trim());
      setData(initial);
      setDocuments({});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PortalFormLayout wide onBack={() => onBack(submittedEmail)} backLabel="Back to sign in">
      <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Doctor registration</h1>
      {submittedEmail ? (
        <div className="space-y-4">
          <p role="status" className="text-sm text-[#006a4e]">Application submitted. You can sign in after a hospital administrator verifies your account.</p>
          <button type="button" className={button + ' bg-[#006a4e]'} onClick={onLogout ?? (() => onBack(submittedEmail))}>
            {onLogout ? 'Log out' : 'Back to sign in'}
          </button>
        </div>
      ) : (
        <form onSubmit={advance} className="doctor-registration-form space-y-6">
          <ol aria-label="Application progress" className="relative grid grid-cols-4">
            <li aria-hidden="true" role="presentation" className="absolute inset-x-[12.5%] top-4 h-1 bg-emerald-100">
              <div className="h-full bg-[#006a4e]" style={{ width: (step / (steps.length - 1)) * 100 + '%' }} />
            </li>
            {steps.map((label, i) => (
              <li key={label} aria-current={i === step ? 'step' : undefined} className="relative flex flex-col items-center gap-2 text-center text-[10px] sm:text-xs">
                <span className={'grid size-9 place-items-center rounded-full font-bold ' + (i <= step ? 'bg-[#006a4e] text-white' : 'bg-emerald-50 text-emerald-800')}>
                  {i < step ? <Check size={15} aria-label="Complete" /> : i + 1}
                </span>
                <span className={i === step ? 'font-semibold text-[#006a4e]' : 'text-slate-600'}>{label}</span>
              </li>
            ))}
          </ol>
          <fieldset key={step} hidden={step === 2} className="min-w-0">
            <legend className="sr-only">{steps[step]}</legend>
            <div className="doctor-registration-fields grid gap-4">
              {step === 0 && <>
                {field('name', 'Full name', { autoComplete: 'name', minLength: 3, maxLength: 120 })}
                {field('phone', 'Contact number', { type: 'tel', autoComplete: 'tel', maxLength: 40 })}
                {field('email', 'Login email', { type: 'email', autoComplete: 'email', maxLength: 150 })}
                {field('password', 'Password', { type: 'password', autoComplete: 'new-password', minLength: 6, maxLength: 100, placeholder: 'At least 6 characters' })}
              </>}
              {step === 1 && <>
                {field('bmdc_number', 'BMDC registration number', { maxLength: 50 })}
                {field('qualification', 'Medical qualification', { placeholder: 'e.g. MBBS', maxLength: 120 })}
                {field('institution', 'Awarding institution', { maxLength: 160 })}
                {field('graduation_year', 'Graduation year', { type: 'number', min: 1900, max: new Date().getFullYear() })}
                <DropdownSelect native size="md" width="w-full" label="Department *" options={departments} value={data.department}
                  onChange={department => setData({ ...data, department })} required />
                <DropdownSelect native size="md" width="w-full" label="Designation *" options={designations} value={data.designation}
                  onChange={designation => setData({ ...data, designation })} required />
                {field('experience_years', 'Years of clinical experience', { type: 'number', min: 0, max: 70 })}
              </>}
              {last && <dl className="col-span-full grid gap-x-5 gap-y-1 text-xs sm:grid-cols-2">
                {Object.entries({
                  'Full name': data.name, 'Contact number': data.phone, 'BMDC number': data.bmdc_number,
                  Qualification: data.qualification, Institution: data.institution, 'Graduation year': data.graduation_year,
                  Department: data.department, Designation: data.designation, 'Years of experience': data.experience_years, 'Login email': data.email,
                  'BMDC certificate': documents.bmdc_certificate?.name, 'Degree certificate': documents.degree_certificate?.name,
                }).map(([label, value]) => <div key={label} className="min-w-0 py-0.5 leading-5"><dt className="inline text-slate-600">{label} : </dt><dd className="inline font-medium text-slate-900 [overflow-wrap:anywhere]">{value}</dd></div>)}
              </dl>}
            </div>
          </fieldset>
          <fieldset hidden={step !== 2} disabled={step !== 2} className="min-w-0">
            <legend className="sr-only">Upload documents</legend>
            <div className="doctor-registration-fields grid gap-4">
              <p className="col-span-full text-xs text-slate-600">Attach both certificates as PDF, JPG or PNG files, up to 2 MB each.</p>
              {(['bmdc_certificate', 'degree_certificate'] as const).map(key => (
                <Input key={key} type="file" name={key} accept=".pdf,.jpg,.jpeg,.png"
                  label={(key === 'bmdc_certificate' ? 'BMDC certificate' : 'Degree certificate') + ' *'}
                  required={!documents[key]} title={documents[key]?.name}
                  aria-description={documents[key]?.name} onChange={event => {
                    const file = event.target.files?.[0];
                    if (!file) return;
                    if (file.size > 2 * 1024 * 1024 || !['application/pdf', 'image/jpeg', 'image/png'].includes(file.type)) {
                      event.target.value = '';
                      setDocuments(prev => ({ ...prev, [key]: undefined }));
                      setError('Choose a PDF, JPG or PNG file up to 2 MB.');
                      return;
                    }
                    setError('');
                    setDocuments(prev => ({ ...prev, [key]: file }));
                  }} />
              ))}
            </div>
          </fieldset>
          {last && <p className="text-xs text-slate-600">A hospital administrator will review your application before you can sign in.</p>}
          {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" disabled={!step || busy} onClick={() => { setError(''); setStep(step - 1); }} className={button + ' bg-[#497669]'}><ChevronLeft size={15} /> Previous</button>
            {!last ? <button type="submit" className={button + ' bg-[#006a4e]'}>Next <ChevronRight size={15} /></button> :
            <button type="submit" disabled={busy} className={button + ' bg-[#006a4e]'}><Save size={15} />{busy ? 'Submitting…' : 'Submit'}</button>}
          </div>
        </form>
      )}
    </PortalFormLayout>
  );
}
