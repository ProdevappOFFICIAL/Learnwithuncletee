/**
 * Legacy password display cell.
 *
 * Plaintext passwords are no longer stored or returned by the API, so this
 * cell intentionally never renders a value. Administrators should use the
 * one-time "Reset password" action instead.
 */
export const PasswordCell = ({ value }: { value?: string | null }) => {
  void value;
  return <span className="text-xs text-muted">Not viewable — use Reset password</span>;
};
