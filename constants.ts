
import { Employee, Shift } from './types';

// Switching to ESTRADA (Lead) to show Manager Dashboard features
export const CURRENT_USER_ID = 'lead-01'; 

export const MOCK_EMPLOYEES: Employee[] = [
  // TRAVELER Group
  { id: 'trav-01', name: 'DELOIS', role: 'TRAVELER', group: 'TRAVELER', status: 'CONTRACT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=dels', skills: ['X-Ray'] },
  { id: 'trav-02', name: 'JOHN A.', role: 'TRAVELER', group: 'TRAVELER', status: 'CONTRACT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=jona', skills: ['X-Ray'] },
  { id: 'trav-03', name: 'KRISST', role: 'TRAVELER', group: 'TRAVELER', status: 'CONTRACT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=kris', skills: ['X-Ray'] },
  { id: 'trav-04', name: 'KEREN', role: 'TRAVELER', group: 'TRAVELER', status: 'CONTRACT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=keren', skills: ['X-Ray'] },
  { id: 'trav-05', name: 'ARTUR', role: 'TRAVELER', group: 'TRAVELER', status: 'CONTRACT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=artur', skills: ['X-Ray'] },
  { id: 'trav-06', name: 'MATT', role: 'TRAVELER', group: 'TRAVELER', status: 'CONTRACT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=matt', skills: ['X-Ray'] },
  { id: 'trav-07', name: 'MICHAEL', role: 'TRAVELER', group: 'TRAVELER', status: 'CONTRACT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=mike', skills: ['X-Ray'] },
  
  // STAFF Group
  { id: 'staff-01', name: 'BARELA', role: 'EMPLOYEE', group: 'STAFF', status: 'FT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=bar', skills: ['X-Ray'] },
  { id: 'staff-02', name: 'BARILI', role: 'EMPLOYEE', group: 'STAFF', status: 'FT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=bari', skills: ['X-Ray'] },
  { id: 'staff-03', name: 'BELTRAN', role: 'EMPLOYEE', group: 'STAFF', status: 'FT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=bel', skills: ['X-Ray'] },
  { id: 'staff-04', name: 'CARDENAS', role: 'EMPLOYEE', group: 'STAFF', status: 'FT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=card', skills: ['X-Ray'] },
  
  // LEAD Group
  { id: 'lead-01', name: 'ESTRADA', role: 'LEAD', group: 'LEAD', status: 'FT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=est', skills: ['Management', 'X-Ray'] },
  { id: 'lead-02', name: 'SEPULVEDA', role: 'LEAD', group: 'LEAD', status: 'FT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=sep', skills: ['Management', 'X-Ray'] },
  { id: 'mgr-01', name: 'THOMPSON', role: 'MANAGER', group: 'MANAGEMENT', status: 'FT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=thomp', skills: ['Management', 'Administration'] },
  
  // CI Group
  { id: 'ci-01', name: 'SALAZAR', role: 'CI', group: 'CI', status: 'FT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=sal', skills: ['X-Ray'] },
  { id: 'ci-02', name: 'CHAVEZ', role: 'CI', group: 'CI', status: 'FT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=cha', skills: ['X-Ray'] },
  
  // EVENING / NIGHTS
  { id: 'eve-01', name: 'BUCKELHEIDE', role: 'EMPLOYEE', group: 'EVENING', status: 'FT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=buck', skills: ['X-Ray'] },
  { id: 'night-01', name: 'LEAL', role: 'EMPLOYEE', group: 'NIGHTS', status: 'FT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=leal', skills: ['X-Ray'] },
  { id: 'night-02', name: 'RICKS', role: 'EMPLOYEE', group: 'NIGHTS', status: 'FT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=rick', skills: ['X-Ray'] },
  
  // PER DIEM
  { id: 'pd-01', name: 'JANG', role: 'PER_DIEM', group: 'PER DIEM', status: 'PT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=jang', skills: ['X-Ray'] },
  { id: 'pd-02', name: 'SPECKERT', role: 'PER_DIEM', group: 'PER DIEM', status: 'PT', department: 'Radiology', avatar: 'https://i.pravatar.cc/150?u=spec', skills: ['X-Ray'] },
];

export const MANIFEST_START_DATE = '2026-05-18';

const generateManifestShifts = (): Shift[] => {
  const shifts: Shift[] = [];
  const startDay = new Date(MANIFEST_START_DATE + 'T00:00:00'); 
  
  const shiftTimes = ['7:30-4P', '8:30-5P', '9-5:30P', '10-6:30P', '3-11:30P', '4P-12:30A', '11-7:30A'];
  const codes = ['VSC', 'MPC', 'DTN/VMC', 'ELM/MJ', 'DTN'];

  MOCK_EMPLOYEES.forEach((emp, empIdx) => {
    for (let week = 0; week < 6; week++) {
      const daysOffInWeek = [0, 6]; 
      
      if (emp.group === 'TRAVELER' || emp.group === 'NIGHTS' || emp.group === 'PER DIEM') {
        const d1 = Math.floor(Math.random() * 7);
        let d2 = Math.floor(Math.random() * 7);
        while (d2 === d1) d2 = Math.floor(Math.random() * 7);
        daysOffInWeek[0] = d1;
        daysOffInWeek[1] = d2;
      }

      for (let day = 0; day < 7; day++) {
        const d = (week * 7) + day;
        const currentDate = new Date(startDay);
        currentDate.setDate(startDay.getDate() + d);
        const dateStr = currentDate.toISOString().split('T')[0];
        
        const shift: Partial<Shift> = {
          id: `s-${dateStr}-${emp.id}`,
          employeeId: emp.id,
          date: dateStr,
          location: 'Main Hospital',
          type: 'Day'
        };

        if (daysOffInWeek.includes(day)) {
          shift.status = 'OFF';
          shift.type = 'Special';
        } else {
          const rand = Math.random();
          const isLead = emp.role === 'LEAD';

          if (!isLead && rand < 0.05) {
            shift.status = 'VAC';
            shift.type = 'Special';
          } else if (!isLead && rand < 0.07) {
            shift.status = 'SL';
            shift.type = 'Special';
          } else if (day === 1 && week === 0) { 
            shift.status = 'HOLIDAY';
            shift.type = 'Special';
          } else {
            shift.displayTime = shiftTimes[empIdx % shiftTimes.length];
            shift.code = codes[empIdx % codes.length];
            if (emp.role === 'CI') shift.type = 'Special';
            // Determine type based on displayTime
            if (shift.displayTime.includes('3-') || shift.displayTime.includes('4P')) shift.type = 'Evening';
            else if (shift.displayTime.includes('11-')) shift.type = 'Night';
            else shift.type = 'Day';
          }
        }
        shifts.push(shift as Shift);
      }
    }
  });

  return shifts;
};

export const MOCK_SHIFTS: Shift[] = generateManifestShifts();

export const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
