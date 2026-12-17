import { GraduationCap } from "lucide-react";
import { Link } from "react-router-dom";

export default function Navbar() {
  return (
    <header className="border-b border-neutral-200 bg-white">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <a
          href="#accueil"
          className="flex items-center gap-2 text-xl font-bold text-emerald-900"
        >
          <GraduationCap size={24} aria-hidden="true" />
          Hianatra
        </a>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium">
          <a href="#fonctionnalites" className="hover:text-emerald-700">
            Fonctionnalités
          </a>
          <a href="#tarifs" className="hover:text-emerald-700">
            Tarifs
          </a>
          <a href="#apropos" className="hover:text-emerald-700">
            À propos
          </a>
          <Link to="/login" className="hover:text-emerald-700">
            Connexion
          </Link>
        </div>
      </nav>
    </header>
  );
}
