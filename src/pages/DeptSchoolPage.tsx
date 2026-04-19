import { useState, useMemo } from 'react';
import { useAppContext } from '../contexts/AppContext';
import { useSchools, useStudents, useStudentPairings, useStudentCompetencies, useCreateSchool, useCreateStudent, useCreateStudentPairing } from '../hooks/useQueries';
import type { StudentStatus, CompetencyStatus } from '../../types';

const STATUS_COLORS: Record<StudentStatus, string> = {
  ACTIVE: 'bg-emerald-100 text-emerald-700',
  COMPLETED: 'bg-blue-100 text-blue-700',
  WITHDRAWN: 'bg-slate-200 text-slate-500',
  ON_HOLD: 'bg-amber-100 text-amber-700',
};

const COMP_COLORS: Record<CompetencyStatus, string> = {
  NOT_STARTED: 'bg-slate-100 text-slate-400',
  IN_PROGRESS: 'bg-amber-100 text-amber-600',
  PENDING_SIGNOFF: 'bg-amber-100 text-amber-600',
  SIGNED_OFF: 'bg-emerald-100 text-emerald-700',
  COMPETENT: 'bg-emerald-100 text-emerald-700',
  NEEDS_REVIEW: 'bg-red-100 text-red-600',
};

export default function DeptSchoolPage() {
  const { isSupervisor, employees } = useAppContext();
  const { data: schools = [] } = useSchools();
  const { data: students = [] } = useStudents();
  const { data: pairings = [] } = useStudentPairings();
  const { data: competencies = [] } = useStudentCompetencies('');
  const createSchool = useCreateSchool();
  const createStudent = useCreateStudent();
  const createPairing = useCreateStudentPairing();

  const [tab, setTab] = useState<'students' | 'schools' | 'pairings'>('students');
  const [showForm, setShowForm] = useState(false);

  const [studentForm, setStudentForm] = useState({ name: '', schoolId: '', startDate: '', endDate: '' });
  const [schoolForm, setSchoolForm] = useState({ name: '', programType: '', contactName: '', contactEmail: '', contactPhone: '' });
  const [pairingForm, setPairingForm] = useState({ studentId: '', ciEmployeeId: '', startDate: '', endDate: '' });

  const ciEmployees = useMemo(() => employees.filter(e => e.role === 'CI'), [employees]);

  const handleCreateStudent = () => {
    if (!studentForm.name || !studentForm.schoolId || !studentForm.startDate) return;
    createStudent.mutate({
      name: studentForm.name,
      schoolId: studentForm.schoolId,
      startDate: studentForm.startDate,
      endDate: studentForm.endDate || undefined,
      status: 'ACTIVE',
    }, { onSuccess: () => { setShowForm(false); setStudentForm({ name: '', schoolId: '', startDate: '', endDate: '' }); } });
  };

  const handleCreateSchool = () => {
    if (!schoolForm.name) return;
    createSchool.mutate({
      name: schoolForm.name,
      programType: schoolForm.programType || undefined,
      contactName: schoolForm.contactName || undefined,
      contactEmail: schoolForm.contactEmail || undefined,
      contactPhone: schoolForm.contactPhone || undefined,
      isActive: true,
    }, { onSuccess: () => { setShowForm(false); setSchoolForm({ name: '', programType: '', contactName: '', contactEmail: '', contactPhone: '' }); } });
  };

  const handleCreatePairing = () => {
    if (!pairingForm.studentId || !pairingForm.ciEmployeeId || !pairingForm.startDate) return;
    createPairing.mutate({
      studentId: pairingForm.studentId,
      techId: pairingForm.ciEmployeeId,
      ciEmployeeId: pairingForm.ciEmployeeId,
      date: pairingForm.startDate,
      startDate: pairingForm.startDate,
      endDate: pairingForm.endDate || undefined,
    }, { onSuccess: () => { setShowForm(false); setPairingForm({ studentId: '', ciEmployeeId: '', startDate: '', endDate: '' }); } });
  };

  const tabs = [
    { id: 'students' as const, label: 'Students', count: students.filter(s => s.status === 'ACTIVE').length, icon: 'fa-user-graduate' },
    { id: 'schools' as const, label: 'Schools', count: schools.length, icon: 'fa-school' },
    { id: 'pairings' as const, label: 'CI Pairings', count: pairings.length, icon: 'fa-people-arrows' },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between border-b border-slate-200 pb-4">
        <div>
          <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tighter">Clinical Education</h3>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Schools, students & clinical instructor pairings</p>
        </div>
        {isSupervisor && (
          <button onClick={() => setShowForm(!showForm)}
            className="px-4 py-2 bg-teal-600 text-white rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-teal-700 transition-all">
            <i className="fa-solid fa-plus mr-1"></i> Add {tab === 'schools' ? 'School' : tab === 'pairings' ? 'Pairing' : 'Student'}
          </button>
        )}
      </div>

      <div className="flex gap-2">
        {tabs.map(t => (
          <button key={t.id} onClick={() => { setTab(t.id); setShowForm(false); }}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${tab === t.id ? 'bg-teal-600 text-white shadow-lg' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>
            <i className={`fa-solid ${t.icon}`}></i> {t.label}
            <span className={`px-1.5 py-0.5 rounded-full text-[8px] ${tab === t.id ? 'bg-white/20' : 'bg-slate-200'}`}>{t.count}</span>
          </button>
        ))}
      </div>

      {/* Student form */}
      {showForm && tab === 'students' && (
        <div className="p-5 bg-white rounded-2xl border border-teal-200 space-y-4">
          <h4 className="text-[10px] font-black text-teal-600 uppercase tracking-widest">New Student</h4>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <input value={studentForm.name} onChange={e => setStudentForm(f => ({ ...f, name: e.target.value }))}
              placeholder="Student name" className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold" />
            <select value={studentForm.schoolId} onChange={e => setStudentForm(f => ({ ...f, schoolId: e.target.value }))}
              className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold">
              <option value="">Select School</option>
              {schools.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <input type="date" value={studentForm.startDate} onChange={e => setStudentForm(f => ({ ...f, startDate: e.target.value }))}
              className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold" />
            <div className="flex gap-2">
              <button onClick={handleCreateStudent} disabled={createStudent.isPending}
                className="flex-1 px-3 py-2 bg-teal-600 text-white rounded-lg text-[10px] font-black uppercase hover:bg-teal-700 disabled:opacity-50">Add</button>
              <button onClick={() => setShowForm(false)} className="px-3 py-2 text-slate-400 text-[10px] font-black uppercase">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* School form */}
      {showForm && tab === 'schools' && (
        <div className="p-5 bg-white rounded-2xl border border-teal-200 space-y-4">
          <h4 className="text-[10px] font-black text-teal-600 uppercase tracking-widest">New School</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input value={schoolForm.name} onChange={e => setSchoolForm(f => ({ ...f, name: e.target.value }))}
              placeholder="School name" className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold" />
            <input value={schoolForm.programType} onChange={e => setSchoolForm(f => ({ ...f, programType: e.target.value }))}
              placeholder="Program type" className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold" />
            <input value={schoolForm.contactName} onChange={e => setSchoolForm(f => ({ ...f, contactName: e.target.value }))}
              placeholder="Contact name" className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input value={schoolForm.contactEmail} onChange={e => setSchoolForm(f => ({ ...f, contactEmail: e.target.value }))}
              placeholder="Contact email" type="email" className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold" />
            <input value={schoolForm.contactPhone} onChange={e => setSchoolForm(f => ({ ...f, contactPhone: e.target.value }))}
              placeholder="Contact phone" className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold" />
            <div className="flex gap-2">
              <button onClick={handleCreateSchool} disabled={createSchool.isPending}
                className="flex-1 px-3 py-2 bg-teal-600 text-white rounded-lg text-[10px] font-black uppercase hover:bg-teal-700 disabled:opacity-50">Add</button>
              <button onClick={() => setShowForm(false)} className="px-3 py-2 text-slate-400 text-[10px] font-black uppercase">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Pairing form */}
      {showForm && tab === 'pairings' && (
        <div className="p-5 bg-white rounded-2xl border border-teal-200 space-y-4">
          <h4 className="text-[10px] font-black text-teal-600 uppercase tracking-widest">New CI Pairing</h4>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <select value={pairingForm.studentId} onChange={e => setPairingForm(f => ({ ...f, studentId: e.target.value }))}
              className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold">
              <option value="">Select Student</option>
              {students.filter(s => s.status === 'ACTIVE').map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <select value={pairingForm.ciEmployeeId} onChange={e => setPairingForm(f => ({ ...f, ciEmployeeId: e.target.value }))}
              className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold">
              <option value="">Select CI</option>
              {ciEmployees.map(ci => <option key={ci.id} value={ci.id}>{ci.name}</option>)}
            </select>
            <input type="date" value={pairingForm.startDate} onChange={e => setPairingForm(f => ({ ...f, startDate: e.target.value }))}
              className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold" />
            <div className="flex gap-2">
              <button onClick={handleCreatePairing} disabled={createPairing.isPending}
                className="flex-1 px-3 py-2 bg-teal-600 text-white rounded-lg text-[10px] font-black uppercase hover:bg-teal-700 disabled:opacity-50">Pair</button>
              <button onClick={() => setShowForm(false)} className="px-3 py-2 text-slate-400 text-[10px] font-black uppercase">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Students tab */}
      {tab === 'students' && (
        <div className="space-y-3">
          {students.length === 0 ? (
            <div className="p-16 text-center bg-white rounded-2xl border border-slate-200">
              <i className="fa-solid fa-user-graduate text-4xl text-slate-100 mb-4"></i>
              <p className="text-slate-400 text-sm">No students registered.</p>
            </div>
          ) : students.map(s => {
            const school = schools.find(sc => sc.id === s.schoolId);
            const myPairings = pairings.filter(p => p.studentId === s.id);
            const myComps = competencies.filter(c => c.studentId === s.id);
            const completedComps = myComps.filter(c => c.status === 'COMPETENT').length;
            return (
              <div key={s.id} className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-600 flex items-center justify-center font-black text-sm">
                    {s.name.charAt(0)}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${STATUS_COLORS[s.status]}`}>{s.status}</span>
                      <span className="text-sm font-black text-slate-800">{s.name}</span>
                    </div>
                    <p className="text-[10px] text-slate-400 font-bold">
                      {school?.name || 'Unknown School'} · {s.startDate} → {s.endDate || 'Ongoing'}
                    </p>
                  </div>
                </div>
                {myPairings.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-2">
                    {myPairings.map(p => {
                      const ci = employees.find(e => e.id === (p.ciEmployeeId || p.techId));
                      return (
                        <span
                          key={p.id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-lg text-[10px] font-bold border border-indigo-100"
                          title={ci ? `Clinical Instructor: ${ci.name}` : 'Clinical Instructor'}
                        >
                          <i className="fa-solid fa-user-tie"></i>
                          <span className="text-slate-500 font-semibold uppercase tracking-wide">Student:</span>
                          <span>{s.name}</span>
                          <i className="fa-solid fa-arrow-right text-[8px] opacity-60"></i>
                          <span className="text-slate-500 font-semibold uppercase tracking-wide">CI:</span>
                          <span>{ci?.name || 'Unassigned'}</span>
                        </span>
                      );
                    })}
                  </div>
                )}
                {myComps.length > 0 && (
                  <div className="mt-2">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[9px] text-slate-400 font-bold uppercase">Competencies: {completedComps}/{myComps.length}</span>
                      <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${myComps.length ? (completedComps / myComps.length) * 100 : 0}%` }}></div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {myComps.map(c => (
                        <span key={c.id} className={`px-1.5 py-0.5 rounded text-[8px] font-bold ${COMP_COLORS[c.status]}`}>
                          {c.competencyName}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Schools tab */}
      {tab === 'schools' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {schools.length === 0 ? (
            <div className="md:col-span-2 p-16 text-center bg-white rounded-2xl border border-slate-200">
              <i className="fa-solid fa-school text-4xl text-slate-100 mb-4"></i>
              <p className="text-slate-400 text-sm">No schools registered.</p>
            </div>
          ) : schools.map(s => (
            <div key={s.id} className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center">
                  <i className="fa-solid fa-school"></i>
                </div>
                <div>
                  <p className="text-sm font-black text-slate-800">{s.name}</p>
                  {s.programType && <p className="text-[10px] text-slate-400 font-bold">{s.programType}</p>}
                </div>
                <span className={`ml-auto px-2 py-0.5 rounded text-[8px] font-black uppercase ${s.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-400'}`}>
                  {s.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              {(s.contactName || s.contactEmail || s.contactPhone) && (
                <div className="text-[10px] text-slate-500 space-y-0.5">
                  {s.contactName && <p><i className="fa-solid fa-user mr-1"></i>{s.contactName}</p>}
                  {s.contactEmail && <p><i className="fa-solid fa-envelope mr-1"></i>{s.contactEmail}</p>}
                  {s.contactPhone && <p><i className="fa-solid fa-phone mr-1"></i>{s.contactPhone}</p>}
                </div>
              )}
              <p className="text-[9px] text-slate-400 mt-2 font-bold">
                {students.filter(st => st.schoolId === s.id && st.status === 'ACTIVE').length} active students
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Pairings tab */}
      {tab === 'pairings' && (
        <div className="space-y-3">
          {pairings.length === 0 ? (
            <div className="p-16 text-center bg-white rounded-2xl border border-slate-200">
              <i className="fa-solid fa-people-arrows text-4xl text-slate-100 mb-4"></i>
              <p className="text-slate-400 text-sm">No CI pairings configured.</p>
            </div>
          ) : pairings.map(p => {
            const student = students.find(s => s.id === p.studentId);
            const ci = employees.find(e => e.id === (p.ciEmployeeId || p.techId));
            return (
              <div key={p.id} className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
                  <i className="fa-solid fa-people-arrows"></i>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 text-sm font-black text-slate-800 flex-wrap">
                    <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wide">Student:</span>
                    <span>{student?.name || 'Unknown'}</span>
                    <i className="fa-solid fa-arrow-right text-[10px] text-slate-300 mx-1"></i>
                    <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wide">CI:</span>
                    <span className="text-indigo-600">{ci?.name || 'Unassigned'}</span>
                  </div>
                  <p className="text-[10px] text-slate-400 font-bold">{p.startDate || p.date} → {p.endDate || 'Ongoing'}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
