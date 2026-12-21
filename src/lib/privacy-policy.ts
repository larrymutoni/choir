const VISITORS_TEXT = `## Ce que le site utilise quand vous le consultez

Le site n'utilise ni publicité, ni outil de mesure d'audience, ni cookie de suivi. Vous pouvez le consulter sans donner aucune information.

Pour afficher le site et le protéger, ses hébergeurs traitent des informations techniques : adresse IP, date et heure des visites. Ces informations peuvent être traitées en dehors de l'Union européenne.

## Formulaire de contact

Si vous écrivez à la chorale, elle reçoit votre nom, votre e-mail, votre téléphone si vous le donnez, et votre message.

- Ces informations servent uniquement à vous répondre.
- Le message n'est pas enregistré sur le site : il est envoyé par e-mail à la chorale, grâce au service Brevo.
- Il est supprimé quand il n'est plus utile.

## Photos du site

Les photos de groupe visibles sur le site sont publiées avec l'accord des personnes reconnaissables. Si vous êtes sur une photo et souhaitez qu'elle soit retirée, écrivez à la chorale.

## Prestataires

- Vercel : hébergement des pages du site ;
- Cloudflare : stockage des données et des fichiers ;
- Brevo : envoi des e-mails.

## Vos droits

Vous pouvez demander à consulter, corriger ou supprimer les informations vous concernant, en écrivant à l'adresse indiquée en haut de cette page.

Si vous estimez que vos droits ne sont pas respectés, vous pouvez adresser une réclamation à la CNIL.`;

const MEMBERS_TEXT = `## Données de votre compte

- nom, prénom et adresse e-mail ;
- téléphone, si vous le donnez ;
- pupitre ;
- photo de profil, si vous en ajoutez une, visible seulement par les membres connectés ;
- rôle dans la chorale et état du compte ;
- mot de passe, enregistré sous une forme qui ne permet pas de le retrouver ;
- double authentification et appareils de confiance, si vous l'activez.

## Votre activité dans l'espace membre

- la date et l'heure de vos connexions ;
- vos confirmations de lecture et vos signatures de documents : nom, réponses et date, y compris celles enregistrées par un responsable à partir d'un formulaire papier ;
- les notifications reçues, et si vous les avez lues.

## Photos et vidéos

Les photos et vidéos où vous êtes reconnaissable sont publiées selon vos choix, donnés séparément pour :

- le site public, visible par tout le monde ;
- l'espace membre, visible seulement par les membres connectés.

Vous pouvez changer vos choix à tout moment dans la page Documents, ou en écrivant à la chorale. Si vous retirez votre accord, la photo ou la vidéo est retirée, recadrée, ou votre image est masquée.

## À quoi servent ces données

- gérer votre compte et votre accès à l'espace membre ;
- vous envoyer les e-mails du site : compte, sécurité, mises à jour ;
- vous prévenir des nouveautés : calendrier, répertoire, galerie, documents, messages ;
- garder la trace des documents lus et signés ;
- compter les connexions par mois, pour suivre l'utilisation du site.

Ces données ne servent jamais à de la publicité.

## Qui peut les voir

- Les autres membres ne voient ni votre e-mail ni votre téléphone.
- Les responsables qui gèrent les membres ou les documents voient ce qui leur est nécessaire pour cette gestion.
- Rien de l'espace membre n'est visible par le public.

## Prestataires

- Vercel : hébergement des pages ;
- Cloudflare : base de données et fichiers (photos, audios, partitions, documents) ;
- Brevo : envoi des e-mails. Brevo reçoit pour cela votre nom et votre e-mail.

Ces prestataires peuvent traiter certaines données en dehors de l'Union européenne.

## Combien de temps

- compte, pupitre et photo de profil : tant que vous êtes membre ;
- lectures et signatures de documents : tant que le document est en ligne et que votre compte existe, pour garder la preuve de votre choix ;
- notifications : supprimées avec votre compte ;
- connexions : si votre compte est supprimé, elles ne sont plus liées à votre nom ;
- photos et vidéos : tant que leur publication est autorisée.

Quand vous quittez la chorale, votre compte est désactivé ou supprimé, avec les données qui ne sont plus nécessaires.

## Sécurité

- l'espace membre est protégé par un mot de passe, avec une double authentification possible ;
- trop d'essais de connexion ratés bloquent l'accès pendant un moment ;
- chaque responsable n'a accès qu'aux parties qu'il gère.

## Vos droits

Vous pouvez demander à consulter, corriger ou supprimer vos données, ou changer vos choix sur les photos, en écrivant à l'adresse indiquée en haut de cette page. Vous pouvez aussi corriger vous-même votre profil dans Mon compte.

Si vous estimez que vos droits ne sont pas respectés, vous pouvez adresser une réclamation à la CNIL.`;

