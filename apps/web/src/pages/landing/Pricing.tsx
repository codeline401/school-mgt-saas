import { Link } from "react-router-dom";
import { Check } from "lucide-react";

const plans = [
  {
    name: "Starter",
    price: "300 000 Ar",
    period: "/ mois",
    desc: "Pour démarrer avec une petite école.",
    features: [
      "Jusqu'à 500 élèves",
      "Gestion des élèves",
      "Gestion pédagogique",
      "Gestion logistique",
      "Communication",
      "Support par email",
    ],
    featured: false,
  },
  {
    name: "Pro",
    price: "450 000 Ar",
    period: "/ mois",
    desc: "Le choix idéal pour la plupart des écoles avec une taille moyenne.",
    features: [
      "Jusqu'à 1 500 élèves",
      "Gestion des élèves",
      "Gestion pédagogique",
      "Gestion logistique",
      "Communication",
      "Comptabilité & Finance",
      "Ressource Humaines",
      "Support prioritaire",
    ],
    featured: true,
  },
  {
    name: "Premium",
    price: "700 000 Ar",
    period: "/ mois",
    desc: "Pour les groupes scolaires multi-sites.",
    features: [
      "Élèves illimités",
      "Multi-établissements",
      "Gestion des éléves",
      "Gestion pédagogique",
      "Gestion logistique",
      "Communication",
      "Comptabilité & Finance",
      "Ressource Humaines",
      "Intégration d'IA",
      "Support prioritaire",
      "Manager dédié",
    ],
    featured: false,
  },
];

// Cartes de prix ; la formule recommandée est mise en avant
export default function Pricing() {
  return (
    <section id="tarifs" className="scroll-mt-6 bg-neutral-100">
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
        <p className="text-sm font-semibold uppercase text-emerald-700">
          Nos formules
        </p>
        <h2 className="mt-3 font-serif text-3xl font-bold sm:text-4xl">
          Une formule pour chaque établissement
        </h2>

        <div className="mt-10 grid gap-8 md:grid-cols-3">
          {plans.map((plan) => (
            <article
              key={plan.name}
              className="flex flex-col border-t-2 border-emerald-800 pt-5"
            >
              <h3 className="text-xl font-semibold">{plan.name}</h3>
              <p className="mt-2 text-sm text-neutral-600">{plan.desc}</p>
              <p className="mt-5 text-2xl font-bold">
                {plan.price}
                <span className="text-sm font-normal text-neutral-600">
                  {" "}
                  {plan.period}
                </span>
              </p>

              <ul className="mt-5 flex-1 space-y-2">
                {plan.features.map((feature) => (
                  <li
                    key={feature}
                    className="flex gap-2 text-sm text-neutral-700"
                  >
                    <Check
                      size={17}
                      className="mt-0.5 shrink-0 text-emerald-700"
                      aria-hidden="true"
                    />
                    {feature}
                  </li>
                ))}
              </ul>

              <Link
                to={`/register?plan=${plan.name.toLowerCase()}`}
                className="mt-6 inline-flex w-fit items-center gap-2 font-semibold text-emerald-800 underline underline-offset-4 hover:text-emerald-600"
              >
                Choisir {plan.name}
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
