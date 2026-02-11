import {
  createContext, useContext, useState, useMemo,
  type ReactNode, type Dispatch, type SetStateAction
} from 'react';
import {
  type Employee, type Shift, type TradeRequest, TradeStatus, type Notification,
  type SwapConfig, type AvailabilityStatus, type TimeOffRequest, type TimeOffType
} from '../../types';
import { CURRENT_USER_ID, MOCK_EMPLOYEES, MOCK_SHIFTS, MANIFEST_START_DATE } from '../../constants';
import { analyzeTradeConflict } from '../../services/geminiService';

/* ── Exported types ────────────────────────────────────── */

export type ViewMode = 'week' | 'month';

export interface RtoForm {
  type: TimeOffType;
  start: string;
  end: string;
  reason: string;
}

export interface ContextMenuState {
  x: number;
  y: number;
  visible: boolean;
  shiftId: string | null;
}

export interface ProposingTradeState {
  targetShiftId: string | null;
  initiatorShiftId: string | null;
}

/* ── Context shape ─────────────────────────────────────── */

export interface AppContextType {
  /* core data */
  shifts: Shift[];
  employees: Employee[];
  trades: TradeRequest[];
  notifications: Notification[];
  swapConfig: SwapConfig;
  setSwapConfig: Dispatch<SetStateAction<SwapConfig>>;
  freeShifts: Shift[];
  timeOffRequests: TimeOffRequest[];

  /* derived */
  currentUser: Employee;
  isManager: boolean;
  visibleDates: Date[];
  groupedEmployees: Record<string, Employee[]>;
  orderedGroupNames: string[];
  coverageMetrics: Record<string, { morning: number; evening: number; night: number }>;
  departmentStats: { totalAssigned: number; openSlots: number; slVacCount: number; totalEmployees: number };

  /* UI state */
  viewMode: ViewMode;
  setViewMode: Dispatch<SetStateAction<ViewMode>>;
  searchTerm: string;
  setSearchTerm: Dispatch<SetStateAction<string>>;

  /* RTO form */
  rtoForm: RtoForm;
  setRtoForm: Dispatch<SetStateAction<RtoForm>>;

  /* modal / menu state */
  editingNotesShiftId: string | null;
  setEditingNotesShiftId: Dispatch<SetStateAction<string | null>>;
  confirmingPickShiftId: string | null;
  assigningShiftId: string | null;
  setAssigningShiftId: Dispatch<SetStateAction<string | null>>;
  proposingTrade: ProposingTradeState;
  setProposingTrade: Dispatch<SetStateAction<ProposingTradeState>>;
  isAnalyzing: boolean;
  tradeAnalysis: { status: string; reasoning: string } | undefined;
  setTradeAnalysis: (a: { status: string; reasoning: string } | undefined) => void;
  contextMenu: ContextMenuState;
  setContextMenu: Dispatch<SetStateAction<ContextMenuState>>;

  /* helpers */
  getEmp: (id: string) => Employee | undefined;
  getStatusIcon: (status: string) => string;
  getShiftCellStyles: (shift: Shift, isMe: boolean) => string;
  getRangeLabel: () => string;

  /* actions */
  navigateDate: (direction: 'prev' | 'next') => void;
  handleRightClick: (e: React.MouseEvent, shiftId: string) => void;
  initiateTrade: (targetShiftId: string) => Promise<void>;
  confirmTrade: () => void;
  handleTradeAction: (tradeId: string, action: 'ACCEPT' | 'REJECT' | 'APPROVE' | 'DENY') => void;
  handleSaveNotes: (notes: string) => void;
  handleSetAvailability: (shiftId: string, status: AvailabilityStatus) => void;
  markNotificationAsRead: (id: string) => void;
  handleSubmitRTO: (e: React.FormEvent) => void;
  handleInitiatePickShift: (shiftId: string) => void;
  finalizePickShift: () => void;
  handleAssignPersonnel: (empId: string) => void;
  handleExportPersonal: () => void;
  handleExportFullCSV: () => void;
  handleExportSingleShift: (shiftId: string) => void;
}

/* ── Context + hook ────────────────────────────────────── */

const AppContext = createContext<AppContextType | null>(null);

export function useAppContext(): AppContextType {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used within <AppProvider>');
  return ctx;
}

/* ── Constants ─────────────────────────────────────────── */

