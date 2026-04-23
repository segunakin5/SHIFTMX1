/**
 * React Query hooks for all Supabase data fetching and mutations.
 * Provides caching, background refetching, and optimistic updates.
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as api from '../services/api';
import type { Shift, TradeRequest, TimeOffRequest, SwapConfig, Notification,
  Equipment, ServiceRequest, ServiceRequestComment, Callout, OnCallAssignment,
  Meeting, BreakSchedule, EmployeeDeadline,
  TimeLogEntry, TimeLogStatus,
  School, Student, StudentPairing, StudentCompetency,
  BulletinPost, BulletinReaction, BulletinComment,
  SocialReactionEmoji,
  Resource } from '../../types';
import type { EquipmentUpdate, EquipmentPostMode } from '../../types';

// --- Query Keys ---
export const queryKeys = {
  employees: ['employees'] as const,
  employee: (id: string) => ['employees', id] as const,
  shifts: (range?: { start: string; end: string }) => ['shifts', range] as const,
  freeShifts: ['freeShifts'] as const,
  trades: ['trades'] as const,
  timeOffRequests: (employeeId?: string) => ['timeOffRequests', employeeId] as const,
  notifications: (recipientId: string) => ['notifications', recipientId] as const,
  swapConfig: (department: string) => ['swapConfig', department] as const,
  equipment: ['equipment'] as const,
  serviceRequests: (equipmentId?: string) => ['serviceRequests', equipmentId] as const,
  serviceRequestComments: (srId: string) => ['serviceRequestComments', srId] as const,
  callouts: (range?: { start: string; end: string }) => ['callouts', range] as const,
  onCall: (range?: { start: string; end: string }) => ['onCall', range] as const,
  meetings: (range?: { start: string; end: string }) => ['meetings', range] as const,
  meetingAttendees: (meetingId: string) => ['meetingAttendees', meetingId] as const,
  breakSchedules: (date: string) => ['breakSchedules', date] as const,
  timeLog: (scope: string) => ['timeLog', scope] as const,
  deadlines: (employeeId?: string) => ['deadlines', employeeId] as const,
  schools: ['schools'] as const,
  students: (schoolId?: string) => ['students', schoolId] as const,
  studentPairings: (date?: string) => ['studentPairings', date] as const,
  studentCompetencies: (studentId: string) => ['studentCompetencies', studentId] as const,
  bulletinPosts: ['bulletinPosts'] as const,
  bulletinComments: (postId: string) => ['bulletinComments', postId] as const,
  stockAlerts: (department?: string) => ['stockAlerts', department] as const,
  socialRooms: ['socialRooms'] as const,
  socialMemberships: ['socialMemberships'] as const,
  socialPosts: (roomId: string) => ['socialPosts', roomId] as const,
  socialReportsOpen: ['socialReportsOpen'] as const,
  resources: ['resources'] as const,
  resource: (id: string) => ['resources', id] as const,
};

// --- Employees ---

export function useEmployees() {
  return useQuery({
    queryKey: queryKeys.employees,
    queryFn: api.fetchEmployees,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

export function useEmployee(id: string) {
  return useQuery({
    queryKey: queryKeys.employee(id),
    queryFn: () => api.fetchEmployee(id),
    enabled: !!id,
  });
}

// --- Shifts ---

export function useShifts(dateRange?: { start: string; end: string }) {
  return useQuery({
    queryKey: queryKeys.shifts(dateRange),
    queryFn: () => api.fetchShifts(dateRange),
    staleTime: 30 * 1000, // 30 seconds
  });
}

export function useFreeShifts() {
  return useQuery({
    queryKey: queryKeys.freeShifts,
    queryFn: api.fetchFreeShifts,
    staleTime: 30 * 1000,
  });
}

export function useUpdateShift() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<Shift> }) =>
      api.updateShift(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shifts'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.freeShifts });
    },
  });
}

// --- Trades ---

export function useTrades() {
  return useQuery({
    queryKey: queryKeys.trades,
    queryFn: api.fetchTrades,
    staleTime: 15 * 1000,
  });
}

export function useCreateTrade() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (trade: Omit<TradeRequest, 'id' | 'timestamp'>) => api.createTrade(trade),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.trades });
    },
  });
}

export function useUpdateTradeStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: TradeRequest['status'] }) =>
      api.updateTradeStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.trades });
      queryClient.invalidateQueries({ queryKey: ['shifts'] });
    },
  });
}

// --- Time Off ---

export function useTimeOffRequests(employeeId?: string) {
  return useQuery({
    queryKey: queryKeys.timeOffRequests(employeeId),
    queryFn: () => api.fetchTimeOffRequests(employeeId),
    staleTime: 30 * 1000,
  });
}

export function useCreateTimeOffRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: Omit<TimeOffRequest, 'id' | 'timestamp'>) =>
      api.createTimeOffRequest(request),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['timeOffRequests'] });
    },
  });
}

export function useUpdateTimeOffStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'APPROVED' | 'DENIED' }) =>
      api.updateTimeOffStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['timeOffRequests'] });
    },
  });
}

// --- Notifications ---

export function useNotifications(recipientId?: string) {
  return useQuery({
    queryKey: queryKeys.notifications(recipientId || ''),
    queryFn: () => api.fetchNotifications(recipientId || ''),
    enabled: !!recipientId,
    staleTime: 10 * 1000,
    refetchInterval: 30 * 1000, // Poll every 30s
  });
}

export function useCreateNotification() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (notification: Omit<Notification, 'id' | 'timestamp'>) =>
      api.createNotification(notification),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.markNotificationRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

// --- Swap Config ---

export function useSwapConfig(department: string) {
  return useQuery({
    queryKey: queryKeys.swapConfig(department),
    queryFn: () => api.fetchSwapConfig(department),
    staleTime: 5 * 60 * 1000,
  });
}

export function useUpdateSwapConfig() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ department, config }: { department: string; config: SwapConfig }) =>
      api.updateSwapConfig(department, config),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['swapConfig'] });
    },
  });
}

// --- AI Analysis ---

export function useAnalyzeTrade() {
  return useMutation({
    mutationFn: (params: {
      initiatorId: string;
      targetEmployeeId: string;
      initiatorShiftId: string;
      targetShiftId: string;
    }) => api.analyzeTradeConflictViaApi(
      params.initiatorId,
      params.targetEmployeeId,
      params.initiatorShiftId,
      params.targetShiftId,
    ),
  });
}

// ═══════════════════════════════════════════════════════════
// Department Hub Expansion hooks
// ═══════════════════════════════════════════════════════════

// --- Equipment ---

export function useEquipment() {
  return useQuery({
    queryKey: queryKeys.equipment,
    queryFn: api.fetchEquipment,
    staleTime: 60 * 1000,
  });
}

export function useCreateEquipment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (eq: Omit<Equipment, 'id'>) => api.createEquipment(eq),
    onSuccess: () => { qc.invalidateQueries({ queryKey: queryKeys.equipment }); },
  });
}

export function useUpdateEquipment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<Equipment> }) => api.updateEquipment(id, updates),
    onSuccess: () => { qc.invalidateQueries({ queryKey: queryKeys.equipment }); },
  });
}

// --- Service Requests ---

export function useServiceRequests(equipmentId?: string) {
  return useQuery({
    queryKey: queryKeys.serviceRequests(equipmentId),
    queryFn: () => api.fetchServiceRequests(equipmentId),
    staleTime: 30 * 1000,
  });
}

export function useCreateServiceRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (sr: Omit<ServiceRequest, 'id' | 'createdAt'>) => api.createServiceRequest(sr),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['serviceRequests'] }); },
  });
}

export function useUpdateServiceRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<ServiceRequest> }) => api.updateServiceRequest(id, updates),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['serviceRequests'] }); },
  });
}

export function useServiceRequestComments(srId: string) {
  return useQuery({
    queryKey: queryKeys.serviceRequestComments(srId),
    queryFn: () => api.fetchServiceRequestComments(srId),
    enabled: !!srId,
    staleTime: 15 * 1000,
  });
}

export function useCreateServiceRequestComment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (c: Omit<ServiceRequestComment, 'id' | 'createdAt'>) => api.createServiceRequestComment(c),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['serviceRequestComments'] }); },
  });
}

// --- Equipment Updates (Status Board) ---

export function useEquipmentUpdates(department?: string) {
  return useQuery({
    queryKey: ['equipmentUpdates', department ?? 'all'] as const,
    queryFn: () => api.fetchEquipmentUpdates(department),
    staleTime: 15 * 1000,
  });
}

export function useCreateEquipmentUpdate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (u: Omit<EquipmentUpdate, 'id' | 'createdAt'>) => api.createEquipmentUpdate(u),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['equipmentUpdates'] }); },
  });
}

// --- Equipment Post Policy ---

export function useEquipmentPostPolicy(department: string) {
  return useQuery({
    queryKey: ['equipmentPostPolicy', department] as const,
    queryFn: () => api.fetchEquipmentPostPolicy(department),
    enabled: !!department,
    staleTime: 60 * 1000,
  });
}

export function useUpsertEquipmentPostPolicy() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { department: string; mode: EquipmentPostMode; allowlist: string[]; updatedBy?: string }) =>
      api.upsertEquipmentPostPolicy(args.department, args.mode, args.allowlist, args.updatedBy),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['equipmentPostPolicy'] }); },
  });
}

// --- Callouts ---

export function useCallouts(dateRange?: { start: string; end: string }) {
  return useQuery({
    queryKey: queryKeys.callouts(dateRange),
    queryFn: () => api.fetchCallouts(dateRange),
    staleTime: 30 * 1000,
  });
}

export function useCreateCallout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (c: Omit<Callout, 'id' | 'reportedAt'>) => api.createCallout(c),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['callouts'] }); },
  });
}

// --- On-Call ---

export function useOnCallAssignments(dateRange?: { start: string; end: string }) {
  return useQuery({
    queryKey: queryKeys.onCall(dateRange),
    queryFn: () => api.fetchOnCallAssignments(dateRange),
    staleTime: 30 * 1000,
  });
}

export function useCreateOnCallAssignment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (oc: Omit<OnCallAssignment, 'id'>) => api.createOnCallAssignment(oc),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['onCall'] }); },
  });
}

export function useUpdateOnCallStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: OnCallAssignment['status'] }) => api.updateOnCallStatus(id, status),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['onCall'] }); },
  });
}

// --- Meetings ---

export function useMeetings(dateRange?: { start: string; end: string }) {
  return useQuery({
    queryKey: queryKeys.meetings(dateRange),
    queryFn: () => api.fetchMeetings(dateRange),
    staleTime: 60 * 1000,
  });
}

export function useCreateMeeting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (m: Omit<Meeting, 'id'>) => api.createMeeting(m),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['meetings'] }); },
  });
}

export function useUpdateMeeting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<Meeting> }) => api.updateMeeting(id, updates),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['meetings'] }); },
  });
}

export function useMeetingAttendees(meetingId: string) {
  return useQuery({
    queryKey: queryKeys.meetingAttendees(meetingId),
    queryFn: () => api.fetchMeetingAttendees(meetingId),
    enabled: !!meetingId,
  });
}

export function useUpsertMeetingAttendee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ meetingId, employeeId, rsvp }: { meetingId: string; employeeId: string; rsvp: string }) =>
      api.upsertMeetingAttendee(meetingId, employeeId, rsvp),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['meetingAttendees'] }); },
  });
}

// --- Break Schedules ---

export function useBreakSchedules(date: string) {
  return useQuery({
    queryKey: queryKeys.breakSchedules(date),
    queryFn: () => api.fetchBreakSchedules(date),
    enabled: !!date,
    staleTime: 30 * 1000,
  });
}

export function useCreateBreakSchedule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (b: Omit<BreakSchedule, 'id'>) => api.createBreakSchedule(b),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['breakSchedules'] }); },
  });
}

export function useDeleteBreakSchedule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.deleteBreakSchedule(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['breakSchedules'] }); },
  });
}

// --- Time Log ---

export function useTimeLog(opts?: { employeeId?: string; fromDate?: string; toDate?: string }) {
  const scope = `${opts?.employeeId ?? 'all'}::${opts?.fromDate ?? ''}::${opts?.toDate ?? ''}`;
  return useQuery({
    queryKey: queryKeys.timeLog(scope),
    queryFn: () => api.fetchTimeLog(opts),
    staleTime: 30 * 1000,
  });
}

export function useCreateTimeLogEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (e: Omit<TimeLogEntry, 'id' | 'status' | 'createdAt'> & { status?: TimeLogStatus }) => api.createTimeLogEntry(e),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['timeLog'] }); },
  });
}

export function useAcknowledgeTimeLogEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, acknowledgedBy }: { id: string; acknowledgedBy: string }) => api.acknowledgeTimeLogEntry(id, acknowledgedBy),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['timeLog'] }); },
  });
}

export function useMarkTimeLogExported() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) => api.markTimeLogExported(ids),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['timeLog'] }); },
  });
}

// --- Deadlines ---

export function useDeadlines(employeeId?: string) {
  return useQuery({
    queryKey: queryKeys.deadlines(employeeId),
    queryFn: () => api.fetchDeadlines(employeeId),
    staleTime: 60 * 1000,
  });
}

export function useCreateDeadline() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (d: Omit<EmployeeDeadline, 'id'>) => api.createDeadline(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['deadlines'] }); },
  });
}

export function useUpdateDeadline() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<EmployeeDeadline> }) => api.updateDeadline(id, updates),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['deadlines'] }); },
  });
}

// --- Schools ---

export function useSchools() {
  return useQuery({
    queryKey: queryKeys.schools,
    queryFn: api.fetchSchools,
    staleTime: 5 * 60 * 1000,
  });
}

export function useCreateSchool() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (s: Omit<School, 'id'>) => api.createSchool(s),
    onSuccess: () => { qc.invalidateQueries({ queryKey: queryKeys.schools }); },
  });
}

// --- Students ---

export function useStudents(schoolId?: string) {
  return useQuery({
    queryKey: queryKeys.students(schoolId),
    queryFn: () => api.fetchStudents(schoolId),
    staleTime: 60 * 1000,
  });
}

export function useCreateStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (s: Omit<Student, 'id'>) => api.createStudent(s),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['students'] }); },
  });
}

export function useUpdateStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<Student> }) => api.updateStudent(id, updates),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['students'] }); },
  });
}

// --- Student Pairings ---

export function useStudentPairings(date?: string) {
  return useQuery({
    queryKey: queryKeys.studentPairings(date),
    queryFn: () => api.fetchStudentPairings(date),
    staleTime: 30 * 1000,
  });
}

export function useCreateStudentPairing() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: Omit<StudentPairing, 'id'>) => api.createStudentPairing(p),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['studentPairings'] }); },
  });
}

// --- Student Competencies ---

export function useStudentCompetencies(studentId: string) {
  return useQuery({
    queryKey: queryKeys.studentCompetencies(studentId),
    queryFn: () => api.fetchStudentCompetencies(studentId),
    enabled: !!studentId,
    staleTime: 60 * 1000,
  });
}

export function useCreateStudentCompetency() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (c: Omit<StudentCompetency, 'id'>) => api.createStudentCompetency(c),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['studentCompetencies'] }); },
  });
}

export function useUpdateStudentCompetency() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<StudentCompetency> }) => api.updateStudentCompetency(id, updates),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['studentCompetencies'] }); },
  });
}

// --- Bulletin Board ---

export function useBulletinPosts() {
  return useQuery({
    queryKey: queryKeys.bulletinPosts,
    queryFn: api.fetchBulletinPosts,
    staleTime: 30 * 1000,
  });
}

export function useCreateBulletinPost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (post: Partial<BulletinPost>) => api.createBulletinPost(post),
    onSuccess: () => { qc.invalidateQueries({ queryKey: queryKeys.bulletinPosts }); },
  });
}

export function useUpdateBulletinPost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<BulletinPost> }) =>
      api.updateBulletinPost(id, updates),
    onSuccess: () => { qc.invalidateQueries({ queryKey: queryKeys.bulletinPosts }); },
  });
}

export function useArchiveBulletinPost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.archiveBulletinPost(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: queryKeys.bulletinPosts }); },
  });
}

export function usePinBulletinPost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, pinUntil }: { id: string; pinUntil: string | null }) =>
      api.pinBulletinPost(id, pinUntil),
    onSuccess: () => { qc.invalidateQueries({ queryKey: queryKeys.bulletinPosts }); },
  });
}

export function usePublishBulletinPost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, approvedBy }: { id: string; approvedBy?: string }) =>
      api.publishBulletinPost(id, approvedBy),
    onSuccess: () => { qc.invalidateQueries({ queryKey: queryKeys.bulletinPosts }); },
  });
}

export function useAckBulletinPost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ postId, userId }: { postId: string; userId: string }) =>
      api.ackBulletinPost(postId, userId),
    onSuccess: () => { qc.invalidateQueries({ queryKey: queryKeys.bulletinPosts }); },
  });
}

export function useToggleBulletinReaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ postId, userId, emoji }: {
      postId: string; userId: string; emoji: BulletinReaction['emoji'];
    }) => api.toggleBulletinReaction(postId, userId, emoji),
    onSuccess: () => { qc.invalidateQueries({ queryKey: queryKeys.bulletinPosts }); },
  });
}

export function useBulletinComments(postId: string) {
  return useQuery({
    queryKey: queryKeys.bulletinComments(postId),
    queryFn: () => api.fetchBulletinComments(postId),
    enabled: !!postId,
    staleTime: 30 * 1000,
  });
}

export function useCreateBulletinComment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (comment: Omit<BulletinComment, 'id' | 'createdAt'>) =>
      api.createBulletinComment(comment),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.bulletinComments(vars.postId) });
      qc.invalidateQueries({ queryKey: queryKeys.bulletinPosts });
    },
  });
}

// --- Stock Alerts ---

export function useStockAlerts(department?: string) {
  return useQuery({
    queryKey: queryKeys.stockAlerts(department),
    queryFn: () => api.fetchStockAlerts(department),
    staleTime: 30 * 1000,
  });
}

export function useCreateStockAlert() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: api.CreateStockAlertPayload) => api.createStockAlert(payload),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['stockAlerts'] }); },
  });
}

export function useAcknowledgeStockAlert() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, userId }: { id: string; userId: string }) =>
      api.acknowledgeStockAlert(id, userId),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['stockAlerts'] }); },
  });
}

export function useResolveStockAlert() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, userId, resolutionNote }: {
      id: string; userId: string; resolutionNote?: string;
    }) => api.resolveStockAlert(id, userId, resolutionNote),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['stockAlerts'] }); },
  });
}

export function useDeleteStockAlert() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.deleteStockAlert(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['stockAlerts'] }); },
  });
}

// --- Social Lounge ---

export function useSocialRooms() {
  return useQuery({
    queryKey: queryKeys.socialRooms,
    queryFn: api.fetchSocialRooms,
    staleTime: 60 * 1000,
  });
}

export function useSocialMemberships() {
  return useQuery({
    queryKey: queryKeys.socialMemberships,
    queryFn: api.fetchSocialMemberships,
    staleTime: 60 * 1000,
  });
}

export function useSocialPosts(roomId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.socialPosts(roomId || ''),
    queryFn: () => api.fetchSocialPosts(roomId!),
    enabled: !!roomId,
    staleTime: 15 * 1000, // chat should feel fresh; shorten further with Realtime in Phase F
  });
}

export function useCreateSocialPost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: api.CreateSocialPostPayload) => api.createSocialPost(input),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.socialPosts(vars.roomId) });
    },
  });
}

export function useToggleSocialReaction() {
  const qc = useQueryClient();
  return useMutation({
    // roomId is unused by the API call itself but needed by onSuccess for
    // per-room cache invalidation — kept in the variables shape so callers
    // pass it alongside the post id.
    mutationFn: ({ postId, userId, emoji }: {
      postId: string; userId: string; emoji: SocialReactionEmoji; roomId: string;
    }) => api.toggleSocialReaction(postId, userId, emoji),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.socialPosts(vars.roomId) });
    },
  });
}

export function useJoinSocialRoom() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ roomId, userId }: { roomId: string; userId: string }) =>
      api.joinSocialRoom(roomId, userId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.socialMemberships });
      qc.invalidateQueries({ queryKey: queryKeys.socialRooms });
    },
  });
}

export function useLeaveSocialRoom() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ roomId, userId }: { roomId: string; userId: string }) =>
      api.leaveSocialRoom(roomId, userId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.socialMemberships });
      qc.invalidateQueries({ queryKey: queryKeys.socialRooms });
    },
  });
}

export function useMarkRoomRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ roomId, userId }: { roomId: string; userId: string }) =>
      api.updateMembershipLastRead(roomId, userId),
    onSuccess: () => { qc.invalidateQueries({ queryKey: queryKeys.socialMemberships }); },
  });
}

export function useFindOrCreateDm() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ memberA, memberB }: { memberA: string; memberB: string }) =>
      api.findOrCreateDmRoom(memberA, memberB),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.socialRooms });
      qc.invalidateQueries({ queryKey: queryKeys.socialMemberships });
    },
  });
}

export function useReportSocialPost() {
  return useMutation({
    mutationFn: ({ postId, reporterId, reason }: {
      postId: string; reporterId: string; reason: string;
    }) => api.reportSocialPost(postId, reporterId, reason),
  });
}

// --- Moderation / Report Queue (manager + lead only; RLS enforces) ---

export function useOpenSocialReports(enabled = true) {
  return useQuery({
    queryKey: queryKeys.socialReportsOpen,
    queryFn: api.fetchOpenSocialReports,
    enabled,
    staleTime: 30 * 1000,
  });
}

export function useResolveSocialReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ reportId, status, resolvedBy }: {
      reportId: string;
      status: api.SocialReportResolution;
      resolvedBy: string;
    }) => api.resolveSocialReport(reportId, status, resolvedBy),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.socialReportsOpen });
    },
  });
}

/**
 * Imperative fetch for the SECURITY DEFINER `social_moderate_fetch_post` RPC.
 * Returns a mutation so callers can trigger per-post fetches and display
 * results side-by-side with the report row without polluting the query cache.
 */
