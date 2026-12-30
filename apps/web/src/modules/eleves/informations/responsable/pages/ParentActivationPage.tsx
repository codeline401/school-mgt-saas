import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api, getApiError } from "../../../../../lib/api";

export default function ParentActivationPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [token] = useState(() => searchParams.get("token") ?? "");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [activated, setActivated] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (token) navigate("/activer-compte-parent", { replace: true });
  }, [navigate, token]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!token) {
      setError("Le lien d'activation est invalide ou incomplet.");
      return;
    }

    if (password !== confirmation) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }

    if (new TextEncoder().encode(password).length > 72) {
      setError("Le mot de passe ne peut pas dépasser 72 octets.");
      return;
    }

    setLoading(true);

    try {
      await api.post("/api/eleves/informations/responsables/activation", {
        token,
        password,
      });
      setActivated(true);
    } catch (requestError) {
      setError(
        getApiError(
          requestError,
          "Impossible d'activer le compte. Le lien a peut-être expiré ou déjà été utilisé.",
        ),
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <section className="card w-full max-w-md bg-base-100 shadow-xl">
        <div className="card-body">
          <h1 className="text-2xl font-bold">Activation du compte parent</h1>

          {activated ? (
            <>
              <div role="status" className="alert alert-success">
                Votre compte est activé. Vous pouvez maintenant vous connecter.
              </div>
              <Link to="/login" className="btn btn-primary">
                Aller à la connexion
              </Link>
            </>
          ) : !token ? (
            <>
              <p role="alert" className="text-error">
                Le lien d'activation est invalide ou incomplet.
              </p>
              <Link to="/login" className="btn btn-outline">
                Aller à la connexion
              </Link>
            </>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-sm text-base-content/70">
                Choisissez un mot de passe d'au moins 12 caractères.
              </p>

              {error && (
                <div role="alert" className="alert alert-error">
                  {error}
                </div>
              )}

              <fieldset className="fieldset">
                <legend className="fieldset-legend">Mot de passe</legend>
                <input
                  className="input w-full"
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
              </fieldset>

              <fieldset className="fieldset">
                <legend className="fieldset-legend">
                  Confirmer le mot de passe
                </legend>
                <input
                  className="input w-full"
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)}
                  required
                />
              </fieldset>

              <button
                className="btn btn-primary w-full"
                type="submit"
                disabled={loading}
                aria-busy={loading}
              >
                {loading ? "Activation en cours..." : "Activer mon compte"}
              </button>
            </form>
          )}
        </div>
      </section>
    </main>
  );
}
