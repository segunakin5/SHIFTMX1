/* ─────────────────────────────────────────────────────────────────────────────
 * Edge Function: provision-org
 *
 * Called during signup to create an organization + link the signing-up
 * user as the owner. Sets the org plan, creates the subscription record,
 * and updates the employee's org_id.
 *
 * POST /functions/v1/provision-org
 * Body: { orgName: string, planId: 'starter' | 'professional' | 'enterprise' }
 * Returns: { orgId: string, slug: string }
 * ───────────────────────────────────────────────────────────────────────────── */

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { handleCors, json, errorResponse } from '../_shared/cors.ts';
import { getAdminClient, getUser } from '../_shared/supabase.ts';

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 48) + '-' + Date.now().toString(36);
}

function maxMembersForPlan(plan: string): number {
  switch (plan) {
    case 'starter': return 15;
    case 'professional': return 999999;
    case 'enterprise': return 999999;
    default: return 15;
  }
}

serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;

  try {
    const user = await getUser(req.headers.get('Authorization'));
    if (!user) return errorResponse('Unauthorized', 401);

    const { orgName, planId = 'starter' } = await req.json();
    if (!orgName || typeof orgName !== 'string') {
      return errorResponse('orgName is required');
    }

    const admin = getAdminClient();

    // 1. Look up the employee
    const { data: employee, error: empErr } = await admin
      .from('employees')
      .select('id, org_id')
      .eq('auth_user_id', user.id)
      .single();

    if (empErr || !employee) {
      return errorResponse('Employee profile not found. Complete signup first.', 404);
    }

    // Already has an org? Return it
    if (employee.org_id) {
      const { data: existingOrg } = await admin
        .from('organizations')
        .select('id, slug')
        .eq('id', employee.org_id)
        .single();

      if (existingOrg) {
        return json({ orgId: existingOrg.id, slug: existingOrg.slug });
      }
    }

    const plan = ['starter', 'professional', 'enterprise'].includes(planId)
      ? planId
      : 'starter';

    // 2. Create organization
    const slug = slugify(orgName);
    const { data: org, error: orgErr } = await admin
      .from('organizations')
      .insert({
        name: orgName,
        slug,
        plan,
        max_members: maxMembersForPlan(plan),
        owner_id: employee.id,
      })
      .select('id, slug')
      .single();

    if (orgErr || !org) {
      return errorResponse(`Failed to create organization: ${orgErr?.message}`, 500);
    }

    // 3. Link employee to org
    await admin
      .from('employees')
      .update({ org_id: org.id })
      .eq('id', employee.id);

    // 4. Create subscription record (starter = free, others start as trialing)
    await admin.from('subscriptions').insert({
      org_id: org.id,
      plan,
      status: plan === 'starter' ? 'active' : 'trialing',
      seats: 1,
      trial_end: plan !== 'starter'
        ? new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString()
        : null,
    });

    return json({ orgId: org.id, slug: org.slug });

  } catch (err) {
    console.error('provision-org error:', err);
    return errorResponse(err instanceof Error ? err.message : 'Internal error', 500);
  }
});