const DEFAULT_SWAP_CONFIG: SwapConfig = {
  minLeadTimeHours: 24,
  allowHolidaySwaps: false,
  allowCrossGroupSwaps: true,
  requireLeadApproval: true,
  nonTradableLocations: ['On-Call'],
};

const INITIAL_FREE_SHIFTS: Shift[] = [
  { id: 'free-1', employeeId: 'unassigned', date: '2024-05-25', displayTime: '7:30-4P', code: 'VSC', type: 'Day', location: 'ER', availabilityStatus: 'OPEN' },
  { id: 'free-2', employeeId: 'unassigned', date: '2024-05-26', displayTime: '3-11:30P', code: 'MPC', type: 'Evening', location: 'Main Hospital', availabilityStatus: 'OPEN' },
  { id: 'free-3', employeeId: 'unassigned', date: '2024-05-27', displayTime: '11-7:30A', code: 'DTN', type: 'Night', location: 'Trauma', availabilityStatus: 'OPEN' },
  { id: 'free-4', employeeId: 'unassigned', date: '2024-06-02', displayTime: '8:30-5P', code: 'MJ', type: 'Day', location: 'Outpatient', availabilityStatus: 'OPEN' },
];

/* ── Private helpers (pure / side-effect-free) ─────────── */

function parseShiftTimeToDate(dateStr: string, timeStr?: string): { start: Date; end: Date } | null {
  if (!timeStr || timeStr.includes('OFF') || timeStr.includes('VAC')) {
    return { start: new Date(dateStr + 'T00:00:00'), end: new Date(dateStr + 'T23:59:59') };
  }
  try {
    const parts = timeStr.split('-');
    if (parts.length !== 2) return null;
    const startPart = parts[0].trim();
    const endPart = parts[1].trim();

    const parseTime = (t: string) => {
      const isPM = t.toLowerCase().includes('p');
      const clean = t.replace(/[ap]/gi, '');
      let hour = 0;
      let minute = 0;
      if (clean.includes(':')) {
        const [h, m] = clean.split(':').map(Number);
        hour = h; minute = m;
      } else {
        hour = Number(clean);
      }
      if (isPM && hour < 12) hour += 12;
      if (!isPM && hour === 12) hour = 0;
      return { hour, minute };
    };

    const sTime = parseTime(startPart);
    const eTime = parseTime(endPart);
    const startDate = new Date(dateStr + 'T00:00:00');
    startDate.setHours(sTime.hour, sTime.minute);
    const endDate = new Date(dateStr + 'T00:00:00');
    endDate.setHours(eTime.hour, eTime.minute);
    if (endDate < startDate) endDate.setDate(endDate.getDate() + 1);
    return { start: startDate, end: endDate };
  } catch {
    return null;
  }
}

function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/* ── Provider ──────────────────────────────────────────── */