export const PRIVACY_DATE_KEYS: Record<string, string> = {
  privacy_visitors_text: "privacy_visitors_updated_at",
  privacy_members_text: "privacy_members_updated_at",
};

export const PRIVACY_DEFAULTS: Record<string, string> = {
  privacy_owner: "Chorale Rayon de Soleil Lyon 6",
  privacy_contact_email: "rayondesoleillyon6@proton.me",
  privacy_visitors_updated_at: "21 décembre 2026",
  privacy_members_updated_at: "21 décembre 2026",
  privacy_visitors_text: VISITORS_TEXT,
  privacy_members_text: MEMBERS_TEXT,
  legal_address: "",
  legal_director: "",
  legal_rna: "",
  legal_host: "Vercel Inc.\n440 N Barranca Ave #4133\nCovina, CA 91723, États-Unis\nhttps://vercel.com",
};

type AdminGroup = {
  id: string;
  title: string;
  imageKey?: string;
  imageLabel?: string;
  fields: {
    key: string;
    label: string;
    type: "text" | "textarea" | "document";
    rows?: number;
  }[];
};

export const PRIVACY_ADMIN_PAGE: { id: string; label: string; groups: AdminGroup[] } = {
  id: "privacy",
  label: "Vie privée et mentions légales",
  groups: [
    {
      id: "privacy-association",
      title: "Association",
      fields: [
        { key: "privacy_owner", label: "Nom de l'association", type: "text" },
        { key: "privacy_contact_email", label: "E-mail de contact", type: "text" },
        { key: "legal_address", label: "Adresse du siège", type: "text" },
        { key: "legal_director", label: "Responsable de la publication", type: "text" },
        { key: "legal_rna", label: "Numéro RNA (facultatif)", type: "text" },
      ],
    },
    {
      id: "privacy-visitors",
      title: "Vie privée : visiteurs",
      fields: [
        { key: "privacy_visitors_text", label: "Texte de la page", type: "document" as const, rows: 24 },
      ],
    },
    {
      id: "privacy-members",
      title: "Vie privée : membres",
      fields: [
        { key: "privacy_members_text", label: "Texte de la page", type: "document" as const, rows: 24 },
      ],
    },
    {
      id: "privacy-host",
      title: "Mentions légales : hébergeur",
      fields: [
        { key: "legal_host", label: "Hébergeur du site", type: "textarea" as const, rows: 4 },
      ],
    },
  ],
};

export function formatUpdateDate(date: Date) {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Paris",
  }).format(date);
}

export type PrivacyBlock =
  | { type: "paragraph"; text: string }
  | { type: "list"; items: string[] };

export type PrivacySection = {
  number: number;
  title: string;
  blocks: PrivacyBlock[];
};

export function parsePrivacyText(text: string): PrivacySection[] {
  const sections: PrivacySection[] = [];
  let paragraph: string[] = [];
  let list: string[] = [];
  let sectionCount = 0;

  function currentSection() {
    if (sections.length === 0) {
      sections.push({ number: 0, title: "", blocks: [] });
    }

    return sections[sections.length - 1];
  }

  function closeParagraph() {
    if (paragraph.length > 0) {
      currentSection().blocks.push({
        type: "paragraph",
        text: paragraph.join(" "),
      });
      paragraph = [];
    }
  }

  function closeList() {
    if (list.length > 0) {
      currentSection().blocks.push({ type: "list", items: list });
      list = [];
    }
  }

  for (const rawLine of text.split("\n")) {
    const line = rawLine.trim();

    if (line.startsWith("## ")) {
      closeParagraph();
      closeList();
      sectionCount += 1;
      sections.push({
        number: sectionCount,
        title: line.slice(3).trim(),
        blocks: [],
      });
    } else if (line.startsWith("- ")) {
      closeParagraph();
      list.push(line.slice(2).trim());
    } else if (line === "") {
      closeParagraph();
      closeList();
    } else {
      closeList();
      paragraph.push(line);
    }
  }

  closeParagraph();
  closeList();

  return sections;
}
