// ─── Format number with 1 decimal place ──────────────────────
export const formatHours = (value) => {
  if (value === null || value === undefined) return "0.0";
  return parseFloat(value).toFixed(1);
};

// ─── Capitalize first letter ──────────────────────────────────
export const capitalize = (str) => {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
};

// ─── Map risk level to Tailwind color classes ─────────────────
export const getRiskColor = (level) => {
  const map = {
    low: {
      bg: "bg-emerald-500/20",
      text: "text-emerald-400",
      border: "border-emerald-500/40",
      dot: "bg-emerald-400",
    },
    medium: {
      bg: "bg-yellow-500/20",
      text: "text-yellow-400",
      border: "border-yellow-500/40",
      dot: "bg-yellow-400",
    },
    high: {
      bg: "bg-orange-500/20",
      text: "text-orange-400",
      border: "border-orange-500/40",
      dot: "bg-orange-400",
    },
    critical: {
      bg: "bg-red-500/20",
      text: "text-red-400",
      border: "border-red-500/40",
      dot: "bg-red-400",
    },
  };
  return map[level?.toLowerCase()] || map["medium"];
};

// ─── Map grade to display color ───────────────────────────────
export const getGradeColor = (grade) => {
  const g = grade?.toUpperCase();
  if (g === "A+" || g === "A") return "text-emerald-400";
  if (g === "B+" || g === "B") return "text-teal-400";
  if (g === "C+" || g === "C") return "text-yellow-400";
  return "text-red-400";
};

// ─── Format date to readable string ──────────────────────────
export const formatDate = (dateStr) => {
  if (!dateStr) return null;
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return null;
  const day = String(date.getDate()).padStart(2, '0');
  const month = date.toLocaleString('en-US', { month: 'short' });
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
};

// ─── Truncate long strings ────────────────────────────────────
export const truncate = (str, maxLength = 60) => {
  if (!str) return "";
  return str.length > maxLength ? str.slice(0, maxLength) + "…" : str;
};

// ─── Get initials from name ───────────────────────────────────
export const getInitials = (name) => {
  if (!name) return "S";
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
};