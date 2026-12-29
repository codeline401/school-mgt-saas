import { Megaphone } from "lucide-react";
import MesAnnoncesList from "../components/MesAnnoncesList";

export default function AnnoncesPage() {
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
      <MesAnnoncesList />
    </div>
  );
}
