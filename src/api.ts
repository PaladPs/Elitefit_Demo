import type { Amendment, Member, MemberDetail, Membership, PtAgreement } from './types';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getNextCodes: () =>
    request<{ memberCode: string; contractNo: string; ptAgreementNo: string }>('/api/next-codes'),

  getDashboard: () =>
    request<{
      stats: {
        totalMembers: number;
        activeMemberships: number;
        activePasses: number;
        activePt: number;
      };
      recentMemberships: Membership[];
      recentAmendments: Amendment[];
      recentPt: PtAgreement[];
    }>('/api/dashboard'),

  getMembers: (q = '') =>
    request<Member[]>(`/api/members${q ? `?q=${encodeURIComponent(q)}` : ''}`),

  getMemberDetail: (id: number) => request<MemberDetail>(`/api/members/${id}`),

  createMemberApplication: (payload: { member: Record<string, unknown>; membership: Record<string, unknown> }) =>
    request<{ memberId: number; membershipId: number; memberCode: string; contractNo: string }>(
      '/api/members',
      { method: 'POST', body: JSON.stringify(payload) }
    ),

  deleteMember: (id: number) => request<{ deleted: boolean }>(`/api/members/${id}`, { method: 'DELETE' }),

  getMembershipForPrint: (id: number) =>
    request<{ membership: Membership; member: Member }>(`/api/memberships/${id}`),

  useGymPass: (id: number, delta = 1) =>
    request<{ pass_sessions_used: number; pass_sessions_total: number; status: string }>(
      `/api/memberships/${id}/use-pass`,
      { method: 'PATCH', body: JSON.stringify({ delta }) }
    ),

  getAmendments: () => request<Amendment[]>('/api/amendments'),

  getAmendmentForPrint: (id: number) =>
    request<{ amendment: Amendment; member: Member; membership: Membership | null }>(
      `/api/amendments/${id}`
    ),

  createAmendment: (payload: Record<string, unknown>) =>
    request<{ id: number }>('/api/amendments', { method: 'POST', body: JSON.stringify(payload) }),

  getPtAgreements: () => request<PtAgreement[]>('/api/pt-agreements'),

  getPtForPrint: (id: number) =>
    request<{ ptAgreement: PtAgreement; member: Member }>(`/api/pt-agreements/${id}`),

  createPtAgreement: (payload: Record<string, unknown>) =>
    request<{ id: number; agreementNo: string }>('/api/pt-agreements', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  usePtSession: (id: number, delta = 1) =>
    request<{ sessions_used: number; sessions_total: number }>(
      `/api/pt-agreements/${id}/use-session`,
      { method: 'PATCH', body: JSON.stringify({ delta }) }
    ),
};
