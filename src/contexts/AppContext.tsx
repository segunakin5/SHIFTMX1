import {
  createContext, useContext, useState, useMemo, useEffect, useCallback,
  type ReactNode, type Dispatch, type SetStateAction
} from 'react';
import {
  type Employee, type Shift, type TradeRequest, TradeStatus, type Notification,
  type SwapConfig, type AvailabilityStatus, type TimeOffRequest, type TimeOffType
} from '../../types';
import { CURRENT_USER_ID, MANIFEST_START_DATE } from '../../constants';
import { analyzeTradeConflictViaApi } from '../services/api';
import { loadPreferences, getUpcomingReminders } from '../../services/notificationService';
import {
  useEmployees, useShifts, useFreeShifts, useTrades,
  useNotifications, useTimeOffRequests, useSwapConfig,
  useUpdateShift, useCreateTrade, useUpdateTradeStatus,
  useCreateTimeOffRequest, useCreateNotification, useMarkNotificationRead,
  useUpdateSwapConfig, useUpdateTimeOffStatus,
} from '../hooks/useQueries';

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
  /* loading */
  isDataLoading: boolean;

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
  isManager: boolean;  // MANAGER role only (RTO/claim approval)
  isLead: boolean;     // LEAD role only
  isSupervisor: boolean; // MANAGER or LEAD (trade approval, dashboard, settings)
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
  setConfirmingPickShiftId: Dispatch<SetStateAction<string | null>>;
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
  handleTradeAction: (tradeId: string, action: 'ACCEPT' | 'REJECT' | 'APPROVE' | 'DENY' | 'OVERRIDE_APPROVE' | 'OVERRIDE_DENY', reason?: string) => void;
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
  handleRTOAction: (requestId: string, action: 'APPROVE' | 'DENY', reason?: string) => void;
  handleClaimAction: (shiftId: string, action: 'APPROVE' | 'DENY') => void;
  pendingClaims: Shift[];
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
  nonTradableLocations: ['On-Call'],
  tradeApprovalMode: 'manual',
  rtoApprovalMode: 'manager_only',
  payPeriodType: 'biweekly',
  payPeriodAnchor: '2026-01-05',
  allowSameDayTrades: false,
  maxTradesPerPeriod: 0,
  minRestHours: 8,
  maxHoursPerDay: 16,
  holidaySignupEnabled: false,
  holidaySignupDeadlineHours: 72,
  blackoutDates: [],
};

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

const PLACEHOLDER_USER: Employee = { id: '', name: '', role: 'EMPLOYEE', group: '', department: '', avatar: '', skills: [], status: 'FT' };