export function useModerateFetchPost() {
  return useMutation({
    mutationFn: (postId: string) => api.moderateFetchPost(postId),
  });
}

// --- Resources Library ---

export function useResources() {
  return useQuery({
    queryKey: queryKeys.resources,
    queryFn: api.fetchResources,
    staleTime: 60 * 1000,
  });
}

export function useResource(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.resource(id || ''),
    queryFn: () => api.fetchResource(id!),
    enabled: !!id,
    staleTime: 60 * 1000,
  });
}

export function useCreateResource() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (r: Partial<Resource>) => api.createResource(r),
    onSuccess: () => { qc.invalidateQueries({ queryKey: queryKeys.resources }); },
  });
}

export function useUpdateResource() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<Resource> }) =>
      api.updateResource(id, updates),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.resources });
      qc.invalidateQueries({ queryKey: queryKeys.resource(vars.id) });
    },
  });
}

export function useArchiveResource() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.archiveResource(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: queryKeys.resources }); },
  });
}

export function usePublishResource() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, approvedBy }: { id: string; approvedBy?: string }) =>
      api.publishResource(id, approvedBy),
    onSuccess: () => { qc.invalidateQueries({ queryKey: queryKeys.resources }); },
  });
}

export function usePinResource() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, pinned }: { id: string; pinned: boolean }) =>
      api.pinResource(id, pinned),
    onSuccess: () => { qc.invalidateQueries({ queryKey: queryKeys.resources }); },
  });
}

export function useUploadResourceFile() {
  return useMutation({
    mutationFn: ({ file, orgId, authorId }: { file: File; orgId?: string; authorId: string }) =>
      api.uploadResourceFile(file, { orgId, authorId }),
  });
}

export function useResourceFileUrl() {
  return useMutation({
    mutationFn: ({ path, ttlSeconds }: { path: string; ttlSeconds?: number }) =>
      api.getResourceFileUrl(path, ttlSeconds),
  });
}

export function useRecordResourceView() {
  return useMutation({
    mutationFn: ({ resourceId, userId, orgId }: { resourceId: string; userId: string; orgId?: string }) =>
      api.recordResourceView(resourceId, userId, orgId),
  });
}
