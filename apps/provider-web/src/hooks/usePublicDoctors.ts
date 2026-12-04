import { useEffect, useState } from 'react';
import { fetchPublicDoctors, type DoctorRecord } from '../services/doctorApi';

export function usePublicDoctors() {
  const [doctors, setDoctors] = useState<DoctorRecord[]>([]);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    fetchPublicDoctors().then(result => {
      if (active) setDoctors(result.doctors);
    }).catch(() => {
      if (active) setError('Could not load the doctor directory.');
    });
    return () => { active = false; };
  }, []);
  return { doctors, error };
}