export function AppProvider({ children }: { children: ReactNode }) {
  /* ─── React Query: reads ─── */
  const employeesQuery = useEmployees();
  const shiftsQuery = useShifts();
  const freeShiftsQuery = useFreeShifts();
  const tradesQuery = useTrades();
  const notificationsQuery = useNotifications(CURRENT_USER_ID);
  const timeOffQuery = useTimeOffRequests();
  const swapConfigQuery = useSwapConfig('Radiology');

  /* ─── React Query: mutations ─── */
  const updateShiftMutation = useUpdateShift();
  const createTradeMutation = useCreateTrade();
  const updateTradeStatusMutation = useUpdateTradeStatus();
  const createTimeOffMutation = useCreateTimeOffRequest();
  const createNotificationMutation = useCreateNotification();
  const markNotificationReadMutation = useMarkNotificationRead();
  const updateSwapConfigMutation = useUpdateSwapConfig();
  const updateTimeOffStatusMutation = useUpdateTimeOffStatus();

  /* ─── resolved data ─── */
  const employees = useMemo(() =>
    (employeesQuery.data ?? []).filter(e => e.id !== 'unassigned'),
    [employeesQuery.data]
  );
  const shifts = useMemo(() => shiftsQuery.data ?? [], [shiftsQuery.data]);
  const freeShifts = useMemo(() => freeShiftsQuery.data ?? [], [freeShiftsQuery.data]);
  const trades = tradesQuery.data ?? [];
  const notifications = notificationsQuery.data ?? [];
  const timeOffRequests = timeOffQuery.data ?? [];

  /* ─── swap config: local state synced from server ─── */
  const [localSwapConfig, setLocalSwapConfig] = useState<SwapConfig>(DEFAULT_SWAP_CONFIG);
  useEffect(() => {
    if (swapConfigQuery.data) setLocalSwapConfig(swapConfigQuery.data);
  }, [swapConfigQuery.data]);

  const setSwapConfig = useCallback((action: SetStateAction<SwapConfig>) => {
    setLocalSwapConfig(prev => {
      const next = typeof action === 'function' ? action(prev) : action;
      updateSwapConfigMutation.mutate({ department: 'Radiology', config: next });
      // Audit log — config change
      import('../services/api').then(api => {
        api.writeAuditLog({
          actorId: CURRENT_USER_ID,
          action: 'CONFIG_CHANGE',
          entityType: 'swap_config',
          entityId: 'Radiology',
          details: { before: prev, after: next },
        });
      });
      return next;
    });
  }, [updateSwapConfigMutation]);

  const swapConfig = localSwapConfig;

  const isDataLoading = employeesQuery.isLoading || shiftsQuery.isLoading;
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
  const currentUser = useMemo(() => employees.find(e => e.id === CURRENT_USER_ID) ?? PLACEHOLDER_USER, [employees]);
  const isManager = currentUser.role === 'MANAGER';
  const isLead = currentUser.role === 'LEAD';
  const isSupervisor = isManager || isLead;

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
    const defaultOrder = ['TRAVELER', 'STAFF', 'LEAD', 'MANAGEMENT', 'CI', 'EVENING', 'NIGHTS', 'PER DIEM'];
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

  const pendingClaims = useMemo(() =>
    freeShifts.filter(s => s.claimedBy),
    [freeShifts]
  );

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
    createNotificationMutation.mutate({ ...notif, read: false });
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

    // Same-day trade check
    const today = new Date().toISOString().split('T')[0];
    if (!swapConfig.allowSameDayTrades && (myShift.date === today || targetShift.date === today))
      return { valid: false, reason: 'Same-day trades are not permitted per department policy.' };

    // Blackout date check
    if (swapConfig.blackoutDates.includes(myShift.date) || swapConfig.blackoutDates.includes(targetShift.date))
      return { valid: false, reason: 'One of the shift dates falls on a blackout date — trades are frozen.' };

    // Pay-period enforcement: both shifts must be in the same pay period
    const getPayPeriodStart = (dateStr: string): string => {
      const d = new Date(dateStr + 'T00:00:00');
      const anchor = new Date(swapConfig.payPeriodAnchor + 'T00:00:00');
      const diffDays = Math.floor((d.getTime() - anchor.getTime()) / 86400000);
      const periodType = swapConfig.payPeriodType;

      if (periodType === 'weekly') {
        const elapsed = Math.floor(diffDays / 7);
        return new Date(anchor.getTime() + elapsed * 7 * 86400000).toISOString().split('T')[0];
      }
      if (periodType === 'biweekly') {
        const elapsed = Math.floor(diffDays / 14);
        return new Date(anchor.getTime() + elapsed * 14 * 86400000).toISOString().split('T')[0];
      }
      if (periodType === 'semimonthly') {
        return d.getDate() <= 15
          ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
          : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-16`;
      }
      // monthly
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
    };

    if (getPayPeriodStart(myShift.date) !== getPayPeriodStart(targetShift.date)) {
      return { valid: false, reason: 'Trades must occur within the same pay period. These shifts fall in different pay periods.' };
    }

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
    const analysis = await analyzeTradeConflictViaApi(CURRENT_USER_ID, targetEmp.id, myShift.id, targetShiftId);
    setTradeAnalysis(analysis);
    setIsAnalyzing(false);
  };

  const confirmTrade = () => {
    if (!proposingTrade.targetShiftId || !proposingTrade.initiatorShiftId) return;
    const targetShift = shifts.find(s => s.id === proposingTrade.targetShiftId)!;
    const initiatorShift = shifts.find(s => s.id === proposingTrade.initiatorShiftId)!;

    // If the analysis returned AUTO_DENIED, block submission
    const analysisResult = tradeAnalysis as { status: string; reasoning: string; autoDisposition?: string } | undefined;
    if (analysisResult?.autoDisposition === 'AUTO_DENIED') {
      alert(`Policy Violation — Trade Blocked:\n\n${analysisResult.reasoning}`);
      setProposingTrade({ targetShiftId: null, initiatorShiftId: null });
      setTradeAnalysis(undefined);
      return;
    }

    createTradeMutation.mutate(
      {
        initiatorId: CURRENT_USER_ID,
        initiatorShiftId: proposingTrade.initiatorShiftId,
        targetShiftId: proposingTrade.targetShiftId,
        targetEmployeeId: targetShift.employeeId,
        status: TradeStatus.PROPOSED,
        aiAnalysis: analysisResult?.reasoning,
      },
      {
        onSuccess: (trade) => {
          addNotification({
            recipientId: targetShift.employeeId, title: 'Swap Proposal Received',
            message: `${currentUser.name} wants to swap their shift on ${initiatorShift.date} for your shift on ${targetShift.date}.`,
            type: 'TRADE_PROPOSAL', tradeId: trade.id,
          });
        },
      }
    );
    setProposingTrade({ targetShiftId: null, initiatorShiftId: null });
    setTradeAnalysis(undefined);
  };

  const handleTradeAction = (tradeId: string, action: 'ACCEPT' | 'REJECT' | 'APPROVE' | 'DENY' | 'OVERRIDE_APPROVE' | 'OVERRIDE_DENY', reason?: string) => {
    const trade = trades.find(t => t.id === tradeId);
    if (!trade) return;
    const initiator = getEmp(trade.initiatorId)!;
    const target = getEmp(trade.targetEmployeeId)!;

    let newStatus: TradeStatus;
    switch (action) {
      case 'ACCEPT': newStatus = TradeStatus.ACCEPTED_BY_B; break;
      case 'REJECT': newStatus = TradeStatus.REJECTED_BY_B; break;
      case 'APPROVE':
      case 'OVERRIDE_APPROVE': newStatus = TradeStatus.APPROVED_BY_MANAGER; break;
      case 'DENY':
      case 'OVERRIDE_DENY': newStatus = TradeStatus.REJECTED_BY_MANAGER; break;
    }

    // For overrides, log the override with audit trail
    if (action === 'OVERRIDE_APPROVE' || action === 'OVERRIDE_DENY') {
      import('../services/api').then(api => {
        api.createTradeOverride({
          tradeId: trade.id,
          overriddenBy: CURRENT_USER_ID,
          originalStatus: trade.status,
          newStatus,
          reason: reason || 'Managerial override — no reason provided.',
        });
      });
    }

    // Audit log
    import('../services/api').then(api => {
      api.writeAuditLog({
        actorId: CURRENT_USER_ID,
        action: `TRADE_${action}`,
        entityType: 'trade',
        entityId: trade.id,
        details: { initiator: trade.initiatorId, target: trade.targetEmployeeId, initiatorShiftId: trade.initiatorShiftId, targetShiftId: trade.targetShiftId, reason },
      });
    });

    updateTradeStatusMutation.mutate({ id: tradeId, status: newStatus }, {
      onSuccess: () => {
        if (action === 'ACCEPT') {
          // Check if auto-approve should fire
          const approvalMode = swapConfig.tradeApprovalMode;
          const analysisStatus = trade.aiAnalysis;
          const isSafe = analysisStatus?.includes('SAFE') || analysisStatus?.includes('compliant');

          if ((approvalMode === 'auto' && !analysisStatus?.includes('BLOCKED')) ||
              (approvalMode === 'hybrid' && isSafe)) {
            // Auto-approve: skip manager step
            updateTradeStatusMutation.mutate({ id: tradeId, status: TradeStatus.AUTO_APPROVED }, {
              onSuccess: () => {
                // Execute the shift swap
                updateShiftMutation.mutate({ id: trade.initiatorShiftId, updates: { employeeId: trade.targetEmployeeId } });
                updateShiftMutation.mutate({ id: trade.targetShiftId, updates: { employeeId: trade.initiatorId } });
                [trade.initiatorId, trade.targetEmployeeId].forEach(uid => {
                  addNotification({ recipientId: uid, title: 'Swap Auto-Approved', message: `The shift swap between ${initiator.name} and ${target.name} has been automatically approved — all governance checks passed.`, type: 'TRADE_UPDATE', tradeId: trade.id });
                });
                // Notify managers for awareness
                employees.filter(e => e.role === 'MANAGER' || e.role === 'LEAD').forEach(mgr => {
                  addNotification({ recipientId: mgr.id, title: 'Trade Auto-Approved', message: `${initiator.name} ↔ ${target.name} swap was auto-approved per governance policy.`, type: 'TRADE_UPDATE', tradeId: trade.id });
                });
              },
            });
            return; // Skip the normal ACCEPT notification flow
          }

          // Manual mode or warnings present — proceed to manual review
          addNotification({ recipientId: trade.initiatorId, title: 'Proposal Accepted', message: `${target.name} accepted your swap proposal. Pending manager approval.`, type: 'TRADE_UPDATE', tradeId: trade.id });
          employees.filter(e => e.role === 'MANAGER' || e.role === 'LEAD').forEach(mgr => {
            addNotification({ recipientId: mgr.id, title: 'Action Required: Swap Approval', message: `${initiator.name} and ${target.name} have agreed to swap shifts.`, type: 'MANAGER_ACTION', tradeId: trade.id });
          });
        }
        if (action === 'REJECT') {
          addNotification({ recipientId: trade.initiatorId, title: 'Proposal Declined', message: `${target.name} declined your swap proposal.`, type: 'TRADE_UPDATE', tradeId: trade.id });
        }
        if (action === 'APPROVE' || action === 'OVERRIDE_APPROVE') {
          updateShiftMutation.mutate({ id: trade.initiatorShiftId, updates: { employeeId: trade.targetEmployeeId } });
          updateShiftMutation.mutate({ id: trade.targetShiftId, updates: { employeeId: trade.initiatorId } });
          const approveLabel = action === 'OVERRIDE_APPROVE' ? 'approved (manager override)' : 'approved';
          [trade.initiatorId, trade.targetEmployeeId].forEach(uid => {
            addNotification({ recipientId: uid, title: `Swap ${action === 'OVERRIDE_APPROVE' ? 'Override Approved' : 'Fully Approved'}`, message: `The shift swap between ${initiator.name} and ${target.name} has been ${approveLabel}.`, type: 'TRADE_UPDATE', tradeId: trade.id });
          });
        }
        if (action === 'DENY' || action === 'OVERRIDE_DENY') {
          const prefix = action === 'OVERRIDE_DENY' ? 'Manager override: ' : '';
          const denyMsg = reason
            ? `${prefix}The swap request between ${initiator.name} and ${target.name} has been denied. Reason: ${reason}`
            : `${prefix}The swap request between ${initiator.name} and ${target.name} has been denied.`;
          [trade.initiatorId, trade.targetEmployeeId].forEach(uid => {
            addNotification({ recipientId: uid, title: action === 'OVERRIDE_DENY' ? 'Swap Denied (Override)' : 'Swap Denied by Manager', message: denyMsg, type: 'TRADE_UPDATE', tradeId: trade.id });
          });
        }
      },
    });
  };

  const handleSaveNotes = (notes: string) => {
    if (!editingNotesShiftId) return;
    updateShiftMutation.mutate(
      { id: editingNotesShiftId, updates: { notes } },
      { onSuccess: () => setEditingNotesShiftId(null) }
    );
  };

  const handleSetAvailability = (shiftId: string, status: AvailabilityStatus) => {
    updateShiftMutation.mutate({ id: shiftId, updates: { availabilityStatus: status } });
  };

  const markNotificationAsRead = (id: string) => {
    markNotificationReadMutation.mutate(id);
  };

  const handleSubmitRTO = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rtoForm.start || !rtoForm.end) return;
    createTimeOffMutation.mutate(
      {
        employeeId: CURRENT_USER_ID, type: rtoForm.type,
        startDate: rtoForm.start, endDate: rtoForm.end,
        reason: rtoForm.reason, status: 'PENDING',
      },
      {
        onSuccess: () => {
          setRtoForm({ type: 'PTO', start: '', end: '', reason: '' });
          addNotification({ recipientId: CURRENT_USER_ID, title: 'RTO Submitted', message: `Your request for ${rtoForm.type} has been logged and is awaiting manager review.`, type: 'RTO_UPDATE' });
          // Notify all managers about the new RTO request
          employees.filter(e => e.role === 'MANAGER' || e.role === 'LEAD').forEach(mgr => {
            addNotification({ recipientId: mgr.id, title: 'New Time-Off Request', message: `${currentUser.name} has submitted a ${rtoForm.type} request (${rtoForm.start} to ${rtoForm.end}).`, type: 'MANAGER_ACTION' });
          });
        },
      }
    );
  };

  const handleInitiatePickShift = (shiftId: string) => setConfirmingPickShiftId(shiftId);

  const finalizePickShift = () => {
    if (!confirmingPickShiftId) return;
    const shift = freeShifts.find(s => s.id === confirmingPickShiftId);
    if (!shift) return;
    // Create a pending claim instead of immediate assignment
    updateShiftMutation.mutate(
      { id: confirmingPickShiftId, updates: { claimedBy: CURRENT_USER_ID } },
      {
        onSuccess: () => {
          addNotification({ recipientId: CURRENT_USER_ID, title: 'Shift Claim Submitted', message: `Your claim for the shift on ${shift.date} is pending manager approval.`, type: 'SHIFT_CLAIM' });
          // Notify all managers about the pending claim
          employees.filter(e => e.role === 'MANAGER' || e.role === 'LEAD').forEach(mgr => {
            addNotification({ recipientId: mgr.id, title: 'Shift Claim Pending', message: `${currentUser.name} has claimed the free shift on ${shift.date} (${shift.displayTime || shift.type}). Awaiting your approval.`, type: 'SHIFT_CLAIM' });
          });
          // Audit log
          import('../services/api').then(api => {
            api.writeAuditLog({
              actorId: CURRENT_USER_ID,
              action: 'SHIFT_CLAIM',
              entityType: 'shift',
              entityId: shift.id,
              details: { date: shift.date, type: shift.type, displayTime: shift.displayTime },
            });
          });
          setConfirmingPickShiftId(null);
        },
      }
    );
  };

  const handleAssignPersonnel = (empId: string) => {
    if (!assigningShiftId) return;
    updateShiftMutation.mutate(
      { id: assigningShiftId, updates: { employeeId: empId } },
      {
        onSuccess: () => {
          // Audit log
          import('../services/api').then(api => {
            api.writeAuditLog({
              actorId: CURRENT_USER_ID,
              action: 'SHIFT_ASSIGN',
              entityType: 'shift',
              entityId: assigningShiftId,
              details: { assignedTo: empId },
            });
          });
          setAssigningShiftId(null);
        },
      }
    );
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

  const handleRTOAction = (requestId: string, action: 'APPROVE' | 'DENY', reason?: string) => {
    const rto = timeOffRequests.find(r => r.id === requestId);
    if (!rto) return;
    const requester = getEmp(rto.employeeId);

    // Enforce RTO approval mode
    if (swapConfig.rtoApprovalMode === 'manager_only' && !isManager) {
      alert('Only managers can approve time-off requests per department policy.');
      return;
    }
    // 'lead_or_manager' — both leads and managers can approve (isSupervisor check)
    if (!isSupervisor) {
      alert('You do not have permission to approve time-off requests.');
      return;
    }

    const status = action === 'APPROVE' ? 'APPROVED' as const : 'DENIED' as const;
    // Audit log
    import('../services/api').then(api => {
      api.writeAuditLog({
        actorId: CURRENT_USER_ID,
        action: `RTO_${action}`,
        entityType: 'time_off_request',
        entityId: requestId,
        details: { employeeId: rto.employeeId, type: rto.type, startDate: rto.startDate, endDate: rto.endDate, reason },
      });
    });
    updateTimeOffStatusMutation.mutate({ id: requestId, status }, {
      onSuccess: () => {
        const msg = action === 'APPROVE'
          ? `Your ${rto.type} request (${rto.startDate} to ${rto.endDate}) has been approved.`
          : `Your ${rto.type} request (${rto.startDate} to ${rto.endDate}) has been denied.${reason ? ` Reason: ${reason}` : ''}`;
        addNotification({ recipientId: rto.employeeId, title: `Time-Off ${action === 'APPROVE' ? 'Approved' : 'Denied'}`, message: msg, type: 'RTO_UPDATE' });
        // If approved, mark shift dates with the appropriate status
        if (action === 'APPROVE' && requester) {
          const start = new Date(rto.startDate);
          const end = new Date(rto.endDate);
          for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
            const dateStr = d.toISOString().split('T')[0];
            const shift = shifts.find(s => s.employeeId === rto.employeeId && s.date === dateStr);
            if (shift) {
              const shiftStatus = rto.type === 'SL' ? 'SL' as const : 'VAC' as const;
              updateShiftMutation.mutate({ id: shift.id, updates: { status: shiftStatus } });
            }
          }
        }
      },
    });
  };

  const handleClaimAction = (shiftId: string, action: 'APPROVE' | 'DENY') => {
    const shift = freeShifts.find(s => s.id === shiftId);
    if (!shift || !shift.claimedBy) return;
    const claimant = getEmp(shift.claimedBy);
    // Audit log
    import('../services/api').then(api => {
      api.writeAuditLog({
        actorId: CURRENT_USER_ID,
        action: `CLAIM_${action}`,
        entityType: 'shift',
        entityId: shiftId,
        details: { claimant: shift.claimedBy, claimantName: claimant?.name, date: shift.date },
      });
    });
    if (action === 'APPROVE') {
      updateShiftMutation.mutate(
        { id: shiftId, updates: { employeeId: shift.claimedBy, claimedBy: '' } },
        {
          onSuccess: () => {
            addNotification({ recipientId: shift.claimedBy!, title: 'Shift Claim Approved', message: `Your claim for the shift on ${shift.date} has been approved. It is now on your roster.`, type: 'SHIFT_CLAIM' });
          },
        }
      );
    } else {
      updateShiftMutation.mutate(
        { id: shiftId, updates: { claimedBy: '' } },
        {
          onSuccess: () => {
            addNotification({ recipientId: shift.claimedBy!, title: 'Shift Claim Denied', message: `Your claim for the shift on ${shift.date} (${shift.displayTime || shift.type}) has been denied by ${currentUser.name}.`, type: 'SHIFT_CLAIM' });
          },
        }
      );
    }
    // Suppress unused variable warning — claimant used for potential future enhancements
    void claimant;
  };

  /* ─── Shift-reminder engine ─── */
  useEffect(() => {
    if (isDataLoading || !currentUser.id) return;
    const check = () => {
      const prefs = loadPreferences();
      const reminders = getUpcomingReminders(shifts, CURRENT_USER_ID, prefs);
      reminders.forEach(r => {
        addNotification({
          recipientId: CURRENT_USER_ID,
          title: 'Shift Reminder',
          message: r.message,
          type: 'SHIFT_REMINDER',
        });
      });
    };
    check(); // run once immediately
    const timer = setInterval(check, 5 * 60 * 1000); // re-check every 5 min
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDataLoading, currentUser.id, shifts]);

  /* ─── value ─── */
  const value: AppContextType = {
    shifts, employees, trades, notifications, swapConfig, setSwapConfig, freeShifts, timeOffRequests,
    isDataLoading,
    currentUser, isManager, isLead, isSupervisor, visibleDates, groupedEmployees, orderedGroupNames, coverageMetrics, departmentStats,
    viewMode, setViewMode, searchTerm, setSearchTerm,
    rtoForm, setRtoForm,
    editingNotesShiftId, setEditingNotesShiftId, confirmingPickShiftId, setConfirmingPickShiftId,
    assigningShiftId, setAssigningShiftId,
    proposingTrade, setProposingTrade, isAnalyzing, tradeAnalysis, setTradeAnalysis,
    contextMenu, setContextMenu,
    getEmp, getStatusIcon, getShiftCellStyles, getRangeLabel,
    navigateDate, handleRightClick, initiateTrade, confirmTrade, handleTradeAction,
    handleSaveNotes, handleSetAvailability, markNotificationAsRead, handleSubmitRTO,
    handleInitiatePickShift, finalizePickShift, handleAssignPersonnel,
    handleExportPersonal, handleExportFullCSV, handleExportSingleShift,
    handleRTOAction, handleClaimAction, pendingClaims,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
