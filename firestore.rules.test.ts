/**
 * Security Rules Verification Suite (conceptual / emulator test spec)
 * Verifies that all 12 adversarial payloads in security_spec.md fail with PERMISSION_DENIED.
 */

export const DIRTY_DOZEN_CASES = [
  { id: 1, actor: 'anonymous', op: 'get', path: '/users/u1', expect: 'PERMISSION_DENIED' },
  { id: 2, actor: 'anonymous', op: 'list', path: '/users', expect: 'PERMISSION_DENIED' },
  { id: 3, actor: 'user_u1', op: 'list', path: '/users', expect: 'PERMISSION_DENIED' },
  { id: 4, actor: 'user_u1', op: 'get', path: '/users/u2', expect: 'PERMISSION_DENIED' },
  { id: 5, actor: 'user_u1', op: 'create', path: '/users/u1', payload: { plan: 'plus' }, expect: 'PERMISSION_DENIED' },
  { id: 6, actor: 'user_u1', op: 'create', path: '/users/u1', payload: { uid: 'u2' }, expect: 'PERMISSION_DENIED' },
  { id: 7, actor: 'user_u1', op: 'create', path: '/users/u1', payload: { isAdmin: true }, expect: 'PERMISSION_DENIED' },
  { id: 8, actor: 'user_u1', op: 'update', path: '/users/u1', payload: { plan: 'plus' }, expect: 'PERMISSION_DENIED' },
  { id: 9, actor: 'user_u1', op: 'update', path: '/users/u1', payload: { updatedAt: '2020-01-01T00:00:00Z' }, expect: 'PERMISSION_DENIED' },
  { id: 10, actor: 'unverified_admin_spoof', op: 'list', path: '/users', expect: 'PERMISSION_DENIED' },
  { id: 11, actor: 'user_u1', op: 'delete', path: '/users/u1', expect: 'PERMISSION_DENIED' },
  { id: 12, actor: 'user_u1', op: 'create', path: '/users/u1', payload: { displayName: 'x'.repeat(150) }, expect: 'PERMISSION_DENIED' },
] as const;
