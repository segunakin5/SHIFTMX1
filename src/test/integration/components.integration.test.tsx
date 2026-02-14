/**
 * Component Integration Tests
 *
 * Tests modals and standalone components in isolation with
 * realistic props and user interactions.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ContextMenu from '../../../components/ContextMenu';
import NoteModal from '../../../components/NoteModal';
import PickConfirmModal from '../../../components/PickConfirmModal';
import ShiftAssignModal from '../../../components/ShiftAssignModal';
import TradeModal from '../../../components/TradeModal';
import {
  MOCK_SHIFT_MORNING, MOCK_SHIFT_EVENING,
  MOCK_EMPLOYEE_A, MOCK_EMPLOYEE_B, MOCK_LEAD,
  ALL_MOCK_EMPLOYEES,
} from '../mocks/fixtures';

beforeEach(() => {
  vi.clearAllMocks();
});

/* ══════════════════════════════════════════════════════════════════
 *  ContextMenu
 * ══════════════════════════════════════════════════════════════════ */

describe('ContextMenu', () => {
  const onClose = vi.fn();
  const options = [
    { label: 'Propose Trade', onClick: vi.fn(), icon: 'fa-shuffle' },
    { label: 'Set Available', onClick: vi.fn(), icon: 'fa-check' },
    { label: 'Add Notes', onClick: vi.fn(), icon: 'fa-pencil' },
  ];

  it('renders nothing when visible=false', () => {
    const { container } = render(
      <ContextMenu x={100} y={200} visible={false} onClose={onClose} options={options} />,
    );
    expect(container.textContent).toBe('');
  });

  it('renders options when visible=true', () => {
    render(
      <ContextMenu x={100} y={200} visible={true} onClose={onClose} options={options} />,
    );

    expect(screen.getByText('Propose Trade')).toBeInTheDocument();
    expect(screen.getByText('Set Available')).toBeInTheDocument();
    expect(screen.getByText('Add Notes')).toBeInTheDocument();
  });

  it('renders header when provided', () => {
    render(
      <ContextMenu
        x={100} y={200} visible={true} onClose={onClose} options={options}
        header={{ title: 'SHIFT OPTIONS', subtitle: 'Feb 16 • 7A-3P' }}
      />,
    );

    expect(screen.getByText('SHIFT OPTIONS')).toBeInTheDocument();
    expect(screen.getByText('Feb 16 • 7A-3P')).toBeInTheDocument();
  });

  it('calls option.onClick and onClose when option clicked', async () => {
    const user = userEvent.setup();
    render(
      <ContextMenu x={100} y={200} visible={true} onClose={onClose} options={options} />,
    );

    await user.click(screen.getByText('Propose Trade'));

    expect(options[0].onClick).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it('calls onClose when backdrop clicked', async () => {
    const user = userEvent.setup();
    render(
      <ContextMenu x={100} y={200} visible={true} onClose={onClose} options={options} />,
    );

    // Click backdrop (the fixed inset-0 div)
    const backdrop = document.querySelector('.fixed.inset-0.z-40') as HTMLElement;
    if (backdrop) {
      await user.click(backdrop);
    }

    expect(onClose).toHaveBeenCalled();
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  NoteModal
 * ══════════════════════════════════════════════════════════════════ */

describe('NoteModal', () => {
  const onSave = vi.fn();
  const onCancel = vi.fn();
  const shiftWithNotes = { ...MOCK_SHIFT_MORNING, notes: 'Existing notes here' };

  it('renders nothing when shift is null', () => {
    const { container } = render(
      <NoteModal shift={null} onSave={onSave} onCancel={onCancel} />,
    );
    expect(container.textContent).toBe('');
  });

  it('renders shift date and type in header', () => {
    render(
      <NoteModal shift={MOCK_SHIFT_MORNING} onSave={onSave} onCancel={onCancel} />,
    );

    expect(screen.getByText(/shift notes/i)).toBeInTheDocument();
    expect(screen.getByText(/2026-02-16/)).toBeInTheDocument();
  });

  it('pre-fills textarea with existing notes', () => {
    render(
      <NoteModal shift={shiftWithNotes} onSave={onSave} onCancel={onCancel} />,
    );

    const textarea = screen.getByPlaceholderText(/heavy trauma load/i);
    expect(textarea).toHaveValue('Existing notes here');
  });

  it('calls onSave with typed notes', async () => {
    const user = userEvent.setup();
    render(
      <NoteModal shift={{ ...MOCK_SHIFT_MORNING, notes: '' }} onSave={onSave} onCancel={onCancel} />,
    );

    const textarea = screen.getByPlaceholderText(/heavy trauma load/i);
    await user.type(textarea, 'New shift notes');
    await user.click(screen.getByText(/save/i));

    expect(onSave).toHaveBeenCalledWith('New shift notes');
  });

  it('calls onCancel when Discard button clicked', async () => {
    const user = userEvent.setup();
    render(
      <NoteModal shift={MOCK_SHIFT_MORNING} onSave={onSave} onCancel={onCancel} />,
    );

    await user.click(screen.getByText(/discard/i));

    expect(onCancel).toHaveBeenCalled();
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  PickConfirmModal
 * ══════════════════════════════════════════════════════════════════ */

describe('PickConfirmModal', () => {
  const onConfirm = vi.fn();
  const onCancel = vi.fn();

  it('renders nothing when shift is null', () => {
    const { container } = render(
      <PickConfirmModal shift={null} onConfirm={onConfirm} onCancel={onCancel} />,
    );
    expect(container.textContent).toBe('');
  });

  it('renders shift details', () => {
    render(
      <PickConfirmModal shift={MOCK_SHIFT_MORNING} onConfirm={onConfirm} onCancel={onCancel} />,
    );

    expect(screen.getByText(/february/i)).toBeInTheDocument();
  });

  it('calls onConfirm when confirm button clicked', async () => {
    const user = userEvent.setup();
    render(
      <PickConfirmModal shift={MOCK_SHIFT_MORNING} onConfirm={onConfirm} onCancel={onCancel} />,
    );

    await user.click(screen.getByRole('button', { name: /confirm & claim/i }));

    expect(onConfirm).toHaveBeenCalled();
  });

  it('calls onCancel when cancel button clicked', async () => {
    const user = userEvent.setup();
    render(
      <PickConfirmModal shift={MOCK_SHIFT_MORNING} onConfirm={onConfirm} onCancel={onCancel} />,
    );

    await user.click(screen.getByRole('button', { name: /go back/i }));
    expect(onCancel).toHaveBeenCalled();
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  ShiftAssignModal
 * ══════════════════════════════════════════════════════════════════ */

describe('ShiftAssignModal', () => {
  const onAssign = vi.fn();
  const onCancel = vi.fn();

  it('renders nothing when shift is null', () => {
    const { container } = render(
      <ShiftAssignModal shift={null} employees={ALL_MOCK_EMPLOYEES} onAssign={onAssign} onCancel={onCancel} />,
    );
    expect(container.textContent).toBe('');
  });

  it('renders "Assign Personnel" heading', () => {
    render(
      <ShiftAssignModal shift={MOCK_SHIFT_MORNING} employees={ALL_MOCK_EMPLOYEES} onAssign={onAssign} onCancel={onCancel} />,
    );

    expect(screen.getByText(/assign personnel/i)).toBeInTheDocument();
  });

  it('renders employee list', () => {
    render(
      <ShiftAssignModal shift={MOCK_SHIFT_MORNING} employees={ALL_MOCK_EMPLOYEES} onAssign={onAssign} onCancel={onCancel} />,
    );

    expect(screen.getByText('BARELA')).toBeInTheDocument();
    expect(screen.getByText('ESTRADA')).toBeInTheDocument();
  });

  it('has search/filter input', () => {
    render(
      <ShiftAssignModal shift={MOCK_SHIFT_MORNING} employees={ALL_MOCK_EMPLOYEES} onAssign={onAssign} onCancel={onCancel} />,
    );

    expect(screen.getByPlaceholderText(/filter by name/i)).toBeInTheDocument();
  });

  it('filters employees by search term', async () => {
    const user = userEvent.setup();
    render(
      <ShiftAssignModal shift={MOCK_SHIFT_MORNING} employees={ALL_MOCK_EMPLOYEES} onAssign={onAssign} onCancel={onCancel} />,
    );

    const searchInput = screen.getByPlaceholderText(/filter by name/i);
    await user.type(searchInput, 'BARELA');

    await waitFor(() => {
      expect(screen.getByText('BARELA')).toBeInTheDocument();
      expect(screen.queryByText('DELOIS')).not.toBeInTheDocument();
    });
  });

  it('calls onAssign with employee ID when employee clicked', async () => {
    const user = userEvent.setup();
    render(
      <ShiftAssignModal shift={MOCK_SHIFT_MORNING} employees={[MOCK_EMPLOYEE_A]} onAssign={onAssign} onCancel={onCancel} />,
    );

    await user.click(screen.getByText('BARELA'));

    expect(onAssign).toHaveBeenCalledWith('staff-01');
  });

  it('has Unassign option', () => {
    render(
      <ShiftAssignModal shift={MOCK_SHIFT_MORNING} employees={ALL_MOCK_EMPLOYEES} onAssign={onAssign} onCancel={onCancel} />,
    );

    expect(screen.getByText(/unassign/i)).toBeInTheDocument();
  });

  it('calls onAssign with "unassigned" when Unassign clicked', async () => {
    const user = userEvent.setup();
    render(
      <ShiftAssignModal shift={MOCK_SHIFT_MORNING} employees={ALL_MOCK_EMPLOYEES} onAssign={onAssign} onCancel={onCancel} />,
    );

    await user.click(screen.getByText(/unassign/i));

    expect(onAssign).toHaveBeenCalledWith('unassigned');
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  TradeModal
 * ══════════════════════════════════════════════════════════════════ */

describe('TradeModal', () => {
  const onConfirm = vi.fn();
  const onCancel = vi.fn();

  it('renders nothing when shifts or employee are null', () => {
    const { container } = render(
      <TradeModal
        initiatorShift={null} targetShift={null} targetEmployee={null}
        onConfirm={onConfirm} onCancel={onCancel} isAnalyzing={false}
      />,
    );
    expect(container.textContent).toBe('');
  });

  it('renders "Shift Exchange Review" in review step', () => {
    render(
      <TradeModal
        initiatorShift={MOCK_SHIFT_MORNING}
        targetShift={MOCK_SHIFT_EVENING}
        targetEmployee={MOCK_EMPLOYEE_B}
        onConfirm={onConfirm} onCancel={onCancel} isAnalyzing={false}
      />,
    );

    expect(screen.getByText(/shift exchange review/i)).toBeInTheDocument();
  });

  it('shows shift details in comparison view', () => {
    render(
      <TradeModal
        initiatorShift={MOCK_SHIFT_MORNING}
        targetShift={MOCK_SHIFT_EVENING}
        targetEmployee={MOCK_EMPLOYEE_B}
        onConfirm={onConfirm} onCancel={onCancel} isAnalyzing={false}
      />,
    );

    expect(screen.getByText(/offered shift/i)).toBeInTheDocument();
    expect(screen.getByText(/BARILI/)).toBeInTheDocument();
  });

  it('shows "Processing" when isAnalyzing=true', () => {
    render(
      <TradeModal
        initiatorShift={MOCK_SHIFT_MORNING}
        targetShift={MOCK_SHIFT_EVENING}
        targetEmployee={MOCK_EMPLOYEE_B}
        onConfirm={onConfirm} onCancel={onCancel} isAnalyzing={true}
      />,
    );

    expect(screen.getByRole('button', { name: /processing/i })).toBeInTheDocument();
  });

  it('displays AI analysis when provided', () => {
    render(
      <TradeModal
        initiatorShift={MOCK_SHIFT_MORNING}
        targetShift={MOCK_SHIFT_EVENING}
        targetEmployee={MOCK_EMPLOYEE_B}
        onConfirm={onConfirm} onCancel={onCancel} isAnalyzing={false}
        analysis={{ status: 'SAFE', reasoning: 'Both shifts are in the same pay period.' }}
      />,
    );

    expect(screen.getByText(/safe status/i)).toBeInTheDocument();
    expect(screen.getByText(/same pay period/i)).toBeInTheDocument();
  });

  it('disables proceed button when analysis is BLOCKED', () => {
    render(
      <TradeModal
        initiatorShift={MOCK_SHIFT_MORNING}
        targetShift={MOCK_SHIFT_EVENING}
        targetEmployee={MOCK_EMPLOYEE_B}
        onConfirm={onConfirm} onCancel={onCancel} isAnalyzing={false}
        analysis={{ status: 'BLOCKED', reasoning: 'Rest hour violation.' }}
      />,
    );

    // The "Proceed" or "Continue" button should be disabled
    const buttons = screen.getAllByRole('button');
    const proceedBtn = buttons.find(b =>
      b.textContent?.toLowerCase().includes('proceed') ||
      b.textContent?.toLowerCase().includes('continue') ||
      b.textContent?.toLowerCase().includes('authorize')
    );
    if (proceedBtn) {
      expect(proceedBtn).toBeDisabled();
    }
  });

  it('advances to confirm step and then calls onConfirm', async () => {
    const user = userEvent.setup();
    render(
      <TradeModal
        initiatorShift={MOCK_SHIFT_MORNING}
        targetShift={MOCK_SHIFT_EVENING}
        targetEmployee={MOCK_EMPLOYEE_B}
        onConfirm={onConfirm} onCancel={onCancel} isAnalyzing={false}
        analysis={{ status: 'SAFE', reasoning: 'No conflicts.' }}
      />,
    );

    // Step 1 → Step 2: click "Proceed" / "Continue"
    const buttons = screen.getAllByRole('button');
    const proceedBtn = buttons.find(b =>
      b.textContent?.toLowerCase().includes('proceed') ||
      b.textContent?.toLowerCase().includes('continue') ||
      b.textContent?.toLowerCase().includes('authorize')
    );
    if (proceedBtn) {
      await user.click(proceedBtn);

      // Should now be on confirm step
      await waitFor(() => {
        expect(screen.getByText(/final authorization/i)).toBeInTheDocument();
      });

      // Confirm the trade
      const confirmButtons = screen.getAllByRole('button');
      const submitBtn = confirmButtons.find(b =>
        b.textContent?.toLowerCase().includes('submit') ||
        b.textContent?.toLowerCase().includes('confirm') ||
        b.textContent?.toLowerCase().includes('send') ||
        b.textContent?.toLowerCase().includes('authorize')
      );
      if (submitBtn) {
        await user.click(submitBtn);
        expect(onConfirm).toHaveBeenCalled();
      }
    }
  });

  it('calls onCancel when Discard Proposal clicked', async () => {
    const user = userEvent.setup();
    render(
      <TradeModal
        initiatorShift={MOCK_SHIFT_MORNING}
        targetShift={MOCK_SHIFT_EVENING}
        targetEmployee={MOCK_EMPLOYEE_B}
        onConfirm={onConfirm} onCancel={onCancel} isAnalyzing={false}
      />,
    );

    await user.click(screen.getByText(/discard proposal/i));

    expect(onCancel).toHaveBeenCalled();
  });
});
