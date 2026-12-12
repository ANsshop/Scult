import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { hasDb } from "@/lib/db";
import { optoutTokenValid } from "@/lib/notify/campaign";
import { optOutAction } from "./actions";

export const metadata: Metadata = { title: "Désinscription", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/**
 * La désinscription, depuis le lien en bas de nos e-mails. Le lien porte l'adresse et sa signature : il ne
 * désinscrit que cette adresse-là. La page demande une confirmation — certaines messageries ouvrent les liens
 * toutes seules pour les vérifier, et désinscriraient sans qu'on l'ait voulu.
 */
export default async function Page({ searchParams }: { searchParams: Promise<{ e?: string; t?: string; c?: string; fait?: string }> }) {
  const sp = await searchParams;
  const email = (sp.e ?? "").trim().toLowerCase();
  const valid = hasDb() && Boolean(email) && optoutTokenValid(email, sp.t ?? "");
  return (
    <>
      <Header />
      <main>
        <Container className="max-w-xl py-20 md:py-28">
          <p className="label text-discret">E-mails</p>
          {sp.fait === "1" ? (
            <>
              <h1 className="display mt-4 text-[clamp(2rem,5vw,3.25rem)]">C&apos;est fait.</h1>
              <p className="mt-6 leading-relaxed text-doux">Tu ne recevras plus d&apos;e-mails de notre part, et ton adresse est retirée de la liste d&apos;attente. Les e-mails liés à une commande (confirmation, expédition) continuent d&apos;arriver : ils font partie de l&apos;achat.</p>
              <Link href="/" className="label mt-8 inline-block underline decoration-rose decoration-2 underline-offset-[6px] hover:text-rose">Retour au site</Link>
            </>
          ) : valid ? (
            <>
              <h1 className="display mt-4 text-[clamp(2rem,5vw,3.25rem)]">Ne plus recevoir nos e-mails ?</h1>
              <p className="mt-6 leading-relaxed text-doux">Adresse concernée : <strong className="font-medium text-texte">{email}</strong>.</p>
              <form action={optOutAction} className="mt-8">
                <input type="hidden" name="e" value={email} />
                <input type="hidden" name="t" value={sp.t} />
                <input type="hidden" name="c" value={sp.c ?? ""} />
                <Button type="submit">Oui, me désinscrire</Button>
              </form>
            </>
          ) : (
            <>
              <h1 className="display mt-4 text-[clamp(2rem,5vw,3.25rem)]">Ce lien ne fonctionne pas.</h1>
              <p className="mt-6 leading-relaxed text-doux">Il est incomplet ou n&apos;est plus valable. Pour ne plus recevoir nos e-mails, réponds simplement à l&apos;un d&apos;eux : on s&apos;en occupe.</p>
            </>
          )}
        </Container>
      </main>
      <Footer />
    </>
  );
}
