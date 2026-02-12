/**
 * React Query hooks for all Supabase data fetching and mutations.
 * Provides caching, background refetching, and optimistic updates.
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as api from '../services/api';
import type { Shift, TradeRequest, TimeOffRequest, SwapConfig, Notification } from '../../types';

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
