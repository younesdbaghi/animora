import {
  getDb,
  type AnimalDoc,
  type AuditLogDoc,
  type AvailabilityDoc,
  type BookingDoc,
  type EstablishmentDoc,
  type ExperienceDoc,
  type FavoriteDoc,
  type MessageDoc,
  type NotificationDoc,
  type OrganizationDoc,
  type PaymentDoc,
  type PlanDoc,
  type ReviewDoc,
  type UserDoc,
} from './database.ts';
import { hashPassword } from '../middleware/auth.ts';

const IMG_HERO = '/src/assets/images/hero_equestrian_valley_1795174329340.jpg';
const IMG_ALPACA = '/src/assets/images/exp_alpaca_sanctuary_1795174329405.jpg';
const IMG_DRESSAGE = '/src/assets/images/exp_equestrian_dressage_1795174330084.jpg';
const IMG_FARM = '/src/assets/images/exp_educational_farm_1795174330241.jpg';
const IMG_PONY = '/src/assets/images/exp_forest_pony_1795174329261.jpg';
const IMG_WELFARE = '/src/assets/images/welfare_sanctuary_care_1795174329438.jpg';
const IMG_DONKEY = '/src/assets/images/animal_poitou_donkey_meadow_1795177015802.jpg';
const IMG_LUSITANO = '/src/assets/images/animal_lusitano_portrait_light_1795177016021.jpg';
const IMG_PASTURE = '/src/assets/images/sanctuary_alpine_pasture_wide_1795177016227.jpg';

