// A table that scrolls sideways inside its box on a small screen. The box can be focused, so that arrow keys work too.
export function Table({ label, className, children }) {
  return (
    <div className="table" role="region" aria-label={label} tabIndex={0}>
      <table className={className}>{children}</table>
    </div>
  );
}
