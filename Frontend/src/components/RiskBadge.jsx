import { getRiskColor, capitalize } from "../utils/helpers";

const RiskBadge = ({ level = "medium", size = "md" }) => {
  const colors = getRiskColor(level);

  const sizeClasses = {
    sm: "text-xs px-2 py-0.5",
    md: "text-sm px-3 py-1",
    lg: "text-base px-4 py-1.5",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-display font-semibold
        ${colors.bg} ${colors.text} ${colors.border} ${sizeClasses[size]}`}
    >
      <span className={`w-2 h-2 rounded-full ${colors.dot}`} />
      {capitalize(level)} Risk
    </span>
  );
};

export default RiskBadge;