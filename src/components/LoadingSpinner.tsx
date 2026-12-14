import "./LoadingSpinner.css";

type SpinnerSize = "sm" | "md" | "lg";

type LoadingSpinnerProps = {
  size?: SpinnerSize;
  text?: string;
  fullPage?: boolean;
};

export default function LoadingSpinner({ size = "md", text, fullPage }: LoadingSpinnerProps) {
  const sizeClass = size === "md" ? "" : `spinner--${size}`;

  const spinner = (
    <div className="spinner-container">
      <div className={`spinner ${sizeClass}`} />
      {text && <p className="spinner-text">{text}</p>}
    </div>
  );

  if (fullPage) {
    return <div className="spinner-fullpage">{spinner}</div>;
  }

  return spinner;
}
