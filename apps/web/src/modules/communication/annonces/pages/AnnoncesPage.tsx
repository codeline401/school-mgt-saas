import { useState } from "react";
import { Megaphone } from "lucide-react";
import { useAuthStore } from "../../../../store/authStore";
import AnnoncesGestionPanel from "../components/AnnoncesGestionPanel";
import MesAnnoncesList from "../components/MesAnnoncesList";

type Tab = "recues" | "ANNONCE" | "CIRCULAIRE";

const TABS: { id: Tab; label: string }[] = [
  { id: "recues", label: "Reçues" },
  { id: "ANNONCE", label: "Gérer les annonces" },
  { id: "CIRCULAIRE", label: "Gérer les circulaires" },
];

export default function AnnoncesPage() {
  const role = useAuthStore((s) => s.user?.role);
  const canManage = role === "ADMIN" || role === "SUDO_ADMIN";
  const [activeTab, setActiveTab] = useState<Tab>("recues");

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Megaphone size={28} className="text-primary" />
        <div>
          <h2 className="text-xl font-bold">Annonces et circulaires</h2>
          <p className="text-sm text-base-content/60">
            Informations officielles de votre établissement
          </p>
        </div>
      </div>

      {canManage && (
        <div role="tablist" className="tabs tabs-boxed w-fit mb-6">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              role="tab"
              className={`tab ${activeTab === tab.id ? "tab-active" : ""}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {!canManage || activeTab === "recues" ? (
        <MesAnnoncesList />
      ) : (
        <AnnoncesGestionPanel key={activeTab} type={activeTab} />
      )}
    </div>
  );
}
