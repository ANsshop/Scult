import { redirect } from "next/navigation";
import { lp } from "@/lib/i18n/server";
/** Le panier est un tiroir ; l'URL existe pour les liens externes et renvoie à la commande, dans la langue de la page. */
export default function PanierPage() { redirect(lp("/checkout")); }