export async function seedDatabase(force = false): Promise<void> {
  const db = getDb();
  const count = await db.users.countDocuments({});
  if (count > 0 && !force) {
    return;
  }

  if (force) {
    await db.clearAllCollections();
  }

  const now = new Date();
  const isoNow = now.toISOString();
  const addDaysIso = (days: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  };

  const demoPasswordHash = hashPassword('AnimoraDemo2026!');

  // 1. Plans
  const plans: PlanDoc[] = [
    {
      id: 'plan-essential',
      name: 'Sanctuaire Essentiel',
      slug: 'sanctuaire-essentiel',
      monthly_price_cents: 9900,
      commission_bps: 1200,
      max_establishments: 2,
      max_animals: 20,
      features_json: JSON.stringify(['2 Établissements', 'Jusqu’à 20 profils animaux', 'Calendrier de disponibilité', 'Réservations sécurisées']),
    },
    {
      id: 'plan-estate',
      name: 'Domaine Signature',
      slug: 'domaine-signature',
      monthly_price_cents: 24900,
      commission_bps: 1000,
      max_establishments: 5,
      max_animals: 60,
      features_json: JSON.stringify(['Jusqu’à 5 Établissements', '60 profils animaux', 'Exports financiers CSV', 'Mise en avant éditoriale']),
    },
    {
      id: 'plan-heritage',
      name: 'Réserve Patrimoine',
      slug: 'reserve-patrimoine',
      monthly_price_cents: 49000,
      commission_bps: 800,
      max_establishments: 12,
      max_animals: 200,
      features_json: JSON.stringify(['Multi-domaines étendu', 'Profils animaux illimités', 'Taux de commission réduit', 'Accompagnement dédié']),
    },
  ];
  await db.plans.insertMany(plans);

  // 2. Organizations (4 independent Locateur tenants)
  const organizations: OrganizationDoc[] = [
    { id: 'org-valensole', name: 'Domaine de Valensole', slug: 'valensole-group', plan_id: 'plan-estate', subscription_status: 'ACTIVE', commission_bps: 1000, legal_name: 'SAS Domaine Équestre de Valensole (Démo)', registration_number: 'FR-DEMO-8421001', country: 'France', status: 'ACTIVE', is_demo: 1, created_at: isoNow },
    { id: 'org-ecrins', name: 'Alpage des Écrins', slug: 'ecrins-sanctuary', plan_id: 'plan-essential', subscription_status: 'ACTIVE', commission_bps: 1200, legal_name: 'SARL Alpage des Écrins (Démo)', registration_number: 'FR-DEMO-0512004', country: 'France', status: 'ACTIVE', is_demo: 1, created_at: isoNow },
    { id: 'org-broceliande', name: 'Haras de Brocéliande & Sologne', slug: 'broceliande-haras', plan_id: 'plan-heritage', subscription_status: 'ACTIVE', commission_bps: 800, legal_name: 'Domaine Forestier Brocéliande SAS (Démo)', registration_number: 'FR-DEMO-3538009', country: 'France', status: 'ACTIVE', is_demo: 1, created_at: isoNow },
    { id: 'org-vercors', name: 'Sanctuaire du Vercors', slug: 'vercors-sanctuary', plan_id: 'plan-essential', subscription_status: 'ACTIVE', commission_bps: 1200, legal_name: 'Association Sanctuaire du Vercors (Démo)', registration_number: 'FR-DEMO-2642012', country: 'France', status: 'ACTIVE', is_demo: 1, created_at: isoNow },
  ];
  await db.organizations.insertMany(organizations);

  // 3. Establishments (5 Sanctuaries)
  const establishments: EstablishmentDoc[] = [
    {
      id: 'est-valensole',
      organization_id: 'org-valensole',
      name: 'Domaine de Valensole',
      slug: 'domaine-de-valensole',
      tagline: 'Dressage classique lusitanien & crêtes de Haute-Provence',
      description: 'Étendu sur 140 hectares de chênes blancs et de crêtes calcaires en Provence, le Domaine de Valensole se consacre à l’équitation de légèreté et aux balades sereines au lever ou coucher du soleil. Chaque cheval travaille au maximum deux courtes séances par jour avec des jours de repos complets au pré.',
      category: 'Sanctuaire Équestre',
      location_city: 'Valensole',
      location_region: 'Provence-Alpes-Côte d’Azur',
      location_country: 'France',
      address: 'Chemin des Chênes Blancs, 04210 Valensole (Démo)',
      latitude: 43.837,
      longitude: 5.983,
      logo_url: '/assets/aistudio/image_ee91f9ef.png',
      cover_url: IMG_HERO,
      gallery_json: JSON.stringify([IMG_HERO, IMG_DRESSAGE, IMG_LUSITANO, IMG_WELFARE]),
      opening_hours: 'Mar - Dim · 08:30 - 18:00',
      contact_email: 'concierge@valensole.animora.demo',
      contact_phone: '+33 4 92 00 11 22',
      welfare_charter: 'Zéro contrainte mécanique, repos obligatoire de 48h au pré après chaque journée de randonnée et suivi ostéopathique régulier.',
      verification_status: 'VERIFIED',
      verified_badge: 1,
      documents_json: JSON.stringify([
        { name: 'Agrément Bien-Être Équin 2026 (Démo)', status: 'VERIFIED', expiresAt: addDaysIso(240) },
        { name: 'Assurance Responsabilité Civile (Démo)', status: 'VERIFIED', expiresAt: addDaysIso(180) },
      ]),
      rating_avg: 4.9,
      review_count: 3,
      status: 'ACTIVE',
      is_demo: 1,
      created_at: isoNow,
    },
    {
      id: 'est-ecrins',
      organization_id: 'org-ecrins',
      name: 'Alpage des Écrins',
      slug: 'alpage-des-ecrins',
      tagline: 'Marches en alpage avec nos alpagas & quiétude alpine',
      description: 'Perché à 1 350 mètres d’altitude face au massif des Écrins, notre sanctuaire élève en liberté des alpagas Huacaya et Suri dans de vastes pâturages fleuris. Les sorties suivent le pas naturel du troupeau en très petits groupes.',
      category: 'Sanctuaire Alpagas',
      location_city: 'Vallouise',
      location_region: 'Hautes-Alpes',
      location_country: 'France',
      address: 'Route du Col de la Pousterle, 05340 Vallouise (Démo)',
      latitude: 44.845,
      longitude: 6.489,
      logo_url: '/assets/aistudio/image_ee91f9ef.png',
      cover_url: IMG_PASTURE,
      gallery_json: JSON.stringify([IMG_PASTURE, IMG_ALPACA, IMG_WELFARE]),
      opening_hours: 'Mer - Dim · 09:00 - 17:00',
      contact_email: 'bonjour@ecrins.animora.demo',
      contact_phone: '+33 4 92 00 33 44',
      welfare_charter: 'Les camélidés ne sont jamais montés ni chargés. Licous sans pression et report automatique au-delà de 25°C.',
      verification_status: 'VERIFIED',
      verified_badge: 1,
      documents_json: JSON.stringify([{ name: 'Convention Pastorale de Montagne (Démo)', status: 'VERIFIED', expiresAt: addDaysIso(300) }]),
      rating_avg: 4.9,
      review_count: 2,
      status: 'ACTIVE',
      is_demo: 1,
      created_at: isoNow,
    },
    {
      id: 'est-broceliande',
      organization_id: 'org-broceliande',
      name: 'Haras de Brocéliande',
      slug: 'haras-de-broceliande',
      tagline: 'Découverte des poneys sous la futaie & éthologie douce',
      description: 'Adossé aux murets de pierre moussue à l’orée de la forêt de Paimpont, le Haras de Brocéliande initie enfants et parents à la communication respectueuse avec le poney, au pansage attentif et aux promenades forestières apaisées.',
      category: 'Centre Poney & Éthologie',
      location_city: 'Paimpont',
      location_region: 'Bretagne',
      location_country: 'France',
      address: 'Allée des Dryades, 35380 Paimpont (Démo)',
      latitude: 48.018,
      longitude: -2.172,
      logo_url: '/assets/aistudio/image_ee91f9ef.png',
      cover_url: IMG_PONY,
      gallery_json: JSON.stringify([IMG_PONY, IMG_HERO]),
      opening_hours: 'Mar - Dim · 09:00 - 17:30',
      contact_email: 'accueil@broceliande.animora.demo',
      contact_phone: '+33 2 99 00 55 66',
      welfare_charter: 'Correspondance stricte taille/poids, temps de rencontre à pied obligatoire avant toute promenade, parage naturel.',
      verification_status: 'VERIFIED',
      verified_badge: 1,
      documents_json: JSON.stringify([{ name: 'Charte Éthologie Équine (Démo)', status: 'VERIFIED', expiresAt: addDaysIso(210) }]),
      rating_avg: 4.9,
      review_count: 1,
      status: 'ACTIVE',
      is_demo: 1,
      created_at: isoNow,
    },
    {
      id: 'est-sologne',
      organization_id: 'org-broceliande',
      name: 'Ferme Pédagogique de Sologne',
      slug: 'ferme-pedagogique-de-sologne',
      tagline: 'Races patrimoniales, ânes du Poitou & vergers vivants',
      description: 'Une ferme historique en pierre et cèdre dédiée à la préservation de la biodiversité rustique : ânes du Poitou, chèvres alpines et chevaux de trait en agroforesterie.',
      category: 'Ferme Pédagogique',
      location_city: 'Lamotte-Beuvron',
      location_region: 'Val de Loire',
      location_country: 'France',
      address: 'Chemin de la Closerie, 41600 Lamotte-Beuvron (Démo)',
      latitude: 47.602,
      longitude: 2.025,
      logo_url: '/assets/aistudio/image_ee91f9ef.png',
      cover_url: IMG_FARM,
      gallery_json: JSON.stringify([IMG_FARM, IMG_DONKEY, IMG_PONY]),
      opening_hours: 'Mer - Dim · 09:30 - 17:30',
      contact_email: 'ferme@sologne.animora.demo',
      contact_phone: '+33 2 54 00 77 88',
      welfare_charter: 'Zones de retrait calmes garanties en permanence pour chaque troupeau ; ateliers encadrés par des éducateurs diplômés.',
      verification_status: 'VERIFIED',
      verified_badge: 1,
      documents_json: JSON.stringify([{ name: 'Label Ferme Pédagogique Nationale (Démo)', status: 'VERIFIED', expiresAt: addDaysIso(150) }]),
      rating_avg: 4.7,
      review_count: 1,
      status: 'ACTIVE',
      is_demo: 1,
      created_at: isoNow,
    },
    {
      id: 'est-vercors',
      organization_id: 'org-vercors',
      name: 'Sanctuaire du Vercors',
      slug: 'sanctuaire-du-vercors',
      tagline: 'Refuge d’altitude & observation contemplative',
      description: 'Un refuge d’altitude dédié aux ânes recueillis et aux marches naturalistes silencieuses sur les hauts plateaux du Vercors.',
      category: 'Refuge Animalier',
      location_city: 'Lans-en-Vercors',
      location_region: 'Auvergne-Rhône-Alpes',
      location_country: 'France',
      address: 'Route de la Croix Perrin, 38250 Lans-en-Vercors (Démo)',
      latitude: 45.128,
      longitude: 5.588,
      logo_url: '/assets/aistudio/image_ee91f9ef.png',
      cover_url: IMG_WELFARE,
      gallery_json: JSON.stringify([IMG_WELFARE, IMG_DONKEY, IMG_PASTURE]),
      opening_hours: 'Jeu - Dim · 10:00 - 16:30',
      contact_email: 'contact@vercors.animora.demo',
      contact_phone: '+33 4 76 00 99 00',
      welfare_charter: 'Les animaux recueillis participent uniquement à des balades non montées validées chaque semaine.',
      verification_status: 'VERIFIED',
      verified_badge: 1,
      documents_json: JSON.stringify([{ name: 'Agrément Refuge Préfectoral (Démo)', status: 'VERIFIED', expiresAt: addDaysIso(365) }]),
      rating_avg: 4.8,
      review_count: 1,
      status: 'ACTIVE',
      is_demo: 1,
      created_at: isoNow,
    },
  ];
  await db.establishments.insertMany(establishments);

  // 4. Users — STRICTLY TWO ROLES ONLY: LOCATEUR & CLIENT
  const defaultGuide = JSON.stringify({ completed: false, skipped: false, currentStep: 1, maxStepReached: 1 });
  const makeUser = (
    id: string,
    name: string,
    email: string,
    phone: string,
    role: 'LOCATEUR' | 'CLIENT',
    organization_id: string | null,
    establishment_id: string | null
  ): UserDoc => ({
    id,
    name,
    email,
    phone,
    password_hash: demoPasswordHash,
    role,
    organization_id,
    establishment_id,
    status: 'ACTIVE',
    email_verified: 1,
    verification_token: null,
    reset_token: null,
    reset_expires_at: null,
    permissions_json: '[]',
    avatar_url: '',
    language_pref: 'fr',
    guide_progress_json: defaultGuide,
    last_login_at: isoNow,
    is_demo: 1,
    created_at: isoNow,
  });

  const users: UserDoc[] = [
    makeUser('usr-loc-1', 'Henri de Valensole', 'locateur@animora.demo', '+33 4 92 00 11 22', 'LOCATEUR', 'org-valensole', 'est-valensole'),
    makeUser('usr-loc-2', 'Lucie Mercier', 'locateur2@animora.demo', '+33 4 92 00 33 44', 'LOCATEUR', 'org-ecrins', 'est-ecrins'),
    makeUser('usr-loc-3', 'Gaël Kerouac', 'locateur3@animora.demo', '+33 2 99 00 55 66', 'LOCATEUR', 'org-broceliande', 'est-broceliande'),
    makeUser('usr-loc-4', 'Claire Delmas', 'locateur4@animora.demo', '+33 4 76 00 99 00', 'LOCATEUR', 'org-vercors', 'est-vercors'),
    makeUser('usr-cli-1', 'Élodie Martin', 'client@animora.demo', '+33 6 12 34 56 01', 'CLIENT', null, null),
    makeUser('usr-cli-2', 'Thomas Lefèvre', 'client2@animora.demo', '+33 6 12 34 56 02', 'CLIENT', null, null),
  ];

  const demoClientNames = [
    'Sophie Bernard', 'Antoine Dubois', 'Chloé Moreau', 'Lucas Petit',
    'Manon Durand', 'Hugo Leroy', 'Léa Roux', 'Nathan Fournier', 'Inès Girard',
    'Gabriel Bonnet', 'Emma Dupuis', 'Louis Lambert',
  ];
  demoClientNames.forEach((name, idx) => {
    const n = idx + 3;
    const slug = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '.');
    users.push(makeUser(`usr-cli-${n}`, name, `${slug}@demo.animora`, `+33 6 12 34 56 ${String(n).padStart(2, '0')}`, 'CLIENT', null, null));
  });
  await db.users.insertMany(users);

  // 5. Animals (15)
  type AnimalSeedTuple = [
    string, string, string, string, string, string, number, string, string, string, string, string,
    string | null, number, number | null, string[], string[], { name: string; expiresAt: string }[]
  ];

  const animalsSeed: AnimalSeedTuple[] = [
    ['ani-1', 'org-valensole', 'est-valensole', 'Altan', 'Cheval', 'Lusitanien', 9, 'Hongre', 'Noble lusitanien gris pommelé formé au dressage classique et aux crêtes provençales.', 'Serein, attentif, précis avec des cavaliers respectueux', IMG_LUSITANO, 'AVAILABLE', null, 2, 82, ['Niveau galop 3+ recommandé', 'Allures douces sur sentiers pierreux'], ['Equestrian Rides', 'Horseback Trails'], [{ name: 'Passeport Équin & Vaccins 2026', expiresAt: addDaysIso(190) }]],
    ['ani-2', 'org-valensole', 'est-valensole', 'Vespéra', 'Cheval', 'Lusitanien', 7, 'Jument', 'Jument bai foncé épanouie en manège lumineux lors des séances de légèreté et travail à pied.', 'Sensible, réceptive, profondément calme en petit comité', IMG_DRESSAGE, 'AVAILABLE', null, 2, 75, ['Séance individuelle ou duo uniquement', 'Pas de groupe bruyant'], ['Equestrian Rides', 'Educational Activities'], [{ name: 'Bilan Dentaire & Ostéopathique', expiresAt: addDaysIso(120) }]],
    ['ani-3', 'org-valensole', 'est-valensole', 'Orphée', 'Cheval', 'Croisé Andalou', 11, 'Hongre', 'Compagnon de randonnée posé, habitué aux crêtes de chênes dans la brume matinale.', 'Confiant, patient, rassurant', IMG_HERO, 'RESTING', addDaysIso(2), 2, 85, ['Repos planifié de 48h au pré'], ['Horseback Trails'], [{ name: 'Carnet Sanitaire 2026', expiresAt: addDaysIso(210) }]],
    ['ani-4', 'org-valensole', 'est-valensole', 'Solstice', 'Cheval', 'Camargue', 12, 'Jument', 'Jument Camargue blanche actuellement en période de récupération tendineuse encadrée.', 'Douce, observatrice, apprécie le pansage calme', IMG_WELFARE, 'MEDICAL_HOLD', addDaysIso(10), 1, 70, ['Pas de monte avant validation de reprise', 'Marche en main douce uniquement'], ['Animal Encounters'], [{ name: 'Suivi Échographique Tendon', expiresAt: addDaysIso(30) }]],
    ['ani-5', 'org-valensole', 'est-valensole', 'Cannelle', 'Poney', 'Welsh Cob', 8, 'Jument', 'Jument alezane chaleureuse dédiée au travail à pied et à l’éthologie familiale.', 'Affectueuse, stable, idéale pour l’apprentissage encadré', IMG_PONY, 'AVAILABLE', null, 2, 58, ['Tenue en main ou travail à pied supervisé'], ['Pony Discovery', 'Educational Activities'], [{ name: 'Registre Vaccinal 2026', expiresAt: addDaysIso(160) }]],
    ['ani-6', 'org-ecrins', 'est-ecrins', 'Nube', 'Alpaga', 'Huacaya', 5, 'Femelle', 'Matriarche à toison crème qui donne un rythme paisible aux promenades d’alpage.', 'Curieuse, posée, apprécie une distance calme', IMG_ALPACA, 'AVAILABLE', null, 2, null, ['Jamais monté', 'Absence de chiens et mouvements brusques'], ['Alpaca Encounters', 'Educational Activities'], [{ name: 'Tonte & Suivi Parasitaire 2026', expiresAt: addDaysIso(140) }]],
    ['ani-7', 'org-ecrins', 'est-ecrins', 'Safran', 'Alpaga', 'Huacaya', 4, 'Mâle', 'Huacaya doré très friand des sorties matinales parmi les fleurs alpines.', 'Vif mais doux, réceptif aux voix calmes', IMG_PASTURE, 'AVAILABLE', null, 2, null, ['Marche en longe souple sans tension'], ['Alpaca Encounters'], [{ name: 'Bilan Troupeau Annuel', expiresAt: addDaysIso(200) }]],
    ['ani-8', 'org-ecrins', 'est-ecrins', 'Mistral', 'Alpaga', 'Suri', 6, 'Mâle', 'Alpaga Suri à longue toison soyeuse, parfait compagnon des séances de dessin botanique.', 'Digne, silencieux, observateur', IMG_ALPACA, 'AVAILABLE', null, 2, null, ['Maximum 6 participants par groupe'], ['Alpaca Encounters', 'Supervised Animal Events'], [{ name: 'Suivi Sanitaire 2026', expiresAt: addDaysIso(185) }]],
    ['ani-9', 'org-ecrins', 'est-ecrins', 'Lune', 'Alpaga', 'Huacaya', 3, 'Femelle', 'Jeune femelle argentée participant uniquement aux observations calmes au pâturage.', 'Timide, douce, observe depuis le troupeau', IMG_ALPACA, 'RESTRICTED', null, 1, null, ['Observation calme sans longe individuelle'], ['Educational Activities'], [{ name: 'Bilan Croissance Jeune Camélidé', expiresAt: addDaysIso(90) }]],
    ['ani-10', 'org-broceliande', 'est-broceliande', 'Galet', 'Poney', 'Poney Appaloosa', 10, 'Hongre', 'Poney tacheté forestier qui ravit les jeunes explorateurs le long des murets de mousse.', 'Patient, regard doux, très régulier', IMG_PONY, 'AVAILABLE', null, 2, 48, ['Enfants 4 à 12 ans avec adulte', 'Casque obligatoire'], ['Pony Discovery', 'Supervised Animal Events'], [{ name: 'Passeport Poney 2026', expiresAt: addDaysIso(220) }]],
    ['ani-11', 'org-broceliande', 'est-broceliande', 'Bruyère', 'Poney', 'Connemara', 9, 'Jument', 'Élégante jument Connemara grise pour jeunes cavaliers autonomes et travail en forêt.', 'Équilibrée, intelligente, adore le brossage doux', IMG_PONY, 'AVAILABLE', null, 2, 62, ['Dès 8 ans pour balade forestière encadrée'], ['Pony Discovery', 'Horseback Trails'], [{ name: 'Certificat Vaccinal Annuel', expiresAt: addDaysIso(170) }]],
    ['ani-12', 'org-broceliande', 'est-broceliande', 'Merlin', 'Poney', 'Shetland', 14, 'Hongre', 'Doyen Shetland émérite qui initie les plus jeunes à l’écoute et au respect animal.', 'Stoïque, patient, gourmand de carottes', IMG_PONY, 'AVAILABLE', null, 2, 32, ['Balade en main 30 min max'], ['Pony Discovery', 'Educational Activities'], [{ name: 'Suivi Poney Senior', expiresAt: addDaysIso(100) }]],
    ['ani-13', 'org-broceliande', 'est-sologne', 'Ambroise', 'Âne', 'Baudet du Poitou', 8, 'Hongre', 'Ambassadeur rustique à longs poils d’une race patrimoniale française emblématique.', 'Calme, sociable, très affectueux', IMG_DONKEY, 'AVAILABLE', null, 2, null, ['Compagnonnage à pied et pansage uniquement (non monté)'], ['Pedagogical Farms', 'Animal Encounters'], [{ name: 'Registre Race Patrimoniale', expiresAt: addDaysIso(260) }]],
    ['ani-14', 'org-broceliande', 'est-sologne', 'Noisette', 'Chèvre', 'Alpine Chamoisée', 4, 'Femelle', 'Chèvre curieuse guidant les familles à travers les haies et vergers biodiverses.', 'Enjouée, douce, nourrissage encadré', IMG_FARM, 'AVAILABLE', null, 3, null, ['Lavage des mains avant et après contact'], ['Pedagogical Farms', 'Educational Activities'], [{ name: 'Test Sanitaire Troupeau 2026', expiresAt: addDaysIso(190) }]],
    ['ani-15', 'org-broceliande', 'est-sologne', 'Zéphyr', 'Cheval', 'Cob Normand', 11, 'Hongre', 'Cheval de trait apaisé démontrant l’agroforesterie douce sans moteur.', 'Ancré, serein, force tranquille', IMG_FARM, 'AVAILABLE', null, 2, 90, ['Démonstration à pied uniquement'], ['Pedagogical Farms', 'Supervised Animal Events'], [{ name: 'Passeport Trait Équin', expiresAt: addDaysIso(230) }]],
  ];

  const animalDocs: AnimalDoc[] = animalsSeed.map((a) => ({
    id: a[0],
    organization_id: a[1],
    establishment_id: a[2],
    name: a[3],
    species: a[4],
    breed: a[5],
    age_years: a[6],
    gender: a[7],
    bio: a[8],
    temperament: a[9],
    photo_url: a[10],
    gallery_json: '[]',
    welfare_status: a[11],
    rest_until: a[12],
    max_daily_sessions: a[13],
    max_rider_weight_kg: a[14],
    restrictions_json: JSON.stringify(a[15]),
    allowed_activities_json: JSON.stringify(a[16]),
    documents_json: JSON.stringify(a[17]),
    archived: 0,
    is_demo: 1,
    created_at: isoNow,
  }));
  await db.animals.insertMany(animalDocs);

  // 6. 12 Curated Experiences
  type ExpSeedTuple = [
    string, string, string, string, string, string, string, string, string,
    number, number, number, number, string, string, string, string,
    string, string[], string[], { q: string; a: string }[],
    number, number, number
  ];

  const experiencesSeed: ExpSeedTuple[] = [
    ['exp-1', 'org-valensole', 'est-valensole', 'Randonnée Crépusculaire des Crêtes en Lusitanien', 'randonnee-crepusculaire-lusitanien', 'Horseback Trails', 'Cheval', 'Sortie guidée de deux heures sur les crêtes de chênes blancs de Valensole à dos de chevaux lusitaniens.', 'Parcourez les sentiers calcaires baignés de lumière dorée aux côtés d’un guide diplômé. Avant de monter, consacrez vingt minutes paisibles au pansage et à l’écoute de votre partenaire équin.', 120, 14500, 4, 14, 'Guide Équestre Diplômé (ratio 1:2)', 'Casque normé EN1384 fourni et obligatoire. Chaussures fermées à petit talon requises. Poids maximum : 82 kg.', 'À l’aise au pas et au trot enlevé en extérieur. Attitude calme requise.', 'Altan et Orphée alternent un jour sur deux avec 48h de repos obligatoire au pré.', IMG_HERO, [IMG_HERO, IMG_LUSITANO, IMG_DRESSAGE], ['ani-1'], [{ q: 'Quel niveau équestre est demandé ?', a: 'Être à l’aise aux trois allures ou au pas/trot en extérieur.' }, { q: 'Les casques sont-ils fournis ?', a: 'Oui, casques désinfectés disponibles dans toutes les tailles.' }], 1, 4.9, 2],
    ['exp-2', 'org-valensole', 'est-valensole', 'Immersion Dressage Classique & Légèreté', 'immersion-dressage-classique', 'Equestrian Rides', 'Cheval', 'Séance privée en manège boisé dédiée à l’écoute corporelle, au souffle et aux aides subtiles.', 'Entrez dans notre manège lumineux en bois pour une rencontre intime avec l’équitation de légèreté franco-portugaise. Découvrez comment la posture et la respiration guident un lusitanien sans contrainte.', 90, 16500, 2, 12, 'Maître-Écuyer en Dressage (1:1 ou 1:2)', 'Casque fourni. Bottes ou boots d’équitation requises. Poids maximum 75 kg.', 'Ouvert aux débutants attentifs comme aux cavaliers confirmés.', 'Vespéra n’effectue strictement qu’une séance le matin et une en fin d’après-midi.', IMG_DRESSAGE, [IMG_DRESSAGE, IMG_LUSITANO, IMG_WELFARE], ['ani-2'], [{ q: 'Faut-il déjà savoir monter ?', a: 'Non, la séance s’adapte dès le travail à pied selon votre niveau.' }], 1, 5.0, 1],
    ['exp-3', 'org-ecrins', 'est-ecrins', 'Marche d’Aube avec nos Alpagas en Alpage', 'marche-aube-alpagas-ecrins', 'Alpaca Encounters', 'Alpaga', 'Promenade matinale apaisée aux côtés de Nube et Safran face aux sommets des Écrins.', 'Marchez au rythme tranquille de nos alpagas Huacaya à travers les prairies sauvages d’altitude. Découvrez le pastoralisme de montagne, la lecture des postures et le travail artisanal de la fibre.', 90, 6800, 6, 6, 'Accompagnateur Pastoral (ratio 1:3)', 'Chaussures de randonnée fermées requises. Chiens et enceintes sonores interdits.', 'Enfants de moins de 12 ans accompagnés d’un adulte. Rythme pédestre doux.', 'Les alpagas évoluent en longe souple sans pression et ne sont jamais chargés.', IMG_PASTURE, [IMG_PASTURE, IMG_ALPACA, IMG_WELFARE], ['ani-6', 'ani-7'], [{ q: 'Peut-on caresser les alpagas ?', a: 'Oui, dans le respect de leurs signaux de proximité expliqués par le guide.' }], 1, 4.9, 2],
    ['exp-4', 'org-broceliande', 'est-broceliande', 'Découverte des Poneys en Forêt de Brocéliande', 'decouverte-poneys-broceliande', 'Pony Discovery', 'Poney', 'Promenade forestière douce et rituel de pansage conçus pour les enfants et leurs parents.', 'Sous la canopée moussue de Brocéliande, les enfants rencontrent Galet et Merlin à hauteur d’yeux. Après un brossage attentif, les familles cheminent le long des sentiers boisés.', 75, 5400, 6, 4, 'Éducateur Poney Diplômé & Parent accompagnant', 'Casque fourni pour toute partie montée. Chaussures fermées obligatoires.', 'Conçu pour les enfants de 4 à 12 ans accompagnés d’un parent.', 'Boucles ombragées de 25 minutes pour préserver la détente des poneys.', IMG_PONY, [IMG_PONY, IMG_HERO], ['ani-10', 'ani-12'], [{ q: 'Les parents marchent-ils à côté ?', a: 'Oui, un adulte accompagne chaque enfant sur le sentier.' }], 1, 4.9, 1],
    ['exp-5', 'org-broceliande', 'est-sologne', 'Matinée Ferme Patrimoniale & Vergers de Sologne', 'matinee-ferme-sologne', 'Pedagogical Farms', 'Chèvre', 'Visite pédagogique à la rencontre des ânes du Poitou, chèvres alpines et chevaux de trait.', 'Explorez notre ferme de pierre et de cèdre en Sologne. Participez à la préparation matinale du foin, observez le rôle des races locales au verger et dégustez une tisane de plantes du jardin.', 120, 4200, 10, 3, '2 Éducateurs Ferme Pédagogique', 'Points de lavage des mains avant et après contact. Chaussures fermées d’extérieur.', 'Accessible aux familles, seniors et petits groupes scolaires.', 'Les animaux conservent un accès permanent à leurs abris calmes.', IMG_FARM, [IMG_FARM, IMG_DONKEY, IMG_PONY], ['ani-13', 'ani-14'], [{ q: 'Le domaine est-il accessible en poussette ?', a: 'Oui, nos allées gravillonnées acceptent les poussettes tout-chemin.' }], 1, 4.7, 1],
    ['exp-6', 'org-valensole', 'est-valensole', 'Atelier Éthologie Équine & Soins du Sanctuaire', 'atelier-ethologie-equine', 'Educational Activities', 'Cheval', 'Immersion sans monte aux côtés de l’équipe soignante autour du bien-être et des signaux équins.', 'Comprenez comment un sanctuaire responsable évalue la nutrition, l’aplomb des sabots, l’adaptation du matériel et l’apaisement émotionnel des chevaux.', 90, 7500, 8, 10, 'Responsable Écurie & Intervenant Éthologue', 'Chaussures fermées robustes obligatoires. Voix posées dans les écuries.', 'Atelier éducatif non monté ouvert à tous les curieux dès 10 ans.', 'Rencontres avec les chevaux uniquement lorsqu’ils choisissent volontairement le contact.', IMG_WELFARE, [IMG_WELFARE, IMG_LUSITANO], ['ani-5'], [{ q: 'Monte-t-on à cheval durant cet atelier ?', a: 'Non, il s’agit d’une immersion dédiée à la compréhension et aux soins.' }], 0, 4.8, 0],
    ['exp-7', 'org-ecrins', 'est-ecrins', 'Carnet Botanique & Aquarelle près des Alpagas', 'aquarelle-botanique-alpagas', 'Supervised Animal Events', 'Alpaga', 'Séance contemplative d’aquarelle de montagne tandis que le troupeau d’alpagas pâture librement.', 'Accordez-vous deux heures de calme créatif face aux cimes des Écrins. Carnets en coton et pigments minéraux fournis.', 120, 8500, 6, 12, 'Illustratrice Botanique & Garde Pastoral', 'Chapeau et coupe-vent conseillés à 1 350 m d’altitude.', 'Aucun prérequis en dessin ; silence respectueux autour du troupeau.', 'Photographie au flash interdite ; 4 hectares de prairie ouverts.', IMG_ALPACA, [IMG_ALPACA, IMG_PASTURE], ['ani-8', 'ani-9'], [{ q: 'Le matériel est-il inclus ?', a: 'Oui, papiers, pinceaux et aquarelles sont fournis sur place.' }], 0, 4.9, 0],
    ['exp-8', 'org-broceliande', 'est-broceliande', 'Parcours Forestier en Connemara pour Jeunes Cavaliers', 'parcours-connemara-jeunes', 'Horseback Trails', 'Poney', 'Sortie boisée encadrée sur poneys Connemara pour jeunes cavaliers autonomes.', 'Une boucle sereine de 90 minutes à travers les clairières de fougères de Paimpont, axée sur la légèreté des mains et l’écoute de la faune.', 90, 7900, 4, 8, 'Moniteur BPJEPS Équitation', 'Casque et gilet de protection fournis. Poids max 62 kg.', 'De 8 à 16 ans à l’aise au pas et au petit trot.', 'Bruyère alterne séances matinales et repos complet l’après-midi.', IMG_PONY, [IMG_PONY, IMG_HERO], ['ani-11'], [{ q: 'Quelles chaussures prévoir ?', a: 'Bottes d’équitation ou chaussures fermées à petit talon.' }], 0, 4.8, 0],
    ['exp-9', 'org-broceliande', 'est-sologne', 'Balade avec Ambroise, Baudet du Poitou', 'balade-baudet-du-poitou', 'Animal Encounters', 'Âne', 'Promenade bocagère au pas lent en compagnie d’Ambroise, notre grand âne patrimonial du Poitou.', 'Découvrez la sauvegarde d’une race française historique en arpentant les haies fleuries et vergers anciens de Sologne.', 90, 4900, 6, 5, 'Guide Naturaliste du Sanctuaire', 'Chaussures fermées obligatoires. Animaux de compagnie non admis.', 'Parfait pour les familles en quête d’une rencontre apaisée à pied.', 'Nos ânes marchent exclusivement sans charge ni monte.', IMG_DONKEY, [IMG_DONKEY, IMG_FARM], ['ani-13'], [{ q: 'Les enfants peuvent-ils monter sur l’âne ?', a: 'Non, notre charte réserve nos ânes du Poitou au compagnonnage à pied.' }], 0, 4.9, 0],
    ['exp-10', 'org-valensole', 'est-valensole', 'Retraite Équestre Privée à l’Aurore', 'retraite-equestre-aurore', 'Equestrian Rides', 'Cheval', 'Séance privée de trois heures alliant alignement en manège et sortie matinale dans la brume.', 'Pensée pour les cavaliers exigeants en quête de silence. Commencez à l’aube au manège en bois avant de rejoindre les crêtes parfumées.', 180, 26000, 2, 16, 'Maître-Écuyer Senior (Privé)', 'Casque obligatoire. Cavaliers confirmés (Galop 4+ ou équivalent).', 'Strictement limité à 2 cavaliers pour une concentration optimale.', 'Les chevaux bénéficient d’une journée entière au pré après cette sortie.', IMG_LUSITANO, [IMG_LUSITANO, IMG_HERO, IMG_DRESSAGE], ['ani-1', 'ani-2'], [{ q: 'Peut-on adapter l’allure ?', a: 'Oui, chaque séquence est réglée sur le confort du couple cheval-cavalier.' }], 0, 5.0, 0],
    ['exp-11', 'org-vercors', 'est-vercors', 'Observation d’Altitude & Refuge du Vercors', 'observation-altitude-vercors', 'Animal Encounters', 'Âne', 'Rencontre contemplative et marche naturaliste sur les hauts plateaux en compagnie d’ânes recueillis.', 'Accompagnez nos soigneurs lors d’une sortie silencieuse sur les pelouses calcaires du Vercors et découvrez l’histoire de chaque animal protégé.', 105, 5800, 6, 6, 'Éducateur Refuge Vercors', 'Chaussures de montagne et coupe-vent indispensables.', 'Expérience à pied non montée, accessible dès 6 ans.', 'Temps libres d’observation sans contact imposé.', IMG_PASTURE, [IMG_PASTURE, IMG_WELFARE, IMG_DONKEY], ['ani-13'], [{ q: 'Convient-elle aux enfants ?', a: 'Oui, dès 6 ans avec un parent accompagnant.' }], 0, 4.8, 1],
    ['exp-12', 'org-ecrins', 'est-ecrins', 'Veillée Pastorale Privée au Crépuscule', 'veillee-pastorale-crepuscule', 'Supervised Animal Events', 'Alpaga', 'Rencontre privée en fin de journée au chalet d’alpage avec tisanes alpines et observation du troupeau.', 'Partagez un moment suspendu en famille ou en petit cercle tandis que les brumes s’installent sur la vallée de Vallouise.', 105, 19500, 6, 8, '2 Hôtes Pastoraux', 'Vêtements chauds de montagne recommandés. Ambiance acoustique calme.', 'Privatisation jusqu’à 6 participants.', 'Clôture impérative avant la tombée de la nuit pour respecter le sommeil du troupeau.', IMG_ALPACA, [IMG_ALPACA, IMG_PASTURE], ['ani-6', 'ani-8'], [{ q: 'La séance est-elle privatisée ?', a: 'Oui, l’enclos d’observation vous est entièrement réservé.' }], 0, 4.9, 0],
  ];

  const expDocs: ExperienceDoc[] = experiencesSeed.map((e) => ({
    id: e[0],
    organization_id: e[1],
    establishment_id: e[2],
    title: e[3],
    slug: e[4],
    category: e[5],
    species: e[6],
    short_summary: e[7],
    description: e[8],
    duration_minutes: e[9],
    price_cents: e[10],
    currency: 'EUR',
    max_participants: e[11],
    min_age: e[12],
    supervision_level: e[13],
    safety_requirements: e[14],
    participation_conditions: e[15],
    welfare_notes: e[16],
    cover_url: e[17],
    gallery_json: JSON.stringify(e[18]),
    animal_ids_json: JSON.stringify(e[19]),
    faq_json: JSON.stringify(e[20]),
    status: 'PUBLISHED',
    featured: e[21],
    rating_avg: e[22],
    review_count: e[23],
    is_demo: 1,
    created_at: isoNow,
  }));
  await db.experiences.insertMany(expDocs);

  // 7. 21 days of Availabilities
  const availDocs: AvailabilityDoc[] = [];
  const slotMap = new Map<string, AvailabilityDoc>();
  const slots = ['09:30', '14:30'];
  for (const e of experiencesSeed) {
    const expId = e[0];
    const orgId = e[1];
    const cap = e[11];
    for (let d = 0; d < 21; d++) {
      const dateIso = addDaysIso(d);
      for (const slot of slots) {
        const av: AvailabilityDoc = {
          id: `av-${expId}-${dateIso}-${slot}`,
          experience_id: expId,
          organization_id: orgId,
          date_iso: dateIso,
          slot_time: slot,
          capacity: cap,
          booked_count: 0,
          blocked_reason: null,
        };
        availDocs.push(av);
        slotMap.set(`${expId}|${dateIso}|${slot}`, av);
      }
    }
  }

  // 8. 10 Bookings across statuses (Stripe kept locked — direct sanctuary hold/settlement)
  type BookingSeedTuple = [
    string, string, string, string, string, string, string, string, number,
    { name: string; age: number }[], string[], number, number, number,
    string, string, string, string | null, string, string | null
  ];

  const bookingsSeed: BookingSeedTuple[] = [
    ['bkg-1', 'ANM-2026-1001', 'org-valensole', 'est-valensole', 'exp-1', 'usr-cli-1', addDaysIso(-10), '09:30', 2, [{ name: 'Élodie Martin', age: 31 }, { name: 'Thomas Lefèvre', age: 33 }], ['ani-1'], 14500, 29000, 2900, 'COMPLETED', 'PAID', 'DIRECT_SANCTUARY', null, 'Célébration d’anniversaire, merci !', null],
    ['bkg-2', 'ANM-2026-1002', 'org-valensole', 'est-valensole', 'exp-2', 'usr-cli-2', addDaysIso(-6), '14:30', 1, [{ name: 'Thomas Lefèvre', age: 33 }], ['ani-2'], 16500, 16500, 1650, 'COMPLETED', 'PAID', 'DIRECT_SANCTUARY', null, 'Travail sur l’assiette et le souffle.', null],
    ['bkg-3', 'ANM-2026-1003', 'org-ecrins', 'est-ecrins', 'exp-3', 'usr-cli-1', addDaysIso(-4), '09:30', 2, [{ name: 'Élodie Martin', age: 31 }, { name: 'Sophie Bernard', age: 29 }], ['ani-6', 'ani-7'], 6800, 13600, 1632, 'COMPLETED', 'PAID', 'DIRECT_SANCTUARY', null, '', null],
    ['bkg-4', 'ANM-2026-1004', 'org-broceliande', 'est-broceliande', 'exp-4', 'usr-cli-3', addDaysIso(-3), '14:30', 2, [{ name: 'Sophie Bernard', age: 36 }, { name: 'Lucas Bernard', age: 7 }], ['ani-10'], 5400, 10800, 864, 'COMPLETED', 'PAID', 'DIRECT_SANCTUARY', null, 'Première rencontre poney pour Lucas.', null],
    ['bkg-5', 'ANM-2026-1005', 'org-broceliande', 'est-sologne', 'exp-5', 'usr-cli-4', addDaysIso(-2), '09:30', 3, [{ name: 'Antoine Dubois', age: 40 }, { name: 'Chloé Dubois', age: 38 }, { name: 'Léa Dubois', age: 9 }], ['ani-13', 'ani-14'], 4200, 12600, 1008, 'COMPLETED', 'PAID', 'DIRECT_SANCTUARY', null, '', null],
    ['bkg-6', 'ANM-2026-1006', 'org-valensole', 'est-valensole', 'exp-1', 'usr-cli-1', addDaysIso(2), '09:30', 2, [{ name: 'Élodie Martin', age: 31 }, { name: 'Chloé Moreau', age: 30 }], ['ani-1'], 14500, 29000, 2900, 'CONFIRMED', 'PAID', 'DIRECT_SANCTUARY', null, 'Hâte de découvrir les crêtes de Valensole.', null],
    ['bkg-7', 'ANM-2026-1007', 'org-valensole', 'est-valensole', 'exp-2', 'usr-cli-5', addDaysIso(3), '14:30', 1, [{ name: 'Lucas Petit', age: 28 }], ['ani-2'], 16500, 16500, 1650, 'PENDING', 'UNPAID', 'STRIPE_LOCKED', new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), 'Première séance de dressage classique.', null],
    ['bkg-8', 'ANM-2026-1008', 'org-ecrins', 'est-ecrins', 'exp-3', 'usr-cli-6', addDaysIso(4), '09:30', 3, [{ name: 'Manon Durand', age: 27 }, { name: 'Hugo Leroy', age: 29 }, { name: 'Léa Roux', age: 26 }], ['ani-6', 'ani-7'], 6800, 20400, 2448, 'CONFIRMED', 'PAID', 'DIRECT_SANCTUARY', null, '', null],
    ['bkg-9', 'ANM-2026-1009', 'org-vercors', 'est-vercors', 'exp-11', 'usr-cli-7', addDaysIso(5), '14:30', 2, [{ name: 'Nathan Fournier', age: 34 }, { name: 'Inès Girard', age: 32 }], ['ani-13'], 5800, 11600, 1392, 'CONFIRMED', 'PAID', 'DIRECT_SANCTUARY', null, 'Sortie naturaliste sur le plateau.', null],
    ['bkg-10', 'ANM-2026-1010', 'org-broceliande', 'est-broceliande', 'exp-8', 'usr-cli-11', addDaysIso(1), '09:30', 1, [{ name: 'Emma Dupuis', age: 11 }], ['ani-11'], 7900, 7900, 632, 'CANCELLED', 'REFUNDED', 'DIRECT_SANCTUARY', null, 'Modification d’itinéraire familial.', 'Annulation dans les délais (> 48h)'],
  ];

  const bookingDocs: BookingDoc[] = [];
  const paymentDocs: PaymentDoc[] = [];

  for (const b of bookingsSeed) {
    bookingDocs.push({
      id: b[0],
      reference_code: b[1],
      organization_id: b[2],
      establishment_id: b[3],
      experience_id: b[4],
      customer_id: b[5],
      date_iso: b[6],
      slot_time: b[7],
      participants_count: b[8],
      participants_json: JSON.stringify(b[9]),
      animal_ids_json: JSON.stringify(b[10]),
      unit_price_cents: b[11],
      total_cents: b[12],
      commission_cents: b[13],
      status: b[14],
      payment_status: b[15],
      payment_mode: b[16],
      hold_expires_at: b[17],
      accepted_welfare_terms: 1,
      customer_notes: b[18],
      rejection_reason: b[19],
      created_at: isoNow,
      updated_at: isoNow,
    });

    if (b[15] === 'PAID' || b[15] === 'REFUNDED') {
      const amt = b[12];
      const comm = b[13];
      paymentDocs.push({
        id: `pay-${b[0]}`,
        booking_id: b[0],
        organization_id: b[2],
        customer_id: b[5],
        amount_cents: amt,
        commission_cents: comm,
        net_cents: amt - comm,
        currency: 'EUR',
        provider: 'DIRECT_SANCTUARY',
        provider_session_id: `dir_demo_${b[0]}`,
        status: b[15] === 'REFUNDED' ? 'REFUNDED' : 'SUCCEEDED',
        refunded_cents: b[15] === 'REFUNDED' ? amt : 0,
        created_at: isoNow,
      });
    }

    if (['CONFIRMED', 'PAID', 'PENDING'].includes(b[14])) {
      const av = slotMap.get(`${b[4]}|${b[6]}|${b[7]}`);
      if (av) {
        av.booked_count += b[8];
      }
    }
  }

  await db.availabilities.insertMany(availDocs);
  await db.bookings.insertMany(bookingDocs);
  await db.payments.insertMany(paymentDocs);

  // 9. 5 Verified Reviews
  const reviewDocs: ReviewDoc[] = [
    { id: 'rev-1', booking_id: 'bkg-1', experience_id: 'exp-1', establishment_id: 'est-valensole', customer_id: 'usr-cli-1', rating: 5, title: 'Une sérénité rare sur les crêtes', comment: 'Prendre vingt minutes calmes pour panser Altan avant de partir transforme toute la sortie en un véritable dialogue plutôt qu’une simple promenade.', verified: 1, created_at: isoNow },
    { id: 'rev-2', booking_id: 'bkg-2', experience_id: 'exp-2', establishment_id: 'est-valensole', customer_id: 'usr-cli-2', rating: 5, title: 'Équitation d’une grande finesse', comment: 'Le manège baigné de lumière matinale et l’écoute constante du confort de Vespéra rendent cette séance inoubliable.', verified: 1, created_at: isoNow },
    { id: 'rev-3', booking_id: 'bkg-3', experience_id: 'exp-3', establishment_id: 'est-ecrins', customer_id: 'usr-cli-1', rating: 5, title: 'Calme pastoral absolu', comment: 'Marcher au pas de Nube face aux Écrins au lever du jour procure une paix rare. Le tout petit groupe change tout.', verified: 1, created_at: isoNow },
    { id: 'rev-4', booking_id: 'bkg-4', experience_id: 'exp-4', establishment_id: 'est-broceliande', customer_id: 'usr-cli-3', rating: 5, title: 'Première rencontre idéale pour notre fils', comment: 'Aucune précipitation, casque ajusté avec soin et une patience remarquable de Galet sous les grands chênes.', verified: 1, created_at: isoNow },
    { id: 'rev-5', booking_id: 'bkg-5', experience_id: 'exp-5', establishment_id: 'est-sologne', customer_id: 'usr-cli-4', rating: 5, title: 'Une ferme authentique et généreuse', comment: 'Équipe passionnée, vergers préservés et moment inoubliable auprès d’Ambroise le Baudet du Poitou.', verified: 1, created_at: isoNow },
  ];
  await db.reviews.insertMany(reviewDocs);

  // 10. Favorites, Messages & Notifications
  const favDocs: FavoriteDoc[] = [
    { id: 'fav-usr-cli-1-exp-1', user_id: 'usr-cli-1', experience_id: 'exp-1', created_at: isoNow },
    { id: 'fav-usr-cli-1-exp-3', user_id: 'usr-cli-1', experience_id: 'exp-3', created_at: isoNow },
  ];
  await db.favorites.insertMany(favDocs);

  const msgDocs: MessageDoc[] = [
    {
      id: 'msg-1',
      booking_id: 'bkg-6',
      organization_id: 'org-valensole',
      sender_id: 'usr-cli-1',
      recipient_id: 'usr-loc-1',
      body: 'Bonjour Henri, faut-il apporter nos propres bottes pour la randonnée de Valensole ?',
      created_at: isoNow,
    },
    {
      id: 'msg-2',
      booking_id: 'bkg-6',
      organization_id: 'org-valensole',
      sender_id: 'usr-loc-1',
      recipient_id: 'usr-cli-1',
      body: 'Bonjour Élodie ! Nous prêtons des bottes et casques désinfectés du 35 au 44 si vous n’en avez pas.',
      created_at: isoNow,
    },
  ];
  await db.messages.insertMany(msgDocs);

  const notifDocs: NotificationDoc[] = [
    { id: 'ntf-1', user_id: 'usr-cli-1', organization_id: null, target_role: null, category: 'BOOKING', title: 'Réservation confirmée · ANM-2026-1006', message: 'Votre Randonnée Crépusculaire au Domaine de Valensole est confirmée.', link: '/dashboard/bookings/bkg-6', is_read: 0, created_at: isoNow },
    { id: 'ntf-2', user_id: null, organization_id: 'org-valensole', target_role: 'LOCATEUR', category: 'BOOKING', title: 'Nouvelle demande en attente · ANM-2026-1007', message: 'Lucas Petit attend confirmation pour Immersion Dressage Classique.', link: '/dashboard/bookings/bkg-7', is_read: 0, created_at: isoNow },
    { id: 'ntf-3', user_id: null, organization_id: 'org-ecrins', target_role: 'LOCATEUR', category: 'BOOKING', title: 'Réservation confirmée · ANM-2026-1008', message: '3 participants confirmés pour Marche d’Aube avec nos Alpagas.', link: '/dashboard/bookings', is_read: 0, created_at: isoNow },
  ];
  await db.notifications.insertMany(notifDocs);

  const auditDocs: AuditLogDoc[] = [
    { id: 'aud-1', actor_id: 'usr-loc-1', actor_role: 'LOCATEUR', organization_id: 'org-valensole', action: 'BOOKING_CONFIRMED', target_type: 'BOOKING', target_id: 'bkg-6', details_json: JSON.stringify({ referenceCode: 'ANM-2026-1006' }), created_at: isoNow },
    { id: 'aud-2', actor_id: 'usr-loc-1', actor_role: 'LOCATEUR', organization_id: 'org-valensole', action: 'ANIMAL_MEDICAL_HOLD', target_type: 'ANIMAL', target_id: 'ani-4', details_json: JSON.stringify({ reason: 'Récupération tendineuse encadrée' }), created_at: isoNow },
  ];
  await db.audit_logs.insertMany(auditDocs);
}
