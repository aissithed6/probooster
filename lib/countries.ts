// Liste complète des pays (noms en français, codes ISO alpha-2).
// Utilisée pour tous les sélecteurs de pays de l'application
// (profils, paramètres, ciblage marketing).

export type Continent = "Afrique" | "Amérique" | "Asie" | "Europe" | "Océanie"

export interface Country {
  /** Code ISO 3166-1 alpha-2 (minuscules). */
  code: string
  /** Nom français du pays. */
  name: string
  /** Continent de rattachement. */
  continent: Continent
}

export const COUNTRIES: Country[] = [
  // Afrique
  { code: "dz", name: "Algérie", continent: "Afrique" },
  { code: "ao", name: "Angola", continent: "Afrique" },
  { code: "bj", name: "Bénin", continent: "Afrique" },
  { code: "bw", name: "Botswana", continent: "Afrique" },
  { code: "bf", name: "Burkina Faso", continent: "Afrique" },
  { code: "bi", name: "Burundi", continent: "Afrique" },
  { code: "cv", name: "Cap-Vert", continent: "Afrique" },
  { code: "cm", name: "Cameroun", continent: "Afrique" },
  { code: "cf", name: "République centrafricaine", continent: "Afrique" },
  { code: "td", name: "Tchad", continent: "Afrique" },
  { code: "km", name: "Comores", continent: "Afrique" },
  { code: "cg", name: "Congo", continent: "Afrique" },
  { code: "cd", name: "République démocratique du Congo", continent: "Afrique" },
  { code: "ci", name: "Côte d'Ivoire", continent: "Afrique" },
  { code: "dj", name: "Djibouti", continent: "Afrique" },
  { code: "eg", name: "Égypte", continent: "Afrique" },
  { code: "gq", name: "Guinée équatoriale", continent: "Afrique" },
  { code: "er", name: "Érythrée", continent: "Afrique" },
  { code: "sz", name: "Eswatini", continent: "Afrique" },
  { code: "et", name: "Éthiopie", continent: "Afrique" },
  { code: "ga", name: "Gabon", continent: "Afrique" },
  { code: "gm", name: "Gambie", continent: "Afrique" },
  { code: "gh", name: "Ghana", continent: "Afrique" },
  { code: "gn", name: "Guinée", continent: "Afrique" },
  { code: "gw", name: "Guinée-Bissau", continent: "Afrique" },
  { code: "ke", name: "Kenya", continent: "Afrique" },
  { code: "ls", name: "Lesotho", continent: "Afrique" },
  { code: "lr", name: "Liberia", continent: "Afrique" },
  { code: "ly", name: "Libye", continent: "Afrique" },
  { code: "mg", name: "Madagascar", continent: "Afrique" },
  { code: "mw", name: "Malawi", continent: "Afrique" },
  { code: "ml", name: "Mali", continent: "Afrique" },
  { code: "mr", name: "Mauritanie", continent: "Afrique" },
  { code: "mu", name: "Maurice", continent: "Afrique" },
  { code: "ma", name: "Maroc", continent: "Afrique" },
  { code: "mz", name: "Mozambique", continent: "Afrique" },
  { code: "na", name: "Namibie", continent: "Afrique" },
  { code: "ne", name: "Niger", continent: "Afrique" },
  { code: "ng", name: "Nigeria", continent: "Afrique" },
  { code: "rw", name: "Rwanda", continent: "Afrique" },
  { code: "st", name: "Sao Tomé-et-Principe", continent: "Afrique" },
  { code: "sn", name: "Sénégal", continent: "Afrique" },
  { code: "sc", name: "Seychelles", continent: "Afrique" },
  { code: "sl", name: "Sierra Leone", continent: "Afrique" },
  { code: "so", name: "Somalie", continent: "Afrique" },
  { code: "za", name: "Afrique du Sud", continent: "Afrique" },
  { code: "ss", name: "Soudan du Sud", continent: "Afrique" },
  { code: "sd", name: "Soudan", continent: "Afrique" },
  { code: "tz", name: "Tanzanie", continent: "Afrique" },
  { code: "tg", name: "Togo", continent: "Afrique" },
  { code: "tn", name: "Tunisie", continent: "Afrique" },
  { code: "ug", name: "Ouganda", continent: "Afrique" },
  { code: "zm", name: "Zambie", continent: "Afrique" },
  { code: "zw", name: "Zimbabwe", continent: "Afrique" },

  // Amérique
  { code: "ag", name: "Antigua-et-Barbuda", continent: "Amérique" },
  { code: "ar", name: "Argentine", continent: "Amérique" },
  { code: "bs", name: "Bahamas", continent: "Amérique" },
  { code: "bb", name: "Barbade", continent: "Amérique" },
  { code: "bz", name: "Belize", continent: "Amérique" },
  { code: "bo", name: "Bolivie", continent: "Amérique" },
  { code: "br", name: "Brésil", continent: "Amérique" },
  { code: "ca", name: "Canada", continent: "Amérique" },
  { code: "cl", name: "Chili", continent: "Amérique" },
  { code: "co", name: "Colombie", continent: "Amérique" },
  { code: "cr", name: "Costa Rica", continent: "Amérique" },
  { code: "cu", name: "Cuba", continent: "Amérique" },
  { code: "dm", name: "Dominique", continent: "Amérique" },
  { code: "do", name: "République dominicaine", continent: "Amérique" },
  { code: "ec", name: "Équateur", continent: "Amérique" },
  { code: "sv", name: "Salvador", continent: "Amérique" },
  { code: "gd", name: "Grenade", continent: "Amérique" },
  { code: "gt", name: "Guatemala", continent: "Amérique" },
  { code: "gy", name: "Guyana", continent: "Amérique" },
  { code: "ht", name: "Haïti", continent: "Amérique" },
  { code: "hn", name: "Honduras", continent: "Amérique" },
  { code: "jm", name: "Jamaïque", continent: "Amérique" },
  { code: "mx", name: "Mexique", continent: "Amérique" },
  { code: "ni", name: "Nicaragua", continent: "Amérique" },
  { code: "pa", name: "Panama", continent: "Amérique" },
  { code: "py", name: "Paraguay", continent: "Amérique" },
  { code: "pe", name: "Pérou", continent: "Amérique" },
  { code: "kn", name: "Saint-Christophe-et-Niévès", continent: "Amérique" },
  { code: "lc", name: "Sainte-Lucie", continent: "Amérique" },
  { code: "vc", name: "Saint-Vincent-et-les-Grenadines", continent: "Amérique" },
  { code: "sr", name: "Suriname", continent: "Amérique" },
  { code: "tt", name: "Trinité-et-Tobago", continent: "Amérique" },
  { code: "us", name: "États-Unis", continent: "Amérique" },
  { code: "uy", name: "Uruguay", continent: "Amérique" },
  { code: "ve", name: "Venezuela", continent: "Amérique" },

  // Asie
  { code: "af", name: "Afghanistan", continent: "Asie" },
  { code: "sa", name: "Arabie saoudite", continent: "Asie" },
  { code: "am", name: "Arménie", continent: "Asie" },
  { code: "az", name: "Azerbaïdjan", continent: "Asie" },
  { code: "bh", name: "Bahreïn", continent: "Asie" },
  { code: "bd", name: "Bangladesh", continent: "Asie" },
  { code: "bt", name: "Bhoutan", continent: "Asie" },
  { code: "bn", name: "Brunei", continent: "Asie" },
  { code: "kh", name: "Cambodge", continent: "Asie" },
  { code: "cn", name: "Chine", continent: "Asie" },
  { code: "cy", name: "Chypre", continent: "Asie" },
  { code: "kp", name: "Corée du Nord", continent: "Asie" },
  { code: "kr", name: "Corée du Sud", continent: "Asie" },
  { code: "ge", name: "Géorgie", continent: "Asie" },
  { code: "in", name: "Inde", continent: "Asie" },
  { code: "id", name: "Indonésie", continent: "Asie" },
  { code: "iq", name: "Irak", continent: "Asie" },
  { code: "ir", name: "Iran", continent: "Asie" },
  { code: "il", name: "Israël", continent: "Asie" },
  { code: "jp", name: "Japon", continent: "Asie" },
  { code: "jo", name: "Jordanie", continent: "Asie" },
  { code: "kz", name: "Kazakhstan", continent: "Asie" },
  { code: "kg", name: "Kirghizistan", continent: "Asie" },
  { code: "kw", name: "Koweït", continent: "Asie" },
  { code: "la", name: "Laos", continent: "Asie" },
  { code: "lb", name: "Liban", continent: "Asie" },
  { code: "my", name: "Malaisie", continent: "Asie" },
  { code: "mv", name: "Maldives", continent: "Asie" },
  { code: "mn", name: "Mongolie", continent: "Asie" },
  { code: "mm", name: "Myanmar", continent: "Asie" },
  { code: "np", name: "Népal", continent: "Asie" },
  { code: "om", name: "Oman", continent: "Asie" },
  { code: "pk", name: "Pakistan", continent: "Asie" },
  { code: "ph", name: "Philippines", continent: "Asie" },
  { code: "qa", name: "Qatar", continent: "Asie" },
  { code: "sg", name: "Singapour", continent: "Asie" },
  { code: "lk", name: "Sri Lanka", continent: "Asie" },
  { code: "sy", name: "Syrie", continent: "Asie" },
  { code: "tj", name: "Tadjikistan", continent: "Asie" },
  { code: "tw", name: "Taïwan", continent: "Asie" },
  { code: "th", name: "Thaïlande", continent: "Asie" },
  { code: "tl", name: "Timor oriental", continent: "Asie" },
  { code: "tr", name: "Turquie", continent: "Asie" },
  { code: "tm", name: "Turkménistan", continent: "Asie" },
  { code: "ae", name: "Émirats arabes unis", continent: "Asie" },
  { code: "uz", name: "Ouzbékistan", continent: "Asie" },
  { code: "vn", name: "Vietnam", continent: "Asie" },
  { code: "ye", name: "Yémen", continent: "Asie" },

  // Europe
  { code: "al", name: "Albanie", continent: "Europe" },
  { code: "ad", name: "Andorre", continent: "Europe" },
  { code: "at", name: "Autriche", continent: "Europe" },
  { code: "by", name: "Biélorussie", continent: "Europe" },
  { code: "be", name: "Belgique", continent: "Europe" },
  { code: "ba", name: "Bosnie-Herzégovine", continent: "Europe" },
  { code: "bg", name: "Bulgarie", continent: "Europe" },
  { code: "hr", name: "Croatie", continent: "Europe" },
  { code: "cz", name: "République tchèque", continent: "Europe" },
  { code: "dk", name: "Danemark", continent: "Europe" },
  { code: "ee", name: "Estonie", continent: "Europe" },
  { code: "fi", name: "Finlande", continent: "Europe" },
  { code: "fr", name: "France", continent: "Europe" },
  { code: "de", name: "Allemagne", continent: "Europe" },
  { code: "gr", name: "Grèce", continent: "Europe" },
  { code: "hu", name: "Hongrie", continent: "Europe" },
  { code: "is", name: "Islande", continent: "Europe" },
  { code: "ie", name: "Irlande", continent: "Europe" },
  { code: "it", name: "Italie", continent: "Europe" },
  { code: "xk", name: "Kosovo", continent: "Europe" },
  { code: "lv", name: "Lettonie", continent: "Europe" },
  { code: "li", name: "Liechtenstein", continent: "Europe" },
  { code: "lt", name: "Lituanie", continent: "Europe" },
  { code: "lu", name: "Luxembourg", continent: "Europe" },
  { code: "mt", name: "Malte", continent: "Europe" },
  { code: "md", name: "Moldavie", continent: "Europe" },
  { code: "mc", name: "Monaco", continent: "Europe" },
  { code: "me", name: "Monténégro", continent: "Europe" },
  { code: "nl", name: "Pays-Bas", continent: "Europe" },
  { code: "mk", name: "Macédoine du Nord", continent: "Europe" },
  { code: "no", name: "Norvège", continent: "Europe" },
  { code: "pl", name: "Pologne", continent: "Europe" },
  { code: "pt", name: "Portugal", continent: "Europe" },
  { code: "ro", name: "Roumanie", continent: "Europe" },
  { code: "ru", name: "Russie", continent: "Europe" },
  { code: "sm", name: "Saint-Marin", continent: "Europe" },
  { code: "rs", name: "Serbie", continent: "Europe" },
  { code: "sk", name: "Slovaquie", continent: "Europe" },
  { code: "si", name: "Slovénie", continent: "Europe" },
  { code: "es", name: "Espagne", continent: "Europe" },
  { code: "se", name: "Suède", continent: "Europe" },
  { code: "ch", name: "Suisse", continent: "Europe" },
  { code: "ua", name: "Ukraine", continent: "Europe" },
  { code: "gb", name: "Royaume-Uni", continent: "Europe" },
  { code: "va", name: "Vatican", continent: "Europe" },

  // Océanie
  { code: "au", name: "Australie", continent: "Océanie" },
  { code: "fj", name: "Fidji", continent: "Océanie" },
  { code: "ki", name: "Kiribati", continent: "Océanie" },
  { code: "mh", name: "Îles Marshall", continent: "Océanie" },
  { code: "fm", name: "Micronésie", continent: "Océanie" },
  { code: "nr", name: "Nauru", continent: "Océanie" },
  { code: "nz", name: "Nouvelle-Zélande", continent: "Océanie" },
  { code: "pw", name: "Palaos", continent: "Océanie" },
  { code: "pg", name: "Papouasie-Nouvelle-Guinée", continent: "Océanie" },
  { code: "ws", name: "Samoa", continent: "Océanie" },
  { code: "sb", name: "Îles Salomon", continent: "Océanie" },
  { code: "to", name: "Tonga", continent: "Océanie" },
  { code: "tv", name: "Tuvalu", continent: "Océanie" },
  { code: "vu", name: "Vanuatu", continent: "Océanie" }
]

/** Liste triée alphabétiquement (locale fr) pour les listes déroulantes plates. */
export const COUNTRIES_SORTED: Country[] = [...COUNTRIES].sort((a, b) =>
  a.name.localeCompare(b.name, "fr")
)

/** Ordre d'affichage des continents. */
export const CONTINENT_ORDER: Continent[] = ["Afrique", "Amérique", "Asie", "Europe", "Océanie"]

/** Retourne les pays d'un continent, triés alphabétiquement. */
export function getCountriesByContinent(continent: Continent): Country[] {
  return COUNTRIES_SORTED.filter((country) => country.continent === continent)
}

/** Construit l'emoji drapeau à partir du code ISO alpha-2. */
export function countryFlag(code: string): string {
  const cc = String(code ?? "").trim().toUpperCase()
  if (!/^[A-Z]{2}$/.test(cc)) return "🌐"
  return String.fromCodePoint(
    ...[...cc].map((char) => 0x1f1e6 + char.charCodeAt(0) - 65)
  )
}
