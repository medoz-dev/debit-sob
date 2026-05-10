
import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { CheckCircle, BarChart, FilePlus, PackageSearch, Calculator, Archive, LogIn, ShieldCheck } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import HeroAnimation from "@/components/HeroAnimation";

export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      <header className="container mx-auto px-4 sm:px-6 lg:px-8 sticky top-0 z-50 bg-background/80 backdrop-blur-sm">
        <div className="flex min-h-[140px] py-4 items-center justify-between gap-4">
          <Link href="/" className="flex items-center">
            <Image 
              src="https://gv7cup5twsas7kqm.public.blob.vercel-storage.com/logo%20finale-IOlAXRkrIqOfWS9t1HbnNL3KJxe645.png" 
              alt="Logo Inventaire Pro" 
              width={240} 
              height={240} 
              className="object-contain"
              priority
            />
          </Link>
          <div className="flex items-center gap-4">
             <Link href="/verify" className="hidden sm:inline-flex">
                <Button variant="outline">
                  <ShieldCheck className="mr-2 h-4 w-4" />
                  Vérifier un document
                </Button>
             </Link>
             <Link href="/login" className="shrink-0">
                <Button>
                <LogIn className="md:mr-2" />
                <span className="hidden md:inline">Se Connecter</span>
                </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative w-full py-16 md:py-24 lg:py-32 bg-primary/5 overflow-hidden">
          <HeroAnimation />
          <div className="container relative z-10 mx-auto px-4 sm:px-6 lg:px-8 grid gap-10 md:grid-cols-2 md:items-center">
            <div className="space-y-6">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-primary animate-fade-in-up">
                Reprenez le contrôle. Maximisez vos profits.
              </h1>
              <p className="max-w-xl text-lg text-muted-foreground animate-fade-in-up" style={{ animationDelay: '200ms' }}>
                Inventaire Pro est l'outil ultime pour les promoteurs, managers ou comptables de bars et restaurants au Bénin. Arrêtez de perdre du temps et de l'argent avec les cahiers. Automatisez vos inventaires, détectez les manquants et prenez le contrôle total pour faire grandir votre business.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 animate-fade-in-up" style={{ animationDelay: '400ms' }}>
                <a href="https://wa.me/2290161170017" target="_blank" rel="noopener noreferrer">
                  <Button size="lg" className="w-full sm:w-auto">Commencer l'Essai Gratuit de 30 jours</Button>
                </a>
                <Link href="/verify" className="sm:hidden">
                  <Button size="lg" variant="outline" className="w-full">Vérifier un document</Button>
                </Link>
              </div>
            </div>
            <div className="flex justify-center items-center animate-fade-in-up" style={{ animationDelay: '600ms' }}>
                <Image
                  src="https://cdn.sanity.io/images/i9dktenz/production/b087be35d5e55cdea257c511e9bd169341978751-1080x1350.png"
                  alt="Promoteur de restaurant utilisant une tablette pour la gestion"
                  width={450}
                  height={562}
                  className="rounded-lg shadow-2xl object-cover"
                  priority
                />
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="relative w-full py-20 md:py-24 lg:py-28 bg-background overflow-hidden">
            <div className="container relative z-10 mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
                <div className="text-center space-y-4">
                    <h2 className="text-3xl md:text-4xl font-bold">Comment ça marche ?</h2>
                    <p className="max-w-2xl mx-auto text-muted-foreground">
                        En 4 étapes simples, reprenez le contrôle de votre gestion.
                    </p>
                </div>
                <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
                    <StepCard
                        index={0}
                        icon={<FilePlus />}
                        step="Étape 1"
                        title="Enregistrez vos arrivages"
                        description="Ajoutez facilement toutes vos nouvelles livraisons de boissons."
                    />
                    <StepCard
                        index={1}
                        icon={<PackageSearch />}
                        step="Étape 2"
                        title="Faites le point du stock"
                        description="Saisissez les quantités restantes de chaque produit dans votre stock physique."
                    />
                    <StepCard
                        index={2}
                        icon={<Calculator />}
                        step="Étape 3"
                        title="Finalisez le calcul"
                        description="Entrez l'argent encaissé, les dépenses et le nom du gérant pour obtenir le bilan."
                    />
                    <StepCard
                        index={3}
                        icon={<Archive />}
                        step="Étape 4"
                        title="Archivez et analysez"
                        description="Enregistrez l'inventaire dans l'historique pour suivre vos performances."
                    />
                </div>
            </div>
        </section>
        
        {/* Pricing Section */}
        <section id="pricing" className="w-full py-20 md:py-24 lg:py-28">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                 <div className="text-center space-y-4 mb-12">
                    <h2 className="text-3xl md:text-4xl font-bold">Un tarif simple et transparent</h2>
                    <p className="max-w-2xl mx-auto text-muted-foreground">
                       Testez gratuitement pendant 30 jours, puis continuez avec un abonnement mensuel accessible pour garantir les mises à jour et le support.
                    </p>
                </div>
                <div className="flex justify-center">
                    <Card className="max-w-md w-full shadow-lg">
                        <CardHeader className="items-center text-center">
                            <CardTitle className="text-2xl">Abonnement Mensuel</CardTitle>
                            <div className="flex items-baseline gap-2">
                                <span className="text-5xl font-bold">5000</span>
                                <span className="text-xl text-muted-foreground">FCFA / mois</span>
                            </div>
                        </CardHeader>
                        <CardContent>
                             <ul className="mt-6 text-left space-y-3">
                                <li className="flex items-center gap-3"><CheckCircle className="h-5 w-5 text-green-500" /> Gestion illimitée des boissons</li>
                                <li className="flex items-center gap-3"><CheckCircle className="h-5 w-5 text-green-500" /> Historique complet des inventaires</li>
                                <li className="flex items-center gap-3"><CheckCircle className="h-5 w-5 text-green-500" /> Support technique prioritaire par WhatsApp & Email</li>
                                <li className="flex items-center gap-3"><CheckCircle className="h-5 w-5 text-green-500" /> Mises à jour et nouvelles fonctionnalités incluses</li>
                             </ul>
                        </CardContent>
                        <CardFooter>
                            <a href="https://wa.me/2290161170017" target="_blank" rel="noopener noreferrer" className="w-full">
                                <Button className="w-full" size="lg">Souscrire via WhatsApp</Button>
                            </a>
                        </CardFooter>
                    </Card>
                </div>
            </div>
        </section>

        {/* FAQ Section */}
        <section id="faq" className="w-full py-20 md:py-24 lg:py-28 bg-primary/5">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center space-y-4 mb-12">
                    <h2 className="text-3xl md:text-4xl font-bold">Questions Fréquentes</h2>
                </div>
                <div className="max-w-3xl mx-auto">
                    <Accordion type="single" collapsible>
                        <AccordionItem value="item-1">
                            <AccordionTrigger>L'application est-elle difficile à utiliser ?</AccordionTrigger>
                            <AccordionContent>
                                Non, pas du tout. Inventaire Pro a été conçu pour être extrêmement simple et intuitif. Si vous savez utiliser un smartphone ou un ordinateur, vous saurez utiliser notre application en quelques minutes.
                            </AccordionContent>
                        </AccordionItem>
                        <AccordionItem value="item-2">
                            <AccordionTrigger>Comment fonctionne la période d'essai ?</AccordionTrigger>
                            <AccordionContent>
                                Dès votre inscription, vous bénéficiez de 30 jours d'essai gratuit avec un accès complet à toutes les fonctionnalités. Contactez-nous via WhatsApp pour activer votre compte.
                            </AccordionContent>
                        </AccordionItem>
                         <AccordionItem value="item-3">
                            <AccordionTrigger>Que se passe-t-il après la période d'essai ?</AccordionTrigger>
                            <AccordionContent>
                                Après les 30 jours, votre accès sera limité. Pour continuer à utiliser l'application, vous devrez souscrire à notre abonnement mensuel en nous contactant directement.
                            </AccordionContent>
                        </AccordionItem>
                        <AccordionItem value="item-4">
                            <AccordionTrigger>Quel type de support offrez-vous ?</AccordionTrigger>
                            <AccordionContent>
                                Nous offrons un support technique prioritaire à tous nos abonnés, principalement via WhatsApp et Email. Votre succès est notre priorité, et nous sommes là pour vous aider à chaque étape.
                            </AccordionContent>
                        </AccordionItem>
                    </Accordion>
                </div>
            </div>
        </section>
        
        {/* Final CTA */}
        <section className="w-full py-20 md:py-32 bg-primary text-primary-foreground">
             <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
                <h2 className="text-3xl md:text-4xl font-bold">Prêt à transformer la gestion de votre établissement ?</h2>
                <p className="max-w-2xl mx-auto text-lg text-primary-foreground/80">
                    Rejoignez la communauté des promoteurs, managers et comptables qui ont choisi l'excellence. Pour ne rien manquer de nos mises à jour et conseils exclusifs, abonnez-vous à notre canal officiel.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <a href="https://whatsapp.com/channel/0029VbAz1eIGk1G0jL4IPe2d" target="_blank" rel="noopener noreferrer">
                    <Button size="lg" variant="secondary" className="text-lg w-full sm:w-auto">Rejoindre le canal WhatsApp</Button>
                  </a>
                  <Link href="/verify" className="sm:hidden">
                    <Button size="lg" variant="outline" className="text-lg w-full sm:w-auto bg-transparent border-white text-white hover:bg-white hover:text-primary">
                      Vérifier un document
                    </Button>
                  </Link>
                </div>
            </div>
        </section>

      </main>

      <footer className="bg-primary/5 py-8">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} Inventaire Pro. Tous droits réservés.</p>
           <p className="text-sm mt-1 font-bold">Service Client : +229 0161170017</p>
        </div>
      </footer>
    </div>
  );
}

function StepCard({ icon, step, title, description, index }: { icon: React.ReactNode, step: string, title: string, description: string, index: number }) {
    return (
        <div 
          className="text-center space-y-4 opacity-0 animate-fade-in-up"
          style={{ animationDelay: `${index * 150}ms` }}
        >
            <div className="relative inline-block group">
                <div className="bg-secondary p-5 rounded-full transition-transform duration-300 group-hover:scale-110">
                    <div className="bg-primary/10 p-4 rounded-full text-primary">
                        {React.cloneElement(icon as React.ReactElement, { className: "h-8 w-8" })}
                    </div>
                </div>
                <span className="absolute -top-2 -right-2 bg-primary text-primary-foreground rounded-full h-8 w-8 flex items-center justify-center font-bold shadow-md">{step.split(' ')[1]}</span>
            </div>
            <h3 className="text-xl font-bold">{title}</h3>
            <p className="text-muted-foreground">{description}</p>
        </div>
    );
}
