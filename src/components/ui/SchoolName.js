import { school } from "@/data/site";

// Highlights "Shri Lajja Ram Bashesar Dass" wherever it occurs in a text.
// Use `light` on maroon backgrounds. Text without the name is returned unchanged.
export default function SchoolName({ children = school.fullName, light = false }) {
  if (typeof children !== "string" || !children.includes(school.trustName)) return children;
  const parts = children.split(school.trustName);
  return parts.map((part, i) => (
    <span key={i}>
      {part}
      {i < parts.length - 1 && (
        <strong className={light ? "name-highlight-light" : "name-highlight"}>{school.trustName}</strong>
      )}
    </span>
  ));
}
