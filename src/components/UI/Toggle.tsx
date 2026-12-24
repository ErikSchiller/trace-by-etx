interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  'aria-label'?: string;
}

/** Switch, blue when on. */
export function Toggle({ checked, onChange, disabled, ...aria }: ToggleProps) {
  return <button type="button" role="switch" className="n-toggle" aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)} {...aria}><i /></button>;
}

export default Toggle;
