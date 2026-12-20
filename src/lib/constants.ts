export const SITE_NAME = "Chorale Rayon de Soleil";
export const SITE_LOCATION = "Lyon 6";

export const PUBLIC_NAV_ITEMS = [
  { label: "Accueil", href: "/" },
  { label: "La chorale", href: "/a-propos" },
  { label: "Activités", href: "/activites" },
  { label: "Contact", href: "/contact" },
] as const;

export const IMAGE_SLOTS = [
  { key: "home_hero", label: "Image principale accueil" },
  { key: "about_main", label: "Image page à propos" },
  { key: "choir_director", label: "Photo chef de chœur" },
  { key: "activities_main", label: "Image page activités" },
  { key: "contact_banner", label: "Image page contact" },
] as const;
