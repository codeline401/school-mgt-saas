import { useState } from "react";
import { Archive, CheckCheck, FileText, PlusIcon, Send } from "lucide-react";

import AnnonceFormModal from "./AnnonceFormModal";
import AnnoncesGestionList from "./AnnoncesGestionList";
import type {
  AnnonceGestion,
  StatutAnnonce,
  TypeAnnonce,
} from "../types/annonce.types";

type SubTab = "publiees" | "brouillons" | "accuses" | "archives";

const SUB_TABS: {
  id: SubTab;
  label: string;
  icon: React.ElementType;
  statuts: StatutAnnonce[];
  accuseRequis?: boolean;
}[] = [
  { id: "publiees", label: "Publiées", icon: Send, statuts: ["PUBLIEE"] },
  {
    id: "brouillons",
    label: "Brouillons",
    icon: FileText,
    statuts: ["BROUILLON", "PROGRAMMEE"],
  },
  {
    id: "accuses",
    label: "Accusés de réception",
    icon: CheckCheck,
    statuts: ["PUBLIEE"],
    accuseRequis: true,
  },
  { id: "archives", label: "Archives", icon: Archive, statuts: ["ARCHIVEE"] },
];

export default function AnnoncesGestionPanel({ type }: { type: TypeAnnonce }) {
  const [activeSubTab, setActiveSubTab] = useState<SubTab>("publiees");
  // null : modale fermée. { annonce: null } : création. { annonce } : modification
  const [form, setForm] = useState<{ annonce: AnnonceGestion | null } | null>(
    null,
  );

  const subTab = SUB_TABS.find((t) => t.id === activeSubTab) ?? SUB_TABS[0];
  const label = type === "CIRCULAIRE" ? "circulaire" : "annonce";

  return (
    <div>
      <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
        <div role="tablist" className="tabs tabs-bordered">
          {SUB_TABS.map((tab) => (
            <button
              key={tab.id}
              role="tab"
              className={`tab ${activeSubTab === tab.id ? "tab-active" : ""}`}
              onClick={() => setActiveSubTab(tab.id)}
            >
              <tab.icon size={16} className="mr-2" />
              {tab.label}
            </button>
          ))}
        </div>
        <button
          className="btn btn-primary btn-sm gap-2"
          onClick={() => setForm({ annonce: null })}
        >
          <PlusIcon size={16} />
          Nouvelle {label}
        </button>
      </div>

      {/* key : réinitialise le filtre et la pagination à chaque onglet */}
      <AnnoncesGestionList
        key={subTab.id}
        type={type}
        statuts={subTab.statuts}
        accuseRequis={subTab.accuseRequis}
        emptyLabel={`Aucune ${label}`}
        onEdit={(annonce) => setForm({ annonce })}
      />

      {form && (
        <AnnonceFormModal
          key={form.annonce?.id ?? "new"}
          type={type}
          annonce={form.annonce}
          onClose={() => setForm(null)}
        />
      )}
    </div>
  );
}
