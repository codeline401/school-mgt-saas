import {
  BookOpen,
  Container,
  Landmark,
  MessageSquare,
  Users,
} from "lucide-react";

const features = [
  {
    icon: Users,
    title: "Élèves et classes",
    text: "Retrouvez les dossiers des élèves et organisez les classes au même endroit.",
  },
  {
    icon: BookOpen,
    title: "Suivi pédagogique",
    text: "Consultez les notes, les examens et le cahier de texte de votre établissement.",
  },
  {
    icon: MessageSquare,
    title: "Communication",
    text: "Partagez les informations et les documents avec votre communauté scolaire.",
  },
  {
    icon: Container,
    title: "Logistique",
    text: "Gérez le matériel, les salles et les ressources de votre établissement de manière efficace.",
  },
  {
    icon: Landmark,
    title: "Finance",
    text: "Suivez les budgets, les paiements et les finances de votre établissement de manière transparente.",
  },
];

export default function Features() {
  return (
    <section id="fonctionnalites" className="scroll-mt-6 bg-white">
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
        <p className="text-sm font-semibold uppercase text-emerald-700">
          Au quotidien
        </p>
        <h2 className="mt-3 font-serif text-3xl font-bold sm:text-4xl">
          L’essentiel pour votre école
        </h2>
        <p className="mt-4 max-w-2xl leading-relaxed text-neutral-600">
          Les informations de votre établissement, accessibles à votre équipe
          selon ses besoins.
        </p>

        <div className="mt-10 grid gap-8 border-t border-neutral-200 pt-8 md:grid-cols-3">
          {features.map(({ icon: Icon, title, text }) => (
            <article key={title}>
              <Icon size={24} className="text-emerald-700" aria-hidden="true" />
              <h3 className="mt-4 text-lg font-semibold">{title}</h3>
              <p className="mt-2 leading-relaxed text-neutral-600">{text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
