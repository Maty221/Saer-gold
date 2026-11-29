import {
  catalogueCategories,
  catalogueImages,
  catalogueProductSlots,
  catalogueProducts,
  catalogueText,
} from '../catalogue';
import { contactConfig } from '../content';

/**
 * Indicateurs de la console, dérivés de la configuration réelle de la
 * vitrine (catalogue + coordonnées). Aucune valeur n'est inventée : un
 * emplacement photographique vide reste compté comme vide.
 */

const providedImages = [
  ...Object.values(catalogueImages),
  ...catalogueCategories.map((category) => category.image),
  ...catalogueProducts.map((product) => product.image),
].filter((path): path is string => Boolean(path && path.trim()));

const imageSlots =
  Object.keys(catalogueImages).length +
  catalogueCategories.length +
  catalogueProducts.length;

export const catalogueSummary = {
  collections: catalogueCategories.length,
  products: catalogueProducts.length,
  reservedSlots: catalogueProductSlots.length,
  photographs: providedImages.length,
  photographSlots: imageSlots,
};

export const contactSummary = {
  phones: contactConfig.phones.length,
  socials: contactConfig.socials.length,
  whatsappConfigured: Boolean(contactConfig.whatsappNumber.trim()),
  channels:
    contactConfig.phones.length +
    contactConfig.socials.length +
    (contactConfig.whatsappNumber.trim() ? 1 : 0),
};

export const slotsByCollection = catalogueCategories.map((category) => ({
  id: category.id,
  name: catalogueText(category.name, 'FR'),
  count: catalogueProductSlots.filter((slot) => slot.category === category.id).length,
}));

export type ReadinessItem = {
  id: string;
  label: string;
  detail: string;
  done: boolean;
};

export const readinessItems: ReadinessItem[] = [
  {
    id: 'address',
    label: 'Adresse de la maison',
    detail: contactConfig.address || 'Adresse à renseigner',
    done: Boolean(contactConfig.address.trim()),
  },
  {
    id: 'phones',
    label: 'Lignes téléphoniques',
    detail: `${contactConfig.phones.length} numéro(s) publié(s)`,
    done: contactConfig.phones.length > 0,
  },
  {
    id: 'socials',
    label: 'Réseaux sociaux',
    detail: `${contactConfig.socials.length} compte(s) relié(s)`,
    done: contactConfig.socials.length > 0,
  },
  {
    id: 'whatsapp',
    label: 'Commande WhatsApp',
    detail: contactConfig.whatsappNumber
      ? 'Numéro officiel configuré'
      : 'Numéro officiel non renseigné',
    done: Boolean(contactConfig.whatsappNumber.trim()),
  },
  {
    id: 'photographs',
    label: 'Photographies officielles',
    detail: `${providedImages.length} sur ${imageSlots} emplacements pourvus`,
    done: providedImages.length > 0,
  },
  {
    id: 'products',
    label: 'Fiches créations',
    detail: catalogueProducts.length
      ? `${catalogueProducts.length} création(s) publiée(s)`
      : 'Aucune création publiée',
    done: catalogueProducts.length > 0,
  },
];

export const readinessProgress = Math.round(
  (readinessItems.filter((item) => item.done).length / readinessItems.length) * 100,
);
