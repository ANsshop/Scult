import { redirect } from "next/navigation";
/** Le panier est un tiroir ; l'adresse existe pour les liens externes et renvoie à la commande. */
export default function CartPage() { redirect("/en/checkout"); }
