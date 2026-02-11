
import { useState, useEffect, useMemo, useRef, Fragment } from 'react';
import { 
  Employee, Shift, TradeRequest, TradeStatus, Notification, SwapConfig, AvailabilityStatus, TimeOffRequest, TimeOffType 
} from './types';
import { CURRENT_USER_ID, MOCK_EMPLOYEES, MOCK_SHIFTS, DAYS, MANIFEST_START_DATE } from './constants';
import { analyzeTradeConflict } from './services/geminiService';
import ContextMenu from './components/ContextMenu';
import TradeModal from './components/TradeModal';
import NoteModal from './components/NoteModal';
import PickConfirmModal from './components/PickConfirmModal';
import ShiftAssignModal from './components/ShiftAssignModal';

type GroupByOption = 'none' | 'group' | 'role';
type ViewMode = 'week' | 'month';
type ActiveTab = 'dashboard' | 'schedule' | 'trades' | 'notifications' | 'settings' | 'rto' | 'pickx';

const DEFAULT_SWAP_CONFIG: SwapConfig = {
  minLeadTimeHours: 24,
  allowHolidaySwaps: false,
  allowCrossGroupSwaps: true,
  requireLeadApproval: true,
  nonTradableLocations: ['On-Call'],
};

const App: React.FC = () => {
  const [shifts, setShifts] = useState<Shift[]>(MOCK_SHIFTS);
  const [employees] = useState<Employee[]>(MOCK_EMPLOYEES);
  const [trades, setTrades] = useState<TradeRequest[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [groupBy, _setGroupBy] = useState<GroupByOption>('group');
  const [searchTerm, setSearchTerm] = useState('');
  const [swapConfig, setSwapConfig] = useState<SwapConfig>(DEFAULT_SWAP_CONFIG);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isExportDropdownOpen, setIsExportDropdownOpen] = useState(false);
  const exportDropdownRef = useRef<HTMLDivElement>(null);
  
  const [viewMode, setViewMode] = useState<ViewMode>('week');
  const [viewDate, setViewDate] = useState<Date>(new Date(MANIFEST_START_DATE + 'T00:00:00'));

  // RTO States
  const [timeOffRequests, setTimeOffRequests] = useState<TimeOffRequest[]>([]);
  const [rtoForm, setRtoForm] = useState({ type: 'PTO' as TimeOffType, start: '', end: '', reason: '' });

  // PickX States (Free Shifts)
  const [freeShifts, setFreeShifts] = useState<Shift[]>(() => {
    return [
      { id: 'free-1', employeeId: 'unassigned', date: '2024-05-25', displayTime: '7:30-4P', code: 'VSC', type: 'Day', location: 'ER', availabilityStatus: 'OPEN' },
      { id: 'free-2', employeeId: 'unassigned', date: '2024-05-26', displayTime: '3-11:30P', code: 'MPC', type: 'Evening', location: 'Main Hospital', availabilityStatus: 'OPEN' },
      { id: 'free-3', employeeId: 'unassigned', date: '2024-05-27', displayTime: '11-7:30A', code: 'DTN', type: 'Night', location: 'Trauma', availabilityStatus: 'OPEN' },
      { id: 'free-4', employeeId: 'unassigned', date: '2024-06-02', displayTime: '8:30-5P', code: 'MJ', type: 'Day', location: 'Outpatient', availabilityStatus: 'OPEN' },
    ] as Shift[];
  });

  const [confirmingPickShiftId, setConfirmingPickShiftId] = useState<string | null>(null);
  const [assigningShiftId, setAssigningShiftId] = useState<string | null>(null);

  const [contextMenu, setContextMenu] = useState<{ x: number, y: number, visible: boolean, shiftId: string | null }>({
    x: 0, y: 0, visible: false, shiftId: null
  });

  const [proposingTrade, setProposingTrade] = useState<{ targetShiftId: string | null, initiatorShiftId: string | null }>({
    targetShiftId: null,
    initiatorShiftId: null
  });
  const [editingNotesShiftId, setEditingNotesShiftId] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [tradeAnalysis, setTradeAnalysis] = useState<{ status: string; reasoning: string } | undefined>();

  const currentUser = useMemo(() => employees.find(e => e.id === CURRENT_USER_ID)!, [employees]);
  const isManager = currentUser.role === 'MANAGER' || currentUser.role === 'LEAD';

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (exportDropdownRef.current && !exportDropdownRef.current.contains(event.target as Node)) {
        setIsExportDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getEmp = (id: string) => employees.find(e => e.id === id);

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
    const filteredEmployees = employees.filter(emp => 
      emp.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (groupBy === 'none') return { 'All Personnel': filteredEmployees };

    return filteredEmployees.reduce((acc, emp) => {
      let key = emp.group || 'OTHER';
      if (groupBy === 'role') key = emp.role;
      if (!acc[key]) acc[key] = [];
      acc[key].push(emp);
      return acc;
    }, {} as Record<string, Employee[]>);
  }, [employees, groupBy, searchTerm]);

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

  const navigateDate = (direction: 'prev' | 'next') => {
    const newDate = new Date(viewDate);
    const step = viewMode === 'week' ? 7 : 30;
    newDate.setDate(viewDate.getDate() + (direction === 'next' ? step : -step));
    setViewDate(newDate);
  };

  const addNotification = (notif: Omit<Notification, 'id' | 'read' | 'timestamp'>) => {
    setNotifications(prev => [{
      ...notif,
      id: `nt-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      read: false,
      timestamp: Date.now()
    }, ...prev]);
  };

  const parseShiftTimeToDate = (dateStr: string, timeStr?: string): { start: Date, end: Date } | null => {
    if (!timeStr || timeStr.includes('OFF') || timeStr.includes('VAC')) {
      const d = new Date(dateStr + 'T00:00:00');
      const e = new Date(dateStr + 'T23:59:59');
      return { start: d, end: e };
    }
    try {
      const parts = timeStr.split('-');
      if (parts.length !== 2) return null;
      let startPart = parts[0].trim();
      let endPart = parts[1].trim();

      const parseTime = (t: string) => {
        let hour = 0;
        let minute = 0;
        const isPM = t.toLowerCase().includes('p');
        const clean = t.replace(/[ap]/gi, '');
        if (clean.includes(':')) {
          const [h, m] = clean.split(':').map(Number);
          hour = h;
          minute = m;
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
    } catch (e) {
      return null;
    }
  };

  const downloadFile = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const generateICS = (exportShifts: Shift[]) => {
    let ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//ShiftMX//Smart Scheduler//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH'
    ];

    exportShifts.forEach(s => {
      const times = parseShiftTimeToDate(s.date, s.displayTime);
      if (!times) return;

      const formatDate = (d: Date) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
      
      ics = ics.concat([
        'BEGIN:VEVENT',
        `UID:${s.id}@shiftmx.app`,
        `DTSTAMP:${formatDate(new Date())}`,
        `DTSTART:${formatDate(times.start)}`,
        `DTEND:${formatDate(times.end)}`,
        `SUMMARY:ShiftMX: ${s.status || (s.type + ' Shift')} (${s.code || 'N/A'})`,
        `DESCRIPTION:Shift for ${getEmp(s.employeeId)?.name || 'Personnel'}\\nLocation: ${s.location}\\nNotes: ${s.notes || 'None'}`,
        `LOCATION:${s.location}`,
        'END:VEVENT'
      ]);
    });

    ics.push('END:VCALENDAR');
    return ics.join('\r\n');
  };

  const handleExportPersonal = () => {
    const myShifts = shifts.filter(s => s.employeeId === CURRENT_USER_ID);
    const icsContent = generateICS(myShifts);
    downloadFile(icsContent, `ShiftMX_Schedule_${currentUser.name.replace(/\s+/g, '_')}.ics`, 'text/calendar');
    setIsExportDropdownOpen(false);
  };

  const handleExportFullCSV = () => {
    const headers = ['Date', 'Employee', 'Role', 'Group', 'Type', 'Time', 'Code', 'Status', 'Location', 'Notes'];
    const rows = shifts.map(s => {
      const emp = getEmp(s.employeeId);
      return [
        s.date,
        emp?.name || 'Unassigned',
        emp?.role || '',
        emp?.group || '',
        s.type,
        s.displayTime || '',
        s.code || '',
        s.status || 'Active',
        s.location,
        (s.notes || '').replace(/,/g, ';')
      ].join(',');
    });
    const csvContent = [headers.join(','), ...rows].join('\n');
    downloadFile(csvContent, `ShiftMX_Department_Manifest_${new Date().toISOString().split('T')[0]}.csv`, 'text/csv');
    setIsExportDropdownOpen(false);
  };

  const handleExportSingleShift = (shiftId: string) => {
    const shift = shifts.find(s => s.id === shiftId);
    if (!shift) return;
    const icsContent = generateICS([shift]);
    downloadFile(icsContent, `Shift_${shift.date}_${shift.type}.ics`, 'text/calendar');
  };

  const handleRightClick = (e: React.MouseEvent, shiftId: string) => {
    e.preventDefault();
    const shift = shifts.find(s => s.id === shiftId);
    if (!shift) return;
    setContextMenu({ x: e.clientX, y: e.clientY, visible: true, shiftId: shiftId });
  };

  const validateSwapRequest = (myShift: Shift, targetShift: Shift, targetEmp: Employee): { valid: boolean; reason?: string } => {
    if (targetShift.availabilityStatus === 'BUSY') return { valid: false, reason: "Employee has marked this shift as NOT AVAILABLE for trading." };
    if (!swapConfig.allowHolidaySwaps && (myShift.status === 'HOLIDAY' || targetShift.status === 'HOLIDAY')) return { valid: false, reason: "Department rules prohibit trading Holiday shifts." };
    if (!swapConfig.allowCrossGroupSwaps && currentUser.group !== targetEmp.group) return { valid: false, reason: `Direct swaps between ${currentUser.group} and ${targetEmp.group} are restricted.` };
    const shiftStart = new Date(targetShift.date).getTime();
    const now = Date.now();
    const hoursRemaining = (shiftStart - now) / (1000 * 60 * 60);
    if (hoursRemaining < swapConfig.minLeadTimeHours) return { valid: false, reason: `Requests must be made at least ${swapConfig.minLeadTimeHours} hours in advance.` };
    if (swapConfig.nonTradableLocations.includes(targetShift.location)) return { valid: false, reason: `Shifts at ${targetShift.location} are currently designated as non-tradable.` };
    return { valid: true };
  };

  const initiateTrade = async (targetShiftId: string) => {
    const targetShift = shifts.find(s => s.id === targetShiftId)!;
    const targetEmp = employees.find(e => e.id === targetShift.employeeId)!;
    const myShifts = shifts.filter(s => s.employeeId === CURRENT_USER_ID && !s.status);
    if (myShifts.length === 0) {
      alert("You have no valid shifts to offer for trade!");
      return;
    }
    const myShift = myShifts.find(s => s.date !== targetShift.date) || myShifts[0];
    const validation = validateSwapRequest(myShift, targetShift, targetEmp);
    if (!validation.valid) {
      alert(`Policy Restriction: ${validation.reason}`);
      return;
    }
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
      id: `tr-${Date.now()}`,
      initiatorId: CURRENT_USER_ID,
      initiatorShiftId: proposingTrade.initiatorShiftId,
      targetShiftId: proposingTrade.targetShiftId,
      targetEmployeeId: targetShift.employeeId,
      status: TradeStatus.PROPOSED,
      timestamp: Date.now(),
      aiAnalysis: tradeAnalysis?.reasoning
    };
    setTrades([...trades, newTrade]);
    addNotification({
      recipientId: targetShift.employeeId,
      title: 'Swap Proposal Received',
      message: `${currentUser.name} wants to swap their shift on ${initiatorShift.date} for your shift on ${targetShift.date}.`,
      type: 'TRADE_PROPOSAL',
      tradeId: newTrade.id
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
        employees.filter(e => e.role === 'MANAGER' || e.role === 'LEAD').forEach(manager => {
          addNotification({ recipientId: manager.id, title: 'Action Required: Swap Approval', message: `${initiator.name} and ${target.name} have agreed to swap shifts.`, type: 'MANAGER_ACTION', tradeId: t.id });
        });
      }
      if (action === 'REJECT') {
        newStatus = TradeStatus.REJECTED_BY_B;
        addNotification({ recipientId: t.initiatorId, title: 'Proposal Declined', message: `${target.name} declined your swap proposal.`, type: 'TRADE_UPDATE', tradeId: t.id });
      }
      if (action === 'APPROVE') {
        newStatus = TradeStatus.APPROVED_BY_MANAGER;
        setShifts(prevShifts => prevShifts.map(s => {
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
    const newRequest: TimeOffRequest = {
      id: `rto-${Date.now()}`,
      employeeId: CURRENT_USER_ID,
      type: rtoForm.type,
      startDate: rtoForm.start,
      endDate: rtoForm.end,
      reason: rtoForm.reason,
      status: 'PENDING',
      timestamp: Date.now()
    };
    setTimeOffRequests([newRequest, ...timeOffRequests]);
    setRtoForm({ type: 'PTO', start: '', end: '', reason: '' });
    addNotification({ recipientId: CURRENT_USER_ID, title: 'RTO Submitted', message: `Your request for ${newRequest.type} has been logged and is awaiting manager review.`, type: 'RTO_UPDATE' });
  };

  const handleInitiatePickShift = (shiftId: string) => {
    setConfirmingPickShiftId(shiftId);
  };

  const finalizePickShift = () => {
    if (!confirmingPickShiftId) return;
    const shift = freeShifts.find(s => s.id === confirmingPickShiftId);
    if (!shift) return;

    setFreeShifts(prev => prev.filter(s => s.id !== confirmingPickShiftId));
    setShifts(prev => [...prev, { ...shift, employeeId: CURRENT_USER_ID }]);
    addNotification({ 
      recipientId: CURRENT_USER_ID, 
      title: 'Shift Picked Up', 
      message: `You have successfully picked up the shift on ${shift.date}. It has been added to your personal manifest.`, 
      type: 'TRADE_UPDATE' 
    });
    setConfirmingPickShiftId(null);
  };

  const handleAssignPersonnel = (empId: string) => {
    if (!assigningShiftId) return;
    setShifts(prev => prev.map(s => s.id === assigningShiftId ? { ...s, employeeId: empId } : s));
    setAssigningShiftId(null);
  };

  const coverageMetrics = useMemo(() => {
    const metrics: Record<string, { morning: number, evening: number, night: number }> = {};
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

  const getStatusIcon = (status: string) => {
    switch(status) {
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
      switch(shift.status) {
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

  const renderDashboard = () => (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: 'Active Roster', val: departmentStats.totalAssigned, icon: 'fa-users', color: 'text-indigo-600', bg: 'bg-indigo-50' },
          { label: 'Open Gaps', val: departmentStats.openSlots, icon: 'fa-triangle-exclamation', color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'Absences (SL/VAC)', val: departmentStats.slVacCount, icon: 'fa-user-slash', color: 'text-rose-600', bg: 'bg-rose-50' },
          { label: 'Coverage Index', val: '94%', icon: 'fa-chart-pie', color: 'text-emerald-600', bg: 'bg-emerald-50' },
        ].map(stat => (
          <div key={stat.label} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center gap-5 group hover:shadow-xl hover:-translate-y-1 transition-all">
            <div className={`w-14 h-14 rounded-2xl ${stat.bg} ${stat.color} flex items-center justify-center text-2xl shadow-inner group-hover:scale-110 transition-transform`}>
              <i className={`fa-solid ${stat.icon}`}></i>
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{stat.label}</p>
              <h4 className="text-2xl font-black text-slate-800 tracking-tighter">{stat.val}</h4>
            </div>
          </div>
        ))}
      </div>

      {/* Coverage Visualization & Tools */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden flex flex-col">
          <div className="p-6 bg-slate-900 text-white flex justify-between items-center">
             <div>
               <h3 className="text-xl font-black uppercase tracking-tighter">Draft Manifest Control</h3>
               <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Global department assignment grid</p>
             </div>
             <div className="flex gap-2">
                <button className="px-4 py-2 bg-slate-800 text-xs font-black uppercase tracking-widest rounded-xl hover:bg-indigo-600 transition-colors">Auto-Fill Gaps</button>
                <button className="px-4 py-2 bg-indigo-600 text-xs font-black uppercase tracking-widest rounded-xl shadow-lg shadow-indigo-900/40 hover:bg-indigo-700 transition-all">Publish Live</button>
             </div>
          </div>

          <div className="flex-1 overflow-x-auto custom-scrollbar">
            <table className="w-full border-collapse">
              <thead className="sticky top-0 z-20 bg-slate-50 border-b border-slate-200">
                <tr className="h-12">
                  <th className="w-40 p-3 text-left border-r border-slate-200 sticky left-0 z-30 bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-tighter">Personnel</th>
                  {visibleDates.map(date => (
                    <th key={date.toISOString()} className="p-2 text-center border-r border-slate-200 text-[10px] font-black text-slate-500 uppercase">
                      <div className="opacity-40">{DAYS[date.getDay()]}</div>
                      <div>{date.getDate()}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="text-[10px]">
                {employees.map(emp => (
                  <tr key={emp.id} className="h-12 hover:bg-slate-50 transition-colors border-b border-slate-100">
                    <td className="p-3 border-r border-slate-200 sticky left-0 z-10 bg-white hover:bg-slate-50 flex items-center gap-3">
                       <img src={emp.avatar} className="w-8 h-8 rounded-lg border border-slate-100" alt="" />
                       <div className="truncate">
                         <p className="font-black uppercase truncate">{emp.name}</p>
                         <p className="text-[8px] font-bold text-slate-400 uppercase truncate">{emp.role}</p>
                       </div>
                    </td>
                    {visibleDates.map(date => {
                       const dateStr = date.toISOString().split('T')[0];
                       const shift = shifts.find(s => s.date === dateStr && s.employeeId === emp.id);
                       return (
                         <td key={dateStr} className="p-0 border-r border-slate-50">
                            {shift ? (
                               <div 
                                onClick={() => setAssigningShiftId(shift.id)}
                                className={`w-full h-full flex flex-col justify-center items-center text-center leading-none p-1 transition-all cursor-pointer hover:brightness-95 select-none ${getShiftCellStyles(shift, emp.id === CURRENT_USER_ID)}`}
                               >
                                  {shift.status ? (
                                    <i className={`fa-solid ${getStatusIcon(shift.status)} opacity-60`}></i>
                                  ) : (
                                    <>
                                      <span className="font-black text-[9px]">{shift.displayTime}</span>
                                      <span className="text-[7px] font-bold opacity-50 uppercase">{shift.type.slice(0,3)}</span>
                                    </>
                                  )}
                               </div>
                            ) : (
                               <div 
                                onClick={() => alert("Logic to create new shift here")}
                                className="h-full bg-slate-50/50 cursor-crosshair hover:bg-slate-100 transition-colors"
                               ></div>
                            )}
                         </td>
                       );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Coverage Sidebar */}
        <div className="space-y-8">
           <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-6">
              <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-6 flex justify-between items-center">
                Coverage Summary
                <span className="text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded tracking-tighter">Live Monitor</span>
              </h4>
              <div className="space-y-4">
                {visibleDates.map(date => {
                   const dateStr = date.toISOString().split('T')[0];
                   const m = coverageMetrics[dateStr];
                   const total = m.morning + m.evening + m.night;
                   return (
                     <div key={dateStr} className="flex items-center gap-4 group">
                        <div className="w-12 text-center">
                           <p className="text-[8px] font-black text-slate-400 uppercase">{DAYS[date.getDay()]}</p>
                           <p className="text-sm font-black text-slate-800">{date.getDate()}</p>
                        </div>
                        <div className="flex-1 space-y-1">
                           <div className="flex h-2 rounded-full overflow-hidden bg-slate-100 shadow-inner">
                              <div style={{ width: `${(m.morning/total)*100}%` }} className="bg-amber-400 h-full"></div>
                              <div style={{ width: `${(m.evening/total)*100}%` }} className="bg-indigo-500 h-full"></div>
                              <div style={{ width: `${(m.night/total)*100}%` }} className="bg-slate-800 h-full"></div>
                           </div>
                           <div className="flex justify-between text-[7px] font-black uppercase tracking-widest text-slate-400">
                              <span>M: {m.morning}</span>
                              <span>E: {m.evening}</span>
                              <span>N: {m.night}</span>
                           </div>
                        </div>
                     </div>
                   );
                }).slice(0, 7)}
              </div>
              <button className="w-full mt-6 py-3 border-2 border-dashed border-slate-200 text-slate-400 rounded-2xl text-[9px] font-black uppercase tracking-widest hover:border-indigo-300 hover:text-indigo-500 transition-all">
                Expand Coverage Logs
              </button>
           </div>

           <div className="bg-indigo-900 text-white rounded-3xl p-6 shadow-2xl space-y-4 relative overflow-hidden group">
              <div className="absolute -right-4 -top-4 w-24 h-24 bg-indigo-600 rounded-full blur-3xl opacity-20 group-hover:opacity-40 transition-opacity"></div>
              <div className="flex items-center gap-3 mb-2">
                 <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-xl shadow-lg shadow-indigo-950">
                    <i className="fa-solid fa-robot"></i>
                 </div>
                 <div>
                   <h4 className="text-xs font-black uppercase tracking-widest">Gemini Sentry</h4>
                   <p className="text-[8px] font-bold text-indigo-400 uppercase">Proactive Risk Mitigation</p>
                 </div>
              </div>
              <p className="text-[11px] leading-relaxed text-indigo-100 italic">"I've identified 3 potential labor violations in the next week. MICHAEL has worked 6 consecutive shifts, and BARELA has fewer than 2 days off in Week 4."</p>
              <button className="w-full py-3 bg-white text-indigo-900 rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-indigo-50 transition-all shadow-xl shadow-black/20">
                Fix Draft Conflicts
              </button>
           </div>
        </div>
      </div>
    </div>
  );

  const renderSchedule = () => (
    <div className="flex flex-col h-full overflow-hidden bg-white rounded-xl border border-slate-200 shadow-xl relative animate-in fade-in duration-500">
      <div className="overflow-x-auto custom-scrollbar flex-1">
        <table className="w-full border-collapse table-fixed min-w-full">
          <thead className="sticky top-0 z-20">
            <tr className="bg-slate-50 border-b-2 border-slate-200 h-14">
              <th className="w-48 min-w-[12rem] p-2 text-left border-r border-slate-200 bg-slate-50 sticky left-0 z-30 font-black text-slate-500 uppercase tracking-tighter text-[10px]">
                Personnel Manifest
              </th>
              {visibleDates.map((date) => (
                <th key={date.toISOString()} className={`p-1 text-center border-r border-slate-200 font-black text-slate-600 uppercase tracking-tighter last:border-r-0 ${viewMode === 'month' ? 'w-10 text-[8px]' : 'w-32 text-[10px]'}`}>
                  <div className="opacity-50">{DAYS[date.getDay()]}</div>
                  <div className={`mt-0.5 ${viewMode === 'month' ? 'text-[10px]' : 'text-xs'}`}>{date.getDate()}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-[10px]">
            {orderedGroupNames.map((groupName) => (
              <Fragment key={groupName}>
                <tr className="bg-slate-50/50 border-y border-slate-200">
                  <td colSpan={visibleDates.length + 1} className="p-1.5 px-3 sticky left-0 z-10 font-black text-slate-400 bg-slate-50 uppercase tracking-widest text-[9px]">
                    {groupName}
                  </td>
                </tr>
                {groupedEmployees[groupName].map(emp => (
                  <tr key={emp.id} className="h-14 hover:bg-slate-50 transition-colors">
                    <td className="p-2 border-r border-slate-200 sticky left-0 z-10 bg-white hover:bg-slate-50 font-black text-slate-800 border-b border-slate-100 flex items-center gap-2">
                      <div className="w-1 h-6 rounded-full bg-slate-200 shrink-0"></div>
                      <span className="truncate uppercase text-[11px] tracking-tight">{emp.name}</span>
                      {emp.id === CURRENT_USER_ID && <span className="text-[7px] bg-indigo-600 text-white px-1 py-0.5 rounded font-black">YOU</span>}
                    </td>
                    {visibleDates.map((date) => {
                      const dateStr = date.toISOString().split('T')[0];
                      const techShift = shifts.find(s => s.employeeId === emp.id && s.date === dateStr);
                      const isMe = emp.id === CURRENT_USER_ID;
                      return (
                        <td key={dateStr} className="p-0 border-r border-slate-100 align-middle">
                          {techShift ? (
                            <div 
                              onContextMenu={(e) => handleRightClick(e, techShift.id)}
                              className={`w-full h-full p-1 flex flex-col justify-center items-center text-center leading-tight transition-all cursor-context-menu select-none border-b border-slate-100 relative group/cell ${getShiftCellStyles(techShift, isMe)}`}
                            >
                              {techShift.status && !isMe && (
                                <div className={`absolute left-0 top-0 bottom-0 w-1 ${
                                  techShift.status === 'HOLIDAY' ? 'bg-sky-500' :
                                  techShift.status === 'VAC' ? 'bg-teal-500' :
                                  techShift.status === 'SL' ? 'bg-amber-500' :
                                  techShift.status === 'LOA' ? 'bg-rose-500' :
                                  'bg-slate-300'
                                }`}></div>
                              )}
                              <div className="absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-slate-900 text-white text-[8px] font-black uppercase tracking-widest rounded shadow-xl opacity-0 group-hover/cell:opacity-100 transition-opacity pointer-events-none z-50 whitespace-nowrap border border-slate-700">
                                {techShift.type} Shift
                                <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-900"></div>
                              </div>
                              {techShift.availabilityStatus === 'OPEN' && (
                                <div className={`absolute top-0.5 left-0.5 flex items-center gap-1 px-1 bg-emerald-500 text-white rounded-[2px] font-black uppercase tracking-tighter z-10 shadow-sm animate-pulse ${viewMode === 'month' ? 'text-[6px]' : 'text-[7px]'}`}>
                                  <i className="fa-solid fa-right-left"></i> {viewMode === 'month' ? '' : 'OPEN'}
                                </div>
                              )}
                              {techShift.availabilityStatus === 'BUSY' && (
                                <div className={`absolute top-0.5 left-0.5 flex items-center gap-1 px-1 bg-rose-500 text-white rounded-[2px] font-black uppercase tracking-tighter z-10 shadow-sm ${viewMode === 'month' ? 'text-[6px]' : 'text-[7px]'}`}>
                                  <i className="fa-solid fa-lock"></i> {viewMode === 'month' ? '' : 'BUSY'}
                                </div>
                              )}
                              {techShift.status ? (
                                <div className="flex flex-col items-center gap-0.5">
                                  <i className={`fa-solid ${getStatusIcon(techShift.status)} mb-0.5 opacity-80 ${viewMode === 'month' ? 'text-[10px]' : 'text-[12px]'}`}></i>
                                  {viewMode === 'week' && <span className="font-black text-[8px] uppercase tracking-tighter truncate max-w-full">{techShift.notes || techShift.status}</span>}
                                </div>
                              ) : (
                                <>
                                  <span className={`font-black ${viewMode === 'month' ? 'text-[8px]' : 'text-[10px]'}`}>{techShift.displayTime}</span>
                                  {viewMode === 'week' && techShift.code && <span className="font-bold text-[9px] opacity-70 truncate max-w-full">{techShift.code}</span>}
                                </>
                              )}
                            </div>
                          ) : (
                            <div className="h-full bg-slate-50/30 border-b border-slate-100"></div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderRTO = () => (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="p-6 bg-slate-900 text-white flex items-center gap-4">
          <div className="w-12 h-12 bg-rose-600 rounded-xl flex items-center justify-center text-xl shadow-lg">
             <i className="fa-solid fa-calendar-day"></i>
          </div>
          <div>
            <h3 className="text-xl font-black uppercase tracking-tighter">Time Off Request (RTO)</h3>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Submit vacation, sick leave, or other absence requests</p>
          </div>
        </div>
        <form onSubmit={handleSubmitRTO} className="p-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Request Type</label>
            <select className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold uppercase focus:ring-2 focus:ring-rose-500 outline-none" value={rtoForm.type} onChange={e => setRtoForm({...rtoForm, type: e.target.value as TimeOffType})}>
              <option value="VACATION">Vacation (VAC)</option>
              <option value="PTO">Paid Time Off (PTO)</option>
              <option value="FMLA">FMLA Leave</option>
              <option value="UTO">Unpaid Time Off (UTO)</option>
              <option value="SL">Sick Leave (SL)</option>
              <option value="JURY_DUTY">Jury Duty</option>
              <option value="BEREAVEMENT">Bereavement</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Start Date</label>
              <input type="date" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-rose-500 outline-none" value={rtoForm.start} onChange={e => setRtoForm({...rtoForm, start: e.target.value})} />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">End Date</label>
              <input type="date" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-rose-500 outline-none" value={rtoForm.end} onChange={e => setRtoForm({...rtoForm, end: e.target.value})} />
            </div>
          </div>
          <div className="md:col-span-2 space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Reason / Additional Comments</label>
            <textarea className="w-full h-24 p-4 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-rose-500 outline-none resize-none" placeholder="Provide brief context for the request..." value={rtoForm.reason} onChange={e => setRtoForm({...rtoForm, reason: e.target.value})}></textarea>
          </div>
          <div className="md:col-span-2 flex justify-end pt-4">
            <button type="submit" className="px-8 py-3 bg-rose-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-rose-700 shadow-lg shadow-rose-200 transition-all active:scale-95">Submit Request</button>
          </div>
        </form>
      </div>
    </div>
  );

  const renderPickX = () => (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between border-b border-slate-200 pb-4">
        <div>
          <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tighter">Pick Free Shift (PickX)</h3>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Available extra hours and overtime opportunities</p>
        </div>
        <div className="px-4 py-2 bg-indigo-50 border border-indigo-100 rounded-lg text-indigo-600 text-[10px] font-black uppercase tracking-widest">{freeShifts.length} Shifts Available</div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {freeShifts.length === 0 ? (
          <div className="md:col-span-2 p-20 text-center bg-white rounded-2xl border border-slate-200 shadow-sm"><i className="fa-solid fa-ghost text-4xl text-slate-100 mb-4"></i><p className="text-slate-400 text-sm font-medium">No open shifts currently available for pickup.</p></div>
        ) : (
          freeShifts.map(shift => (
            <div key={shift.id} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-lg transition-all border-l-4 border-l-emerald-500 group">
              <div className="flex justify-between items-start mb-4">
                <div className="space-y-1">
                   <div className="flex items-center gap-2"><span className="px-2 py-0.5 bg-emerald-100 text-emerald-600 text-[8px] font-black rounded uppercase tracking-tighter">Available</span><span className="text-[10px] font-black text-slate-400 uppercase">{shift.location}</span></div>
                   <p className="text-lg font-black text-slate-800 tracking-tight">{shift.date}</p>
                   <p className="text-sm font-bold text-slate-500">{shift.displayTime} <span className="opacity-30 mx-1">|</span> {shift.code}</p>
                </div>
                <div className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center text-slate-300 group-hover:text-emerald-500 group-hover:bg-emerald-50 transition-colors"><i className="fa-solid fa-plus-circle text-2xl"></i></div>
              </div>
              <button onClick={() => handleInitiatePickShift(shift.id)} className="w-full py-3 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-600 transition-all shadow-lg shadow-slate-900/10 active:scale-95">Claim Shift</button>
            </div>
          ))
        )}
      </div>
    </div>
  );

  const getRangeLabel = () => {
    const start = visibleDates[0];
    const end = visibleDates[visibleDates.length - 1];
    const options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' };
    return `${start.toLocaleDateString(undefined, options)} — ${end.toLocaleDateString(undefined, options)}`.toUpperCase();
  };

  const renderTrades = () => (
    <div className="space-y-4 max-w-3xl mx-auto pb-20 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {trades.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-slate-200 shadow-sm"><div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300"><i className="fa-solid fa-shuffle text-2xl"></i></div><h3 className="text-lg font-bold text-slate-800 tracking-tight">Trade Manifest Empty</h3><p className="text-slate-400 text-sm mt-1 max-w-xs mx-auto font-medium">No active shift exchanges detected. Right-click any shift on the manifest to initiate a proposal.</p></div>
      ) : (
        trades.sort((a,b) => b.timestamp - a.timestamp).map(t => {
          const initiator = getEmp(t.initiatorId)!;
          const target = getEmp(t.targetEmployeeId)!;
          const iShift = shifts.find(s => s.id === t.initiatorShiftId)!;
          const tShift = shifts.find(s => s.id === t.targetShiftId)!;
          const isTarget = t.targetEmployeeId === CURRENT_USER_ID;
          return (
            <div key={t.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow">
              <div className="p-4 bg-slate-50/50 border-b border-slate-100 flex justify-between items-center"><div className="flex items-center gap-3"><span className="font-black text-[10px] text-slate-400 uppercase tracking-widest">PROP: {t.id.slice(-6)}</span><div className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-tighter ${t.status === TradeStatus.PROPOSED ? 'bg-amber-100 text-amber-600' : t.status.includes('REJECTED') ? 'bg-rose-100 text-rose-600' : 'bg-emerald-100 text-emerald-600'}`}>{t.status.replace(/_/g, ' ')}</div></div><span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">{new Date(t.timestamp).toLocaleDateString()}</span></div>
              <div className="p-6 grid grid-cols-3 gap-4 items-center">
                <div className="text-center space-y-2"><img src={initiator.avatar} className="w-12 h-12 rounded-full mx-auto border-2 border-slate-100 shadow-sm" alt="" /><p className="font-black text-[10px] uppercase tracking-tighter text-slate-700">{initiator.name}</p><div className="p-2 bg-slate-50 rounded-lg border border-slate-100 text-[9px]"><p className="font-bold text-slate-500">{iShift.date}</p><p className="text-slate-400">{iShift.displayTime}</p></div></div>
                <div className="text-center"><div className="w-10 h-10 bg-indigo-50 text-indigo-400 rounded-full flex items-center justify-center mx-auto mb-1 border border-indigo-100 shadow-sm"><i className="fa-solid fa-right-left text-sm"></i></div><span className="text-[8px] font-black text-indigo-300 uppercase tracking-widest">Exchange</span></div>
                <div className="text-center space-y-2"><img src={target.avatar} className="w-12 h-12 rounded-full mx-auto border-2 border-indigo-100 shadow-sm" alt="" /><p className="font-black text-[10px] uppercase tracking-tighter text-indigo-600">{target.name}</p><div className="p-2 bg-indigo-50 rounded-lg border border-indigo-100 text-[9px]"><p className="font-bold text-indigo-700">{tShift.date}</p><p className="text-indigo-600">{tShift.displayTime}</p></div></div>
              </div>
              <div className="p-4 bg-white border-t border-slate-100 flex gap-2">
                {isTarget && t.status === TradeStatus.PROPOSED && (<><button onClick={() => handleTradeAction(t.id, 'REJECT')} className="flex-1 py-2 rounded-lg bg-white border border-slate-200 text-[10px] font-black uppercase tracking-widest text-slate-500 hover:bg-slate-50">Decline</button><button onClick={() => handleTradeAction(t.id, 'ACCEPT')} className="flex-1 py-2 rounded-lg bg-indigo-600 text-white text-[10px] font-black uppercase tracking-widest hover:bg-indigo-700 shadow-lg shadow-indigo-100">Accept Swap</button></>)}
                {isManager && t.status === TradeStatus.ACCEPTED_BY_B && (<button onClick={() => handleTradeAction(t.id, 'APPROVE')} className="w-full py-2 rounded-lg bg-emerald-600 text-white text-[10px] font-black uppercase tracking-widest hover:bg-emerald-700 shadow-lg shadow-emerald-100">Approve & Synch</button>)}
              </div>
            </div>
          );
        })
      )}
    </div>
  );

  // Added renderSettings function to fix missing name error
  const renderSettings = () => (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="p-6 bg-slate-900 text-white flex items-center gap-4">
          <div className="w-12 h-12 bg-slate-700 rounded-xl flex items-center justify-center text-xl shadow-lg">
             <i className="fa-solid fa-gears"></i>
          </div>
          <div>
            <h3 className="text-xl font-black uppercase tracking-tighter">Department Governance</h3>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Configure shift exchange policies and compliance rules</p>
          </div>
        </div>
        
        <div className="p-8 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Min Lead Time (Hours)</label>
                <input 
                  type="number" 
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={swapConfig.minLeadTimeHours}
                  onChange={(e) => setSwapConfig({...swapConfig, minLeadTimeHours: parseInt(e.target.value) || 0})}
                />
              </div>
              
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                <div>
                  <p className="text-xs font-black text-slate-800 uppercase">Allow Holiday Swaps</p>
                  <p className="text-[9px] text-slate-400 font-bold uppercase">Permit trades on designated holidays</p>
                </div>
                <button 
                  onClick={() => setSwapConfig({...swapConfig, allowHolidaySwaps: !swapConfig.allowHolidaySwaps})}
                  className={`w-12 h-6 rounded-full transition-all relative ${swapConfig.allowHolidaySwaps ? 'bg-indigo-600' : 'bg-slate-300'}`}
                >
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${swapConfig.allowHolidaySwaps ? 'left-7' : 'left-1'}`}></div>
                </button>
              </div>

              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                <div>
                  <p className="text-xs font-black text-slate-800 uppercase">Cross-Group Swaps</p>
                  <p className="text-[9px] text-slate-400 font-bold uppercase">Allow Staff vs Traveler exchanges</p>
                </div>
                <button 
                  onClick={() => setSwapConfig({...swapConfig, allowCrossGroupSwaps: !swapConfig.allowCrossGroupSwaps})}
                  className={`w-12 h-6 rounded-full transition-all relative ${swapConfig.allowCrossGroupSwaps ? 'bg-indigo-600' : 'bg-slate-300'}`}
                >
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${swapConfig.allowCrossGroupSwaps ? 'left-7' : 'left-1'}`}></div>
                </button>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                <div>
                  <p className="text-xs font-black text-slate-800 uppercase">Lead Approval Required</p>
                  <p className="text-[9px] text-slate-400 font-bold uppercase">All swaps must be vetted by a Lead/Manager</p>
                </div>
                <button 
                  onClick={() => setSwapConfig({...swapConfig, requireLeadApproval: !swapConfig.requireLeadApproval})}
                  className={`w-12 h-6 rounded-full transition-all relative ${swapConfig.requireLeadApproval ? 'bg-indigo-600' : 'bg-slate-300'}`}
                >
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${swapConfig.requireLeadApproval ? 'left-7' : 'left-1'}`}></div>
                </button>
              </div>

              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Non-Tradable Locations (Comma separated)</label>
                <input 
                  type="text" 
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={swapConfig.nonTradableLocations.join(', ')}
                  onChange={(e) => setSwapConfig({...swapConfig, nonTradableLocations: e.target.value.split(',').map(s => s.trim()).filter(s => s !== '')})}
                  placeholder="On-Call, Trauma, etc."
                />
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-100">
             <div className="bg-amber-50 p-6 rounded-2xl border border-amber-100 flex gap-5">
                <div className="w-12 h-12 bg-amber-500 text-white rounded-xl flex items-center justify-center text-xl shrink-0 shadow-lg shadow-amber-200">
                   <i className="fa-solid fa-triangle-exclamation"></i>
                </div>
                <div>
                   <h5 className="text-xs font-black text-amber-800 uppercase tracking-widest mb-1">Policy Enforcement Warning</h5>
                   <p className="text-[10px] text-amber-700 font-bold leading-relaxed opacity-80">
                      Changes to governance settings will take effect immediately. Gemini Sentry and the Trade Audit engine will use these new parameters for all future requests. Existing pending requests will not be automatically re-audited.
                   </p>
                </div>
             </div>
          </div>
        </div>
      </div>
    </div>
  );

  const getContextMenuOptions = () => {
    if (!contextMenu.shiftId) return [];
    const shift = shifts.find(s => s.id === contextMenu.shiftId);
    if (!shift) return [];
    const isMe = shift.employeeId === CURRENT_USER_ID;
    const baseOptions = [
      { label: 'Export to Calendar', icon: 'fa-calendar-plus', onClick: () => handleExportSingleShift(shift.id) },
      { label: 'View Personnel Details', icon: 'fa-id-card', onClick: () => { /* TODO: Open personnel detail view */ } },
    ];
    if (isMe) {
      return [
        { label: shift.availabilityStatus === 'OPEN' ? 'Remove Availability' : 'Mark Open for Trade', icon: 'fa-right-left', onClick: () => handleSetAvailability(shift.id, shift.availabilityStatus === 'OPEN' ? 'NONE' : 'OPEN') },
        { label: shift.availabilityStatus === 'BUSY' ? 'Make Tradable' : 'Mark as Unavailable', icon: 'fa-lock', onClick: () => handleSetAvailability(shift.id, shift.availabilityStatus === 'BUSY' ? 'NONE' : 'BUSY') },
        { label: 'Assign Status / Note', icon: 'fa-edit', onClick: () => setEditingNotesShiftId(contextMenu.shiftId) },
        ...baseOptions
      ];
    } else {
      const opts = [{ label: 'Initiate Exchange', icon: 'fa-right-left', onClick: () => initiateTrade(contextMenu.shiftId!) }, ...baseOptions];
      if (isManager) {
        opts.push({ label: 'Reassign Slot', icon: 'fa-user-pen', onClick: () => setAssigningShiftId(contextMenu.shiftId) });
      }
      return opts;
    }
  };

  const navItems = [
    ...(isManager ? [{ id: 'dashboard', icon: 'fa-chart-line', label: 'Management', color: 'bg-indigo-600' }] : []),
    { id: 'schedule', icon: 'fa-table-cells', label: 'Schedule', color: 'bg-indigo-600' },
    { id: 'rto', icon: 'fa-calendar-day', label: 'Request Time Off', color: 'bg-rose-600' },
    { id: 'pickx', icon: 'fa-plus-circle', label: 'Pick Free Shift', color: 'bg-emerald-600' },
    { id: 'trades', icon: 'fa-right-left', label: 'Exchanges', color: 'bg-amber-600' },
    { id: 'notifications', icon: 'fa-bolt', label: 'Alerts', color: 'bg-indigo-600' },
    ...(isManager ? [{ id: 'settings', icon: 'fa-gears', label: 'Governance', color: 'bg-slate-700' }] : [])
  ];

  const activeShift = useMemo(() => contextMenu.shiftId ? shifts.find(s => s.id === contextMenu.shiftId) : null, [contextMenu.shiftId, shifts]);
  const getShiftIcon = (type: string) => {
    switch(type) {
      case 'Morning': return 'fa-sun';
      case 'Day': return 'fa-cloud-sun';
      case 'Evening': return 'fa-cloud-moon';
      case 'Night': return 'fa-moon';
      default: return 'fa-calendar-day';
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <aside className={`bg-slate-900 flex flex-col transition-all duration-300 ease-in-out border-r border-slate-800 shrink-0 ${isSidebarCollapsed ? 'w-20' : 'w-64'}`}>
        <div className="p-6 flex items-center gap-4 border-b border-slate-800"><div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center shrink-0 shadow-lg shadow-indigo-900/50"><i className="fa-solid fa-hospital-user text-white text-xl"></i></div>{!isSidebarCollapsed && (<div className="animate-in fade-in duration-500"><h1 className="text-lg font-black text-white tracking-tighter uppercase leading-none">ShiftMX <span className="text-indigo-400">Pro</span></h1><p className="text-[8px] font-black text-slate-500 uppercase tracking-widest mt-1">Management Suite</p></div>)}</div>
        <nav className="flex-1 py-6 px-3 space-y-1">
          {navItems.map(nav => (
            <button key={nav.id} onClick={() => setActiveTab(nav.id as any)} className={`w-full group flex items-center gap-4 px-4 py-3 rounded-xl transition-all relative ${activeTab === nav.id ? `${nav.color} text-white shadow-lg shadow-black/30` : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800'}`}>
              <i className={`fa-solid ${nav.icon} text-lg w-6 shrink-0`}></i>
              {!isSidebarCollapsed && (<div className="flex flex-col items-start leading-none animate-in fade-in duration-300"><span className="text-[10px] font-black uppercase tracking-widest">{nav.label}</span>{nav.id === 'notifications' && (<span className="text-[8px] font-bold text-slate-400 mt-1 uppercase">{notifications.filter(n => !n.read && n.recipientId === CURRENT_USER_ID).length} Active Alerts</span>)}</div>)}
              {nav.id === 'notifications' && notifications.some(n => !n.read && n.recipientId === CURRENT_USER_ID) && (<span className="absolute top-3 right-3 w-2 h-2 bg-rose-500 rounded-full border-2 border-slate-900"></span>)}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-slate-800 space-y-4">
          <button onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)} className="w-full flex items-center gap-4 px-4 py-2 text-slate-600 hover:text-slate-300 transition-colors"><i className={`fa-solid ${isSidebarCollapsed ? 'fa-angles-right' : 'fa-angles-left'} w-6`}></i>{!isSidebarCollapsed && <span className="text-[10px] font-black uppercase tracking-widest">Collapse View</span>}</button>
          <div className={`bg-slate-800/50 rounded-xl p-3 flex items-center gap-3 ${isSidebarCollapsed ? 'justify-center' : ''}`}><img src={currentUser.avatar} className="w-10 h-10 rounded-lg border-2 border-indigo-500 shadow-sm" alt="" />{!isSidebarCollapsed && (<div className="animate-in fade-in duration-300 truncate"><p className="text-[10px] font-black text-white uppercase truncate">{currentUser.name}</p><p className="text-[8px] font-bold text-indigo-400 uppercase">{currentUser.role}</p></div>)}</div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-20 bg-white border-b border-slate-200 px-8 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-8">
            <div className="space-y-0.5"><div className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest"><span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span> Department Live</div><h2 className="text-xl font-black text-slate-900 tracking-tighter uppercase">{activeTab} Monitor</h2></div>
            {(activeTab === 'schedule' || activeTab === 'dashboard') && (<div className="flex items-center gap-4"><div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg shadow-sm overflow-hidden p-0.5"><button onClick={() => navigateDate('prev')} className="px-3 py-1.5 text-slate-400 hover:text-indigo-600 hover:bg-white rounded-md transition-all"><i className="fa-solid fa-chevron-left text-[10px]"></i></button><div className="px-6 text-[10px] font-black text-slate-700 uppercase tracking-widest min-w-[240px] text-center">{getRangeLabel()}</div><button onClick={() => navigateDate('next')} className="px-3 py-1.5 text-slate-400 hover:text-indigo-600 hover:bg-white rounded-md transition-all"><i className="fa-solid fa-chevron-right text-[10px]"></i></button></div></div>)}
          </div>

          <div className="flex items-center gap-4">
            {(activeTab === 'schedule' || activeTab === 'dashboard') && (
              <><div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200"><button onClick={() => setViewMode('week')} className={`px-4 py-1.5 rounded-md text-[9px] font-black uppercase transition-all ${viewMode === 'week' ? 'bg-white text-indigo-600 shadow-sm border border-slate-200' : 'text-slate-400'}`}>Week</button><button onClick={() => setViewMode('month')} className={`px-4 py-1.5 rounded-md text-[9px] font-black uppercase transition-all ${viewMode === 'month' ? 'bg-white text-indigo-600 shadow-sm border border-slate-200' : 'text-slate-400'}`}>Month</button></div><div className="w-px h-8 bg-slate-200 mx-2"></div><div className="relative"><i className="fa-solid fa-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-300 text-[10px]"></i><input type="text" placeholder="SEARCH PERSONNEL..." className="pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-[10px] font-black uppercase tracking-widest focus:ring-1 focus:ring-indigo-500 w-48 transition-all shadow-inner" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}/></div></>
            )}
            
            <div className="relative" ref={exportDropdownRef}>
              <button 
                onClick={() => setIsExportDropdownOpen(!isExportDropdownOpen)}
                className="px-5 py-2 bg-slate-900 text-white rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-slate-800 shadow-lg shadow-slate-900/20 transition-all flex items-center gap-2"
              >
                <i className="fa-solid fa-cloud-arrow-down"></i> Export
              </button>
              {isExportDropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-2xl py-2 z-[70] animate-in fade-in slide-in-from-top-2 duration-200">
                   <p className="px-4 py-2 text-[8px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-50">Data Extraction</p>
                   <button onClick={handleExportPersonal} className="w-full text-left px-4 py-3 text-[10px] font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-3"><i className="fa-solid fa-calendar-check text-indigo-500"></i> Personal Schedule (.ics)</button>
                   <button onClick={handleExportFullCSV} className="w-full text-left px-4 py-3 text-[10px] font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-3"><i className="fa-solid fa-table text-emerald-500"></i> Full Manifest (.csv)</button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-8 overflow-y-auto custom-scrollbar">
          {activeTab === 'dashboard' && renderDashboard()}
          {activeTab === 'schedule' && renderSchedule()}
          {activeTab === 'trades' && renderTrades()}
          {activeTab === 'settings' && renderSettings()}
          {activeTab === 'rto' && renderRTO()}
          {activeTab === 'pickx' && renderPickX()}
          {activeTab === 'notifications' && (
            <div className="max-w-2xl mx-auto space-y-3">
               {notifications.filter(n => n.recipientId === CURRENT_USER_ID).length === 0 ? (
                 <div className="text-center py-20 bg-white rounded-2xl border border-slate-200 shadow-sm"><i className="fa-solid fa-check-circle text-4xl text-emerald-100 mb-4"></i><h3 className="text-lg font-bold text-slate-800">No Alerts</h3><p className="text-slate-400 text-sm mt-1">You are all caught up with your notifications.</p></div>
               ) : (
                 notifications.filter(n => n.recipientId === CURRENT_USER_ID).map(n => (
                    <div key={n.id} onClick={() => markNotificationAsRead(n.id)} className={`p-5 rounded-2xl border transition-all cursor-pointer group flex gap-5 ${n.read ? 'bg-slate-50 border-slate-100 opacity-60' : 'bg-white border-indigo-200 shadow-lg shadow-indigo-100/50'}`}>
                       <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${n.read ? 'bg-slate-100 text-slate-400' : n.type === 'RTO_UPDATE' ? 'bg-rose-600 text-white' : 'bg-indigo-600 text-white'}`}><i className={`fa-solid ${n.type === 'TRADE_PROPOSAL' ? 'fa-shuffle' : n.type === 'RTO_UPDATE' ? 'fa-calendar-day' : 'fa-envelope-open-text'} text-lg`}></i></div>
                       <div className="flex-1"><p className={`text-[10px] font-black uppercase mb-1 tracking-widest ${n.read ? 'text-slate-400' : 'text-indigo-600'}`}>{n.title}</p><p className="text-sm text-slate-800 font-bold leading-tight group-hover:text-indigo-600 transition-colors">{n.message}</p><p className="text-[9px] text-slate-400 mt-3 uppercase font-black tracking-widest flex items-center gap-2"><i className="fa-solid fa-clock opacity-50"></i>{new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p></div>
                       {!n.read && <div className="w-3 h-3 rounded-full bg-indigo-600 self-center ring-4 ring-indigo-50"></div>}
                    </div>
                 ))
               )}
            </div>
          )}
        </main>
      </div>

      <NoteModal shift={shifts.find(s => s.id === editingNotesShiftId) || null} onSave={handleSaveNotes} onCancel={() => setEditingNotesShiftId(null)} />
      
      <PickConfirmModal 
        shift={freeShifts.find(s => s.id === confirmingPickShiftId) || null} 
        onConfirm={finalizePickShift} 
        onCancel={() => setConfirmingPickShiftId(null)} 
      />

      <ShiftAssignModal 
        shift={shifts.find(s => s.id === assigningShiftId) || null}
        employees={employees}
        onAssign={handleAssignPersonnel}
        onCancel={() => setAssigningShiftId(null)}
      />

      <TradeModal initiatorShift={shifts.find(s => s.id === proposingTrade.initiatorShiftId) || null} targetShift={shifts.find(s => s.id === proposingTrade.targetShiftId) || null} targetEmployee={proposingTrade.targetShiftId ? employees.find(e => e.id === shifts.find(s => s.id === proposingTrade.targetShiftId)?.employeeId) || null : null} onConfirm={confirmTrade} onCancel={() => { setProposingTrade({ targetShiftId: null, initiatorShiftId: null }); setTradeAnalysis(undefined); }} isAnalyzing={isAnalyzing} analysis={tradeAnalysis} />
      <ContextMenu x={contextMenu.x} y={contextMenu.y} visible={contextMenu.visible} onClose={() => setContextMenu({ ...contextMenu, visible: false })} options={getContextMenuOptions()} header={activeShift ? { title: `${activeShift.type} Shift`, subtitle: `${activeShift.date} • ${activeShift.displayTime || activeShift.status || ''}`, icon: getShiftIcon(activeShift.type) } : undefined} />
    </div>
  );
};

export default App;
