import { useState } from "react";
import { FileText, Send, CheckCheck, Archive, PlusIcon } from "lucide-react";

import AnnonceFormModal from "./annonces/components/AnnonceFormModal";
import AnnoncesGestionList from "./annonces/components/AnnoncesGestionList";
import type { AnnonceGestion } from "./annonces/types/annonce.types";

type SubTab = "publiees" | "brouillons" | "accuses" | "archives";

function CirculairesTab() {
  const [activeSubTab, setActiveSubTab] = useState<SubTab>("publiees");
  // null : modale fermée. { annonce: null } : création. { annonce } : modification
  const [form, setForm] = useState<{ annonce: AnnonceGestion | null } | null>(
    null,
  );

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-3">
          <FileText size={28} className="text-primary" />
          <div>
            <h2 className="text-xl font-bold">Circulaires Officielles</h2>
            <p className="text-sm text-base-content/60">
              Diffusion de circulaires et notes administratives
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            className="btn btn-outline btn-sm gap-2"
            onClick={() => setActiveSubTab("archives")}
          >
            <Archive size={16} />
            Archives
          </button>
          <button
            className="btn btn-primary btn-sm gap-2"
            onClick={() => setForm({ annonce: null })}
          >
            <PlusIcon size={16} />
            Nouvelle circulaire
          </button>
        </div>
      </div>

      <div role="tablist" className="tabs tabs-bordered mb-6">
        <button
          role="tab"
          className={`tab ${activeSubTab === "publiees" ? "tab-active" : ""}`}
          onClick={() => setActiveSubTab("publiees")}
        >
          <Send size={16} className="mr-2" />
          Circulaires publiées
        </button>
        <button
          role="tab"
          className={`tab ${activeSubTab === "brouillons" ? "tab-active" : ""}`}
          onClick={() => setActiveSubTab("brouillons")}
        >
          <FileText size={16} className="mr-2" />
          Brouillons
        </button>
        <button
          role="tab"
          className={`tab ${activeSubTab === "accuses" ? "tab-active" : ""}`}
          onClick={() => setActiveSubTab("accuses")}
        >
          <CheckCheck size={16} className="mr-2" />
          Accusés de réception
        </button>
        <button
          role="tab"
          className={`tab ${activeSubTab === "archives" ? "tab-active" : ""}`}
          onClick={() => setActiveSubTab("archives")}
        >
          <Archive size={16} className="mr-2" />
          Archives
        </button>
      </div>

      {activeSubTab === "publiees" && (
        <AnnoncesGestionList
          type="CIRCULAIRE"
          statuts={["PUBLIEE"]}
          emptyLabel="Aucune circulaire publiée"
          onEdit={(annonce) => setForm({ annonce })}
        />
      )}

      {activeSubTab === "brouillons" && (
        <AnnoncesGestionList
          type="CIRCULAIRE"
          statuts={["BROUILLON", "PROGRAMMEE"]}
          emptyLabel="Aucun brouillon"
          onEdit={(annonce) => setForm({ annonce })}
        />
      )}

      {activeSubTab === "accuses" && (
        <AnnoncesGestionList
          type="CIRCULAIRE"
          statuts={["PUBLIEE"]}
          accuseRequis
          emptyLabel="Aucune circulaire ne demande d'accusé de réception"
          onEdit={(annonce) => setForm({ annonce })}
        />
      )}

      {activeSubTab === "archives" && (
        <AnnoncesGestionList
          type="CIRCULAIRE"
          statuts={["ARCHIVEE"]}
          emptyLabel="Aucune circulaire archivée"
          onEdit={(annonce) => setForm({ annonce })}
        />
      )}

      {form && (
        <AnnonceFormModal
          key={form.annonce?.id ?? "new"}
          type="CIRCULAIRE"
          annonce={form.annonce}
          onClose={() => setForm(null)}
        />
      )}
    </div>
  );
}

export default CirculairesTab;
