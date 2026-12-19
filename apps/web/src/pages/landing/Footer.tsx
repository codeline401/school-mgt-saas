import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="border-t border-neutral-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-neutral-600 sm:px-8">
        <p>© {new Date().getFullYear()} Hianatra</p>
        <div className="flex flex-wrap gap-5">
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
      </div>
    </footer>
  );
}
