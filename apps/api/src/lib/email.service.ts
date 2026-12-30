type InvitationEmail = {
  to: string;
  nom: string;
  token: string;
};

export async function envoyerInvitationParent({
  to,
  nom,
  token,
}: InvitationEmail): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM;
  const webUrl = process.env.WEB_APP_URL;

  if (!apiKey || !from || !webUrl) {
    throw new Error("Configuration email Resend incomplète.");
  }

  const activationUrl = new URL("/activer-compte-parent", webUrl);
  activationUrl.searchParams.set("token", token);

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: "Activez votre compte parent",
      text: [
        `Bonjour ${nom},`,
        "",
        "Votre école vous invite à activer votre compte parent.",
        `Choisissez votre mot de passe en cliquant sur ce lien : ${activationUrl}`,
        "",
        "Ce lien expire dans 24 heures et ne peut être utilisé qu'une fois.",

        "Si vous n'avez pas demandé cette invitation, veuillez ignorer cet email.",
        "",
        "L'équipe INTSA.",
      ].join("\n"),
    }),
  });

  if (!response.ok) {
    throw new Error(`Resend a refusé l'envoi (HTTP ${response.status}).`);
  }
}