export function AppProvider({ children }: { children: ReactNode }) {
  /* ─── state ─── */
  const [shifts, setShifts] = useState<Shift[]>(MOCK_SHIFTS);
  const [employees] = useState<Employee[]>(MOCK_EMPLOYEES);
  const [trades, setTrades] = useState<TradeRequest[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [swapConfig, setSwapConfig] = useState<SwapConfig>(DEFAULT_SWAP_CONFIG);
  const [freeShifts, setFreeShifts] = useState<Shift[]>(INITIAL_FREE_SHIFTS);
  const [timeOffRequests, setTimeOffRequests] = useState<TimeOffRequest[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>('week');
  const [viewDate, setViewDate] = useState<Date>(new Date(MANIFEST_START_DATE + 'T00:00:00'));
  const [searchTerm, setSearchTerm] = useState('');
  const [rtoForm, setRtoForm] = useState<RtoForm>({ type: 'PTO' as TimeOffType, start: '', end: '', reason: '' });
  const [confirmingPickShiftId, setConfirmingPickShiftId] = useState<string | null>(null);
  const [assigningShiftId, setAssigningShiftId] = useState<string | null>(null);
  const [editingNotesShiftId, setEditingNotesShiftId] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState>({ x: 0, y: 0, visible: false, shiftId: null });
  const [proposingTrade, setProposingTrade] = useState<ProposingTradeState>({ targetShiftId: null, initiatorShiftId: null });
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [tradeAnalysis, setTradeAnalysis] = useState<{ status: string; reasoning: string } | undefined>();
  /* ─── derived ─── */
  const currentUser = useMemo(() => employees.find(e => e.id === CURRENT_USER_ID)!, [employees]);
  const isManager = currentUser.role === 'MANAGER' || currentUser.role === 'LEAD';

  const visibleDates = useMemo(() => {
    const dates: Date[] = [];
    const count = viewMode === 'week' ? 7 : 30;
    for (let i = 0; i < count; i++) {
      const d = new Date(viewDate);
      d.setDate(viewDate.getDate() + i);
      dates.push(d);
    }
    return dates;
  }, [viewMode, viewDate]);

  const groupedEmployees = useMemo(() => {
    const filtered = employees.filter(emp =>
      emp.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
    return filtered.reduce((acc, emp) => {
      const key = emp.group || 'OTHER';
      if (!acc[key]) acc[key] = [];
      acc[key].push(emp);
      return acc;
    }, {} as Record<string, Employee[]>);
  }, [employees, searchTerm]);

  const orderedGroupNames = useMemo(() => {
    const defaultOrder = ['TRAVELER', 'STAFF', 'LEAD', 'CI', 'EVENING', 'NIGHTS', 'PER DIEM'];
    return Object.keys(groupedEmployees).sort((a, b) => {
      const idxA = defaultOrder.indexOf(a);
      const idxB = defaultOrder.indexOf(b);
      if (idxA === -1 && idxB === -1) return a.localeCompare(b);
      if (idxA === -1) return 1;
      if (idxB === -1) return -1;
      return idxA - idxB;
    });
  }, [groupedEmployees]);

  const coverageMetrics = useMemo(() => {
    const metrics: Record<string, { morning: number; evening: number; night: number }> = {};
    visibleDates.forEach(date => {
      const dateStr = date.toISOString().split('T')[0];
      const dayShifts = shifts.filter(s => s.date === dateStr && !s.status && s.employeeId !== 'unassigned');
      metrics[dateStr] = {
        morning: dayShifts.filter(s => s.type === 'Day' || s.type === 'Morning').length,
        evening: dayShifts.filter(s => s.type === 'Evening').length,
        night: dayShifts.filter(s => s.type === 'Night').length,
      };
    });
    return metrics;
  }, [shifts, visibleDates]);

  const departmentStats = useMemo(() => {
    const totalAssigned = shifts.filter(s => s.employeeId !== 'unassigned' && !s.status).length;
    const openSlots = freeShifts.length;
    const slVacCount = shifts.filter(s => s.status === 'SL' || s.status === 'VAC').length;
    const totalEmployees = employees.length;
    return { totalAssigned, openSlots, slVacCount, totalEmployees };
  }, [shifts, freeShifts, employees]);

  /* ─── helpers ─── */
  const getEmp = (id: string) => employees.find(e => e.id === id);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'HOLIDAY': return 'fa-mountain-sun';
      case 'VAC': return 'fa-umbrella-beach';
      case 'SL': return 'fa-pills';
      case 'LOA': return 'fa-user-clock';
      case 'ORIENTATION': return 'fa-graduation-cap';
      case 'CONTRACT_END': return 'fa-handshake-slash';
      case 'OFF': return 'fa-moon';
      default: return 'fa-circle-question';
    }
  };

  const getShiftCellStyles = (shift: Shift, isMe: boolean) => {
    if (isMe) return 'bg-indigo-600 text-white border-indigo-500 font-bold shadow-sm ring-1 ring-indigo-400 ring-inset';
    if (shift.status) {
      switch (shift.status) {
        case 'HOLIDAY': return 'bg-sky-100/90 text-sky-900 border-sky-200';
        case 'VAC': return 'bg-teal-100/90 text-teal-900 border-teal-200';
        case 'SL': return 'bg-amber-100/90 text-amber-900 border-amber-200';
        case 'LOA': return 'bg-rose-100/90 text-rose-900 border-rose-200';
        case 'ORIENTATION':
        case 'CONTRACT_END': return 'bg-emerald-100/90 text-emerald-900 border-emerald-200';
        case 'OFF': return 'bg-slate-50 text-slate-400 border-slate-200';
        default: return 'bg-slate-50 text-slate-400 border-slate-200';
      }
    }
    const emp = employees.find(e => e.id === shift.employeeId);
    if (emp?.role === 'CI') return 'bg-purple-50 text-purple-800 border-purple-200';
    if (emp?.role === 'TRAVELER') return 'bg-white text-slate-700 border-slate-200';
    return 'bg-white text-slate-800 border-slate-200';
  };

  const getRangeLabel = () => {
    const start = visibleDates[0];
    const end = visibleDates[visibleDates.length - 1];
    const opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' };
    return `${start.toLocaleDateString(undefined, opts)} — ${end.toLocaleDateString(undefined, opts)}`.toUpperCase();
  };

  /* ─── private helpers ─── */
  const addNotification = (notif: Omit<Notification, 'id' | 'read' | 'timestamp'>) => {
    setNotifications(prev => [{
      ...notif,
      id: `nt-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      read: false,
      timestamp: Date.now(),
    }, ...prev]);
  };

  const generateICS = (exportShifts: Shift[]) => {
    let ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ShiftMX//Smart Scheduler//EN',
      'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    ];
    exportShifts.forEach(s => {
      const times = parseShiftTimeToDate(s.date, s.displayTime);
      if (!times) return;
      const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
      ics = ics.concat([
        'BEGIN:VEVENT', `UID:${s.id}@shiftmx.app`, `DTSTAMP:${fmt(new Date())}`,
        `DTSTART:${fmt(times.start)}`, `DTEND:${fmt(times.end)}`,
        `SUMMARY:ShiftMX: ${s.status || (s.type + ' Shift')} (${s.code || 'N/A'})`,
        `DESCRIPTION:Shift for ${getEmp(s.employeeId)?.name || 'Personnel'}\\nLocation: ${s.location}\\nNotes: ${s.notes || 'None'}`,
        `LOCATION:${s.location}`, 'END:VEVENT',
      ]);
    });
    ics.push('END:VCALENDAR');
    return ics.join('\r\n');
  };

  const validateSwapRequest = (myShift: Shift, targetShift: Shift, targetEmp: Employee): { valid: boolean; reason?: string } => {
    if (targetShift.availabilityStatus === 'BUSY') return { valid: false, reason: 'Employee has marked this shift as NOT AVAILABLE for trading.' };
    if (!swapConfig.allowHolidaySwaps && (myShift.status === 'HOLIDAY' || targetShift.status === 'HOLIDAY'))
      return { valid: false, reason: 'Department rules prohibit trading Holiday shifts.' };
    if (!swapConfig.allowCrossGroupSwaps && currentUser.group !== targetEmp.group)
      return { valid: false, reason: `Direct swaps between ${currentUser.group} and ${targetEmp.group} are restricted.` };
    const hoursRemaining = (new Date(targetShift.date).getTime() - Date.now()) / (1000 * 60 * 60);
    if (hoursRemaining < swapConfig.minLeadTimeHours)
      return { valid: false, reason: `Requests must be made at least ${swapConfig.minLeadTimeHours} hours in advance.` };
    if (swapConfig.nonTradableLocations.includes(targetShift.location))
      return { valid: false, reason: `Shifts at ${targetShift.location} are currently designated as non-tradable.` };
    return { valid: true };
  };

  /* ─── actions ─── */
  const navigateDate = (direction: 'prev' | 'next') => {
    const newDate = new Date(viewDate);
    const step = viewMode === 'week' ? 7 : 30;
    newDate.setDate(viewDate.getDate() + (direction === 'next' ? step : -step));
    setViewDate(newDate);
  };

  const handleRightClick = (e: React.MouseEvent, shiftId: string) => {
    e.preventDefault();
    const shift = shifts.find(s => s.id === shiftId);
    if (!shift) return;
    setContextMenu({ x: e.clientX, y: e.clientY, visible: true, shiftId });
  };

  const initiateTrade = async (targetShiftId: string) => {
    const targetShift = shifts.find(s => s.id === targetShiftId)!;
    const targetEmp = employees.find(e => e.id === targetShift.employeeId)!;
    const myShifts = shifts.filter(s => s.employeeId === CURRENT_USER_ID && !s.status);
    if (myShifts.length === 0) { alert('You have no valid shifts to offer for trade!'); return; }
    const myShift = myShifts.find(s => s.date !== targetShift.date) || myShifts[0];
    const validation = validateSwapRequest(myShift, targetShift, targetEmp);
    if (!validation.valid) { alert(`Policy Restriction: ${validation.reason}`); return; }
    setProposingTrade({ targetShiftId, initiatorShiftId: myShift.id });
    setIsAnalyzing(true);
    const analysis = await analyzeTradeConflict(currentUser, targetEmp, myShift, targetShift, shifts, swapConfig);
    setTradeAnalysis(analysis);
    setIsAnalyzing(false);
  };

  const confirmTrade = () => {
    if (!proposingTrade.targetShiftId || !proposingTrade.initiatorShiftId) return;
    const targetShift = shifts.find(s => s.id === proposingTrade.targetShiftId)!;
    const initiatorShift = shifts.find(s => s.id === proposingTrade.initiatorShiftId)!;
    const newTrade: TradeRequest = {
      id: `tr-${Date.now()}`, initiatorId: CURRENT_USER_ID,
      initiatorShiftId: proposingTrade.initiatorShiftId, targetShiftId: proposingTrade.targetShiftId,
      targetEmployeeId: targetShift.employeeId, status: TradeStatus.PROPOSED,
      timestamp: Date.now(), aiAnalysis: tradeAnalysis?.reasoning,
    };
    setTrades([...trades, newTrade]);
    addNotification({
      recipientId: targetShift.employeeId, title: 'Swap Proposal Received',
      message: `${currentUser.name} wants to swap their shift on ${initiatorShift.date} for your shift on ${targetShift.date}.`,
      type: 'TRADE_PROPOSAL', tradeId: newTrade.id,
    });
    setProposingTrade({ targetShiftId: null, initiatorShiftId: null });
    setTradeAnalysis(undefined);
  };

  const handleTradeAction = (tradeId: string, action: 'ACCEPT' | 'REJECT' | 'APPROVE' | 'DENY') => {
    setTrades(prev => prev.map(t => {
      if (t.id !== tradeId) return t;
      const initiator = getEmp(t.initiatorId)!;
      const target = getEmp(t.targetEmployeeId)!;
      let newStatus = t.status;

      if (action === 'ACCEPT') {
        newStatus = TradeStatus.ACCEPTED_BY_B;
        addNotification({ recipientId: t.initiatorId, title: 'Proposal Accepted', message: `${target.name} accepted your swap proposal. Pending manager approval.`, type: 'TRADE_UPDATE', tradeId: t.id });
        employees.filter(e => e.role === 'MANAGER' || e.role === 'LEAD').forEach(mgr => {
          addNotification({ recipientId: mgr.id, title: 'Action Required: Swap Approval', message: `${initiator.name} and ${target.name} have agreed to swap shifts.`, type: 'MANAGER_ACTION', tradeId: t.id });
        });
      }
      if (action === 'REJECT') {
        newStatus = TradeStatus.REJECTED_BY_B;
        addNotification({ recipientId: t.initiatorId, title: 'Proposal Declined', message: `${target.name} declined your swap proposal.`, type: 'TRADE_UPDATE', tradeId: t.id });
      }
      if (action === 'APPROVE') {
        newStatus = TradeStatus.APPROVED_BY_MANAGER;
        setShifts(ps => ps.map(s => {
          if (s.id === t.initiatorShiftId) return { ...s, employeeId: t.targetEmployeeId };
          if (s.id === t.targetShiftId) return { ...s, employeeId: t.initiatorId };
          return s;
        }));
        [t.initiatorId, t.targetEmployeeId].forEach(uid => {
          addNotification({ recipientId: uid, title: 'Swap Fully Approved', message: `The shift swap between ${initiator.name} and ${target.name} has been approved.`, type: 'TRADE_UPDATE', tradeId: t.id });
        });
      }
      if (action === 'DENY') {
        newStatus = TradeStatus.REJECTED_BY_MANAGER;
        [t.initiatorId, t.targetEmployeeId].forEach(uid => {
          addNotification({ recipientId: uid, title: 'Swap Denied by Manager', message: `The manager has declined the swap request between ${initiator.name} and ${target.name}.`, type: 'TRADE_UPDATE', tradeId: t.id });
        });
      }
      return { ...t, status: newStatus };
    }));
  };

  const handleSaveNotes = (notes: string) => {
    if (!editingNotesShiftId) return;
    setShifts(prev => prev.map(s => s.id === editingNotesShiftId ? { ...s, notes } : s));
    setEditingNotesShiftId(null);
  };

  const handleSetAvailability = (shiftId: string, status: AvailabilityStatus) => {
    setShifts(prev => prev.map(s => s.id === shiftId ? { ...s, availabilityStatus: status } : s));
  };

  const markNotificationAsRead = (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const handleSubmitRTO = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rtoForm.start || !rtoForm.end) return;
    const newReq: TimeOffRequest = {
      id: `rto-${Date.now()}`, employeeId: CURRENT_USER_ID, type: rtoForm.type,
      startDate: rtoForm.start, endDate: rtoForm.end, reason: rtoForm.reason,
      status: 'PENDING', timestamp: Date.now(),
    };
    setTimeOffRequests([newReq, ...timeOffRequests]);
    setRtoForm({ type: 'PTO', start: '', end: '', reason: '' });
    addNotification({ recipientId: CURRENT_USER_ID, title: 'RTO Submitted', message: `Your request for ${newReq.type} has been logged and is awaiting manager review.`, type: 'RTO_UPDATE' });
  };

  const handleInitiatePickShift = (shiftId: string) => setConfirmingPickShiftId(shiftId);

  const finalizePickShift = () => {
    if (!confirmingPickShiftId) return;
    const shift = freeShifts.find(s => s.id === confirmingPickShiftId);
    if (!shift) return;
    setFreeShifts(prev => prev.filter(s => s.id !== confirmingPickShiftId));
    setShifts(prev => [...prev, { ...shift, employeeId: CURRENT_USER_ID }]);
    addNotification({ recipientId: CURRENT_USER_ID, title: 'Shift Picked Up', message: `You have successfully picked up the shift on ${shift.date}. It has been added to your personal manifest.`, type: 'TRADE_UPDATE' });
    setConfirmingPickShiftId(null);
  };

  const handleAssignPersonnel = (empId: string) => {
    if (!assigningShiftId) return;
    setShifts(prev => prev.map(s => s.id === assigningShiftId ? { ...s, employeeId: empId } : s));
    setAssigningShiftId(null);
  };

  const handleExportPersonal = () => {
    const myShifts = shifts.filter(s => s.employeeId === CURRENT_USER_ID);
    downloadFile(generateICS(myShifts), `ShiftMX_Schedule_${currentUser.name.replace(/\s+/g, '_')}.ics`, 'text/calendar');
  };

  const handleExportFullCSV = () => {
    const headers = ['Date', 'Employee', 'Role', 'Group', 'Type', 'Time', 'Code', 'Status', 'Location', 'Notes'];
    const rows = shifts.map(s => {
      const emp = getEmp(s.employeeId);
      return [s.date, emp?.name || 'Unassigned', emp?.role || '', emp?.group || '', s.type, s.displayTime || '', s.code || '', s.status || 'Active', s.location, (s.notes || '').replace(/,/g, ';')].join(',');
    });
    downloadFile([headers.join(','), ...rows].join('\n'), `ShiftMX_Department_Manifest_${new Date().toISOString().split('T')[0]}.csv`, 'text/csv');
  };

  const handleExportSingleShift = (shiftId: string) => {
    const shift = shifts.find(s => s.id === shiftId);
    if (!shift) return;
    downloadFile(generateICS([shift]), `Shift_${shift.date}_${shift.type}.ics`, 'text/calendar');
  };

  /* ─── value ─── */
  const value: AppContextType = {
    shifts, employees, trades, notifications, swapConfig, setSwapConfig, freeShifts, timeOffRequests,
    currentUser, isManager, visibleDates, groupedEmployees, orderedGroupNames, coverageMetrics, departmentStats,
    viewMode, setViewMode, searchTerm, setSearchTerm,
    rtoForm, setRtoForm,
    editingNotesShiftId, setEditingNotesShiftId, confirmingPickShiftId,
    assigningShiftId, setAssigningShiftId,
    proposingTrade, setProposingTrade, isAnalyzing, tradeAnalysis, setTradeAnalysis,
    contextMenu, setContextMenu,
    getEmp, getStatusIcon, getShiftCellStyles, getRangeLabel,
    navigateDate, handleRightClick, initiateTrade, confirmTrade, handleTradeAction,
    handleSaveNotes, handleSetAvailability, markNotificationAsRead, handleSubmitRTO,
    handleInitiatePickShift, finalizePickShift, handleAssignPersonnel,
    handleExportPersonal, handleExportFullCSV, handleExportSingleShift,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
