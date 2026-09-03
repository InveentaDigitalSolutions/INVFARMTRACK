import { List, LayoutGrid } from "lucide-react";

interface ViewToggleProps {
  view: "list" | "grid";
  onChange: (view: "list" | "grid") => void;
}

export default function ViewToggle({ view, onChange }: ViewToggleProps) {
  return (
    <div className="segmented flex bg-sand-100 p-0.5">
      <button
        onClick={() => onChange("list")}
        className={`p-1.5 transition-colors cursor-pointer ${
          view === "list"
            ? "segment-active shadow-sm"
            : "text-navy-400 hover:text-navy-600"
        }`}
      >
        <List className="w-4 h-4" />
      </button>
      <button
        onClick={() => onChange("grid")}
        className={`p-1.5 transition-colors cursor-pointer ${
          view === "grid"
            ? "segment-active shadow-sm"
            : "text-navy-400 hover:text-navy-600"
        }`}
      >
        <LayoutGrid className="w-4 h-4" />
      </button>
    </div>
  );
}
