export type MemberStatusKey = 'BURSAR' | 'SECRETARY';

export interface MemberAccess {
  statusNames: string[];
  keys: MemberStatusKey[];
  pages: string[];
  permissions: string[];
  hasStatus: boolean;
  primaryStatus: MemberStatusKey | null;
}
