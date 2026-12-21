import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

export default function Hero() {
  return (
    <section
      id="accueil"
      className="relative flex min-h-[440px] items-center bg-neutral-800 bg-cover bg-center text-white sm:min-h-[500px]"
      style={{ backgroundImage: "url('/ecole.jpg')" }}
    >
      <div className="absolute inset-0 bg-black/55" aria-hidden="true" />

      <div className="relative mx-auto w-full max-w-6xl px-5 py-20 sm:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase text-emerald-200">
            Gestion scolaire
          </p>
          <h1 className="mt-4 font-serif text-5xl font-bold sm:text-6xl">
            Hianatra
          </h1>
          <p className="mt-5 text-xl leading-relaxed sm:text-2xl">
            Une place pour organiser la vie de votre établissement.
          </p>
          <p className="mt-4 max-w-xl leading-relaxed text-neutral-200">
            Élèves, classes, suivi pédagogique et communication : retrouvez les
            informations utiles à votre équipe au même endroit.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-5">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-md bg-white px-5 py-3 text-sm font-semibold text-neutral-900 hover:bg-neutral-100"
            >
              Créer un compte <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <a
              href="#fonctionnalites"
              className="text-sm font-semibold underline underline-offset-4"
            >
              Découvrir Hianatra
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
