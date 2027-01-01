interface AuthFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
}

export function AuthField({ label, hint, ...input }: AuthFieldProps) {
  return (
    <label className="field-group">
      <span className="field-label">{label}</span>
      <input className="field" {...input} />
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}
