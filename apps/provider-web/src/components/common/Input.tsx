import { useId, useState, type InputHTMLAttributes } from 'react';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';

type InputProps = InputHTMLAttributes<HTMLInputElement> & { label: string };

export function Input({ label, id, type = 'text', className = '', ...props }: InputProps) {
  const generatedId = useId();
  const [visible, setVisible] = useState(false);
  const password = type === 'password';
  const Icon = password ? Lock : type === 'email' ? Mail : null;
  return (
    <div>
      <label htmlFor={id ?? generatedId} className="mb-1.5 block text-xs font-semibold text-slate-700">{label}</label>
      <div className="relative min-w-0">
        {Icon && <Icon className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />}
        <input {...props} id={id ?? generatedId} type={password && visible ? 'text' : type}
          className={`h-11 w-full rounded-[3px] border border-slate-200 bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:border-[#0094b6] file:mr-2 file:rounded file:bg-emerald-50 file:px-2 file:py-1 file:text-xs file:text-emerald-900 ${type === 'file' ? 'py-2' : ''} ${Icon ? 'pl-10' : 'pl-3'} ${password ? 'pr-10' : 'pr-3'} ${className}`} />
        {password && <button type="button" aria-label={visible ? 'Hide password' : 'Show password'}
          onClick={() => setVisible(!visible)} className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400">
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>}
      </div>
    </div>
  );
}
