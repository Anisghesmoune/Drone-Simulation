import { Map, MonitorDot } from "lucide-react";

export type AppTab = "fleet" | "farm";

type AppTabsProps = {
  activeTab: AppTab;
  onChange: (tab: AppTab) => void;
};

const tabs: Array<{ id: AppTab; label: string; icon: typeof Map }> = [
  { id: "fleet", label: "Fleet Dashboard", icon: Map },
  { id: "farm", label: "Local Farm Simulation", icon: MonitorDot }
];

export function AppTabs({ activeTab, onChange }: AppTabsProps) {
  return (
    <div className="inline-flex border border-stone-300 bg-[#fffef6]">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const active = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            className={`inline-flex min-h-10 items-center gap-2 border-r border-stone-300 px-3 text-sm font-black transition last:border-r-0 ${
              active ? "bg-emerald-800 text-white" : "text-stone-700 hover:bg-stone-100"
            }`}
            onClick={() => onChange(tab.id)}
          >
            <Icon size={16} />
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
