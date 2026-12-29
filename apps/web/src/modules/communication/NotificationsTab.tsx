import { useState } from "react";
import { Bell, Megaphone, Smartphone, History, Settings } from "lucide-react";
import DevelopmentPlaceholder from "../../components/common/DevelopmentPlaceholder";

import NotificationsList from "./notifications/components/NotificationsList"; //

import AnnonceFormModal from "./annonces/components/AnnonceFormModal";
import AnnoncesGestionList from "./annonces/components/AnnoncesGestionList";
import type { AnnonceGestion } from "./annonces/types/annonce.types";

type SubTab = "mes" | "actuelles" | "push" | "historique" | "parametres";

function NotificationsTab() {
  const [activeSubTab, setActiveSubTab] = useState<SubTab>("mes"); // Default to "mes" notifications tab
  const [form, setForm] = useState<{ annonce: AnnonceGestion | null } | null>(
    null,
  ); //

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-3">
          <Bell size={28} className="text-primary" />
          <div>
            <h2 className="text-xl font-bold">Notifications & Annonces</h2>
            <p className="text-sm text-base-content/60">
              Diffusion d'annonces et notifications importantes
            </p>
          </div>
        </div>
        <button
          className="btn btn-outline btn-sm gap-2"
          onClick={() => setActiveSubTab("historique")}
        >
          <History size={16} />
          Historique
        </button>
        <button
          className="btn btn-primary btn-sm gap-2"
          onClick={() => setForm({ annonce: null })}
        >
          <Megaphone size={16} />
          Nouvelle annonce
        </button>
      </div>

      <div role="tablist" className="tabs tabs-bordered mb-6">
        <button
          role="tab"
          className={`tab ${activeSubTab === "mes" ? "tab-active" : ""}`}
          onClick={() => setActiveSubTab("mes")}
        >
          <Bell size={16} className="mr-2" />
          Mes notifications
        </button>
        <button
          role="tab"
          className={`tab ${activeSubTab === "actuelles" ? "tab-active" : ""}`}
          onClick={() => setActiveSubTab("actuelles")}
        >
          <Megaphone size={16} className="mr-2" />
          Annonces actuelles
        </button>
        <button
          role="tab"
          className={`tab ${activeSubTab === "push" ? "tab-active" : ""}`}
          onClick={() => setActiveSubTab("push")}
        >
          <Smartphone size={16} className="mr-2" />
          Notifications push
        </button>
        <button
          role="tab"
          className={`tab ${activeSubTab === "historique" ? "tab-active" : ""}`}
          onClick={() => setActiveSubTab("historique")}
        >
          <History size={16} className="mr-2" />
          Historique
        </button>
        <button
          role="tab"
          className={`tab ${activeSubTab === "parametres" ? "tab-active" : ""}`}
          onClick={() => setActiveSubTab("parametres")}
        >
          <Settings size={16} className="mr-2" />
          Paramètres
        </button>
      </div>

      {activeSubTab === "mes" && <NotificationsList />}

      {activeSubTab === "actuelles" && (
        <AnnoncesGestionList
          type="ANNONCE"
          statuts={["PUBLIEE", "PROGRAMMEE", "BROUILLON"]}
          emptyLabel="Aucune annonce"
          onEdit={(annonce) => setForm({ annonce })}
        />
      )}

      {activeSubTab === "historique" && (
        <AnnoncesGestionList
          type="ANNONCE"
          statuts={["ARCHIVEE"]}
          emptyLabel="Aucune annonce archivée"
          onEdit={(annonce) => setForm({ annonce })}
        />
      )}

      {activeSubTab === "push" && (
        <DevelopmentPlaceholder
          icon={Smartphone}
          title="Notifications push"
          description="Gestion des notifications mobiles urgentes."
        />
      )}

      {activeSubTab === "parametres" && (
        <DevelopmentPlaceholder
          icon={Settings}
          title="Paramètres de notification"
          description="Configuration des canaux et préférences de notification."
        />
      )}
      {form && (
        <AnnonceFormModal
          key={form.annonce?.id ?? "new"}
          type="ANNONCE"
          annonce={form.annonce}
          onClose={() => setForm(null)}
        />
      )}
    </div>
  );
}

export default NotificationsTab;
