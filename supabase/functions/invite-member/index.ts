/* ─────────────────────────────────────────────────────────────────────────────
 * Edge Function: invite-member
 *
 * Sends an org invitation email and creates the invitation record.
 * Only managers/leads can invoke this.
 *
 * POST /functions/v1/invite-member
 * Body: { email: string, role?: 'EMPLOYEE' | 'LEAD' | ... }
 * Returns: { invitationId: string }
 * ───────────────────────────────────────────────────────────────────────────── */

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { handleCors, json, errorResponse } from '../_shared/cors.ts';
import { getAdminClient, getUser } from '../_shared/supabase.ts';

serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;

  try {
    const user = await getUser(req.headers.get('Authorization'));
    if (!user) return errorResponse('Unauthorized', 401);

    const admin = getAdminClient();

    // 1. Get the inviter's employee profile
    const { data: inviter } = await admin
      .from('employees')
      .select('id, org_id, role, department')
      .eq('auth_user_id', user.id)
      .single();

    if (!inviter) return errorResponse('Employee not found', 404);
    if (!['MANAGER', 'LEAD'].includes(inviter.role)) {
      return errorResponse('Only managers and leads can invite members', 403);
    }
    if (!inviter.org_id) return errorResponse('No organization found', 404);

    // 2. Check member limit
    const { data: org } = await admin
      .from('organizations')
      .select('max_members')
      .eq('id', inviter.org_id)
      .single();

    const { count: memberCount } = await admin
      .from('employees')
      .select('*', { count: 'exact', head: true })
      .eq('org_id', inviter.org_id);

    const { count: pendingCount } = await admin
      .from('org_invitations')
      .select('*', { count: 'exact', head: true })
      .eq('org_id', inviter.org_id)
      .eq('status', 'pending');

    const totalProjected = (memberCount || 0) + (pendingCount || 0) + 1;
    if (org && totalProjected > org.max_members) {
      return errorResponse(
        `Organization limit reached (${org.max_members} members). Upgrade your plan to add more team members.`,
        403
      );
    }

    // 3. Parse body
    const { email, role = 'EMPLOYEE' } = await req.json();
    if (!email || typeof email !== 'string') {
      return errorResponse('email is required');
    }

    // 4. Check for existing invitation
    const { data: existing } = await admin
      .from('org_invitations')
      .select('id, status')
      .eq('org_id', inviter.org_id)
      .eq('email', email.toLowerCase())
      .eq('status', 'pending')
      .maybeSingle();

    if (existing) {
      return errorResponse('An invitation is already pending for this email');
    }

    // 5. Create invitation
    const { data: invitation, error: invErr } = await admin
      .from('org_invitations')
      .insert({
        org_id: inviter.org_id,
        email: email.toLowerCase(),
        role,
        invited_by: inviter.id,
      })
      .select('id, token')
      .single();

    if (invErr || !invitation) {
      return errorResponse(`Failed to create invitation: ${invErr?.message}`, 500);
    }

    // 6. Send invitation email via Resend (or log for now)
    const resendKey = Deno.env.get('RESEND_API_KEY');
    const appUrl = Deno.env.get('APP_URL') || 'http://localhost:5173';
    const inviteUrl = `${appUrl}/signup?invite=${invitation.token}`;

    if (resendKey) {
      try {
        await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: 'ShiftMX <noreply@shiftmx.com>',
            to: email.toLowerCase(),
            subject: 'You\'re invited to join ShiftMX',
            html: `
              <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto;">
                <h2 style="color: #4f46e5;">You've been invited to ShiftMX</h2>
                <p>You've been invited to join a team on ShiftMX as a <strong>${role}</strong>.</p>
                <p>Click the link below to create your account and get started:</p>
                <a href="${inviteUrl}" 
                   style="display: inline-block; padding: 12px 24px; background: #4f46e5; color: #fff; text-decoration: none; border-radius: 8px; font-weight: bold;">
                  Accept Invitation
                </a>
                <p style="color: #64748b; font-size: 12px; margin-top: 24px;">
                  This invitation expires in 7 days. If you didn't expect this, you can ignore this email.
                </p>
              </div>
            `,
          }),
        });
      } catch (emailErr) {
        console.error('Failed to send invitation email:', emailErr);
        // Don't fail the invitation — email is best-effort
      }
    } else {
      console.warn(`[DEV] Invitation email would be sent to ${email}: ${inviteUrl}`);
    }

    return json({ invitationId: invitation.id });

  } catch (err) {
    console.error('invite-member error:', err);
    return errorResponse(err instanceof Error ? err.message : 'Internal error', 500);
  }
});
