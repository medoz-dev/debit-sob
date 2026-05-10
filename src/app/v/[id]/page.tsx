"use client";

import React, { useEffect, useState } from "react";
import { collectionGroup, query, where, getDocs, limit } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { HistoryEntry } from "@/lib/types";
import { Loader2, ShieldCheck, AlertCircle, ArrowLeft, Printer } from "lucide-react";
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Button } from "@/components/ui/button";
import Link from "next/link";

const SIGNATURE_URL = "https://fhdpgpaocx7ivlk7.public.blob.vercel-storage.com/SIGNAT-08SL5SuGl7H74nF2WNIJK1AQ2wWTnT.png";

const SummaryItem = ({ label, value, className = '' }: { label: string, value: string | number, className?: string }) => (
    <div className={`flex justify-between items-center py-1.5 border-b border-gray-100 last:border-0 ${className}`}>
        <span className="text-sm text-gray-700">{label}</span>
        <span className="text-sm font-bold text-black">{typeof value === 'number' ? value.toLocaleString() + ' FCFA' : value}</span>
    </div>
);

const SectionTitle = ({ children }: { children: React.ReactNode }) => (
    <h3 className="text-base font-bold uppercase tracking-wider border-b-2 border-black pb-1 mb-4 text-black mt-8">{children}</h3>
);

const getPackagingLabel = (type: string, quantity: number) => {
    const isPlural = quantity > 1;
    switch (type) {
        case 'casier': return isPlural ? 'casiers' : 'casier';
        case 'carton': return isPlural ? 'cartons' : 'carton';
        case 'sachet': return isPlural ? 'sachets' : 'sachet';
        default: return isPlural ? 'unités' : 'unité';
    }
};

const getSmartComment = (sold: number, trous: number | undefined) => {
    if (!trous || trous <= 1) return null;
    const count = sold / trous;
    if (sold % trous === 0) return `(soit ${count} ${count > 1 ? 'casiers' : 'casier'})`;
    if (sold % trous === trous / 2) {
        const whole = Math.floor(count);
        return whole === 0 ? "(soit demi casier)" : `(soit ${whole} et demi casier)`;
    }
    return null;
};

export default function PublicVerificationPage({ params }: { params: Promise<{ id: string }> }) {
    const { id: verificationId } = React.use(params);
    const [entry, setEntry] = useState<HistoryEntry | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchEntry = async () => {
            setIsLoading(true);
            setError(null);
            try {
                const historyQuery = query(
                    collectionGroup(db, 'history'),
                    where('id', '==', verificationId),
                    limit(1)
                );
                
                const querySnapshot = await getDocs(historyQuery);
                
                if (!querySnapshot.empty) {
                    setEntry(querySnapshot.docs[0].data() as HistoryEntry);
                } else {
                    setError("Aucun document correspondant à cet ID n'a été trouvé.");
                }
            } catch (err: any) {
                console.error("Verification error:", err);
                setError("Une erreur inattendue est survenue.");
            } finally {
                setIsLoading(false);
            }
        };

        fetchEntry();
    }, [verificationId]);

    if (isLoading) {
        return (
            <div className="flex h-screen flex-col items-center justify-center bg-background">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="mt-4 text-lg font-medium text-muted-foreground">Authentification en cours...</p>
            </div>
        );
    }

    if (error || !entry) {
        return (
            <main className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
                <div className="bg-destructive/10 p-6 rounded-full mb-6">
                    <AlertCircle className="h-16 w-16 text-destructive" />
                </div>
                <h1 className="text-2xl font-bold text-destructive text-center mb-2">Document non authentifié</h1>
                <p className="text-muted-foreground text-center max-w-md mb-8">{error}</p>
                <Link href="/verify">
                    <Button variant="outline">
                        <ArrowLeft className="mr-2" /> Réessayer avec un autre code
                    </Button>
                </Link>
            </main>
        );
    }

    const resultLabel = entry.finalResult > 0 ? "SURPLUS" : entry.finalResult < 0 ? "MANQUANT" : "POINT BON";
    const resultColorClass = entry.finalResult > 0 ? 'bg-green-100 border-green-600 text-green-800' : entry.finalResult < 0 ? 'bg-red-100 border-red-600 text-red-800' : 'bg-gray-100 border-gray-600 text-gray-800';

    return (
        <div className="min-h-screen bg-secondary/20 p-4 md:p-10">
            <header className="max-w-4xl mx-auto mb-6 flex justify-between items-center no-print">
                <Link href="/verify">
                    <Button variant="ghost">
                        <ArrowLeft className="mr-2" /> Retour
                    </Button>
                </Link>
                <div className="flex items-center gap-2 bg-green-100 text-green-800 px-4 py-2 rounded-full font-bold text-sm">
                    <ShieldCheck className="h-4 w-4" />
                    DOCUMENT AUTHENTIQUE ET CERTIFIÉ
                </div>
                <Button variant="outline" onClick={() => window.print()}>
                    <Printer className="mr-2 h-4 w-4" /> Imprimer
                </Button>
            </header>

            <div className="bg-white text-black p-10 pt-16 font-sans max-w-4xl mx-auto printable-area shadow-2xl security-bg relative overflow-hidden border">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-45 text-slate-200/50 text-[120px] font-black pointer-events-none select-none z-0 whitespace-nowrap opacity-50 uppercase border-[20px] border-slate-200/50 p-10">
                    INVENTAIRE PRO
                </div>

                <div className="relative z-10">
                    <div className="flex justify-between items-start mb-10 border-b-4 border-black pb-6">
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <ShieldCheck className="h-8 w-8 text-black" />
                                <h1 className="text-3xl font-black uppercase text-black tracking-tighter">Inventaire Pro</h1>
                            </div>
                            <p className="text-[10px] font-bold text-gray-600 uppercase tracking-widest">Plateforme de Certification de Gestion</p>
                            <p className="text-[10px] text-gray-800 mt-2 font-mono font-bold">VERIF-ID: {entry.id}</p>
                        </div>
                        <div className="text-right">
                            <h2 className="text-2xl font-black uppercase text-black">RAPPORT D'INVENTAIRE</h2>
                            <p className="text-base font-bold text-gray-800 mt-1">{format(new Date(entry.date), "Le d MMMM yyyy", { locale: fr })}</p>
                            <p className="text-base text-gray-700 mt-1">Gérant Responsable: <span className="font-bold underline">{entry.managerName}</span></p>
                        </div>
                    </div>

                    <main>
                        <section className="mb-8">
                            <SectionTitle>RÉSUMÉ FINANCIER GLOBAL</SectionTitle>
                            <div className="grid grid-cols-2 gap-x-16 bg-gray-50/80 p-6 rounded-md border border-gray-300">
                                <div className="space-y-1">
                                    <SummaryItem label="Valeur Stock Ancien" value={entry.oldStock} />
                                    <SummaryItem label="Valeur Arrivage Total" value={entry.arrivalTotal} />
                                    <div className="my-2 border-t-2 border-gray-400"></div>
                                    <SummaryItem label="STOCK GÉNÉRAL (Total)" value={entry.generalStock} className="font-bold text-base" />
                                    <SummaryItem label="Valeur Stock Restant" value={entry.currentStockTotal} />
                                    <div className="my-2 border-t-2 border-gray-400"></div>
                                    <SummaryItem label="VENTE THÉORIQUE" value={entry.theoreticalSales} className="text-lg text-black font-black" />
                                </div>
                                <div className="space-y-1">
                                    <SummaryItem label="Somme Encaissée" value={entry.encaissement} />
                                    <SummaryItem label="Total des Dépenses" value={entry.totalExpenses} />
                                    <div className="my-2 border-t-2 border-gray-400"></div>
                                    <SummaryItem label="RESTE FINAL" value={entry.finalReste} className="font-bold" />
                                    <SummaryItem label="Espèce Gérant (Réel)" value={entry.especeGerant} />
                                </div>
                            </div>
                            
                            <div className={`mt-8 p-8 border-[6px] rounded-xl text-center shadow-md ${resultColorClass}`}>
                                <p className="text-xs font-bold uppercase tracking-[0.2em] mb-2 text-gray-600">ÉTAT FINAL DE LA CAISSE</p>
                                <div className="text-5xl font-black tracking-tighter">
                                    {resultLabel} : {Math.abs(entry.finalResult).toLocaleString()} FCFA
                                </div>
                            </div>
                        </section>

                        {entry.movements && entry.movements.length > 0 && (
                            <section className="mb-8" style={{ breakInside: 'avoid' }}>
                                <SectionTitle>BILAN LOGISTIQUE (FLUX DE SORTIE)</SectionTitle>
                                <table className="w-full text-[10px] border-collapse border-2 border-black">
                                    <thead>
                                        <tr className="bg-gray-800 text-white">
                                            <th className="text-left py-2 px-2 border border-gray-600">Boisson</th>
                                            <th className="text-center py-2 px-2 border border-gray-600">Initial (bt.)</th>
                                            <th className="text-center py-2 px-2 border border-gray-600">Entrées</th>
                                            <th className="text-center py-2 px-2 border border-gray-600">Reste (bt.)</th>
                                            <th className="text-center py-2 px-2 border border-gray-600 bg-black text-yellow-400">Vendus (bt.)</th>
                                            <th className="text-right py-2 px-2 border border-gray-600">Valeur</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {entry.movements.map((m, i) => (
                                            <tr key={i} className={`border-b border-black ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                                                <td className="py-1 px-2 font-bold">{m.nom}</td>
                                                <td className="text-center py-1 px-2">{m.initial}</td>
                                                <td className="text-center py-1 px-2">{m.arrival} {getPackagingLabel(m.type, m.arrival)}</td>
                                                <td className="text-center py-1 px-2 font-bold">{m.physical}</td>
                                                <td className="text-center py-1 px-2 font-black bg-gray-100">
                                                    <div className="flex flex-col">
                                                        <span>{m.sold} bt.</span>
                                                        <span className="text-[8px] italic text-gray-500">{getSmartComment(m.sold, m.trous)}</span>
                                                    </div>
                                                </td>
                                                <td className="text-right py-1 px-2">{m.totalValue.toLocaleString()}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </section>
                        )}

                        {entry.arrivalDetails && entry.arrivalDetails.length > 0 && (
                            <section className="mb-8" style={{ breakInside: 'avoid' }}>
                                <SectionTitle>DÉTAIL DES ARRIVAGES PHYSIQUES</SectionTitle>
                                {entry.arrivalDetails.map((arrival, idx) => (
                                    <div key={arrival.id || idx} className="mb-6">
                                        <h4 className="text-xs font-bold bg-gray-100 px-3 py-1.5 mb-2 border-l-4 border-black uppercase tracking-tight">
                                            Arrivage du {format(new Date(arrival.date), 'd MMMM yyyy', { locale: fr })} - {arrival.total.toLocaleString()} FCFA
                                        </h4>
                                        <table className="w-full text-xs border-collapse border-2 border-black">
                                            <thead>
                                                <tr className="bg-gray-800 text-white">
                                                    <th className="text-left py-2 px-3 border border-gray-600">Boisson</th>
                                                    <th className="text-center py-2 px-3 border border-gray-600">Quantité</th>
                                                    <th className="text-right py-2 px-3 border border-gray-600">Valeur</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {arrival.details.map((item, i) => (
                                                    <tr key={i} className="border-b border-black">
                                                        <td className="py-2 px-3 font-bold border-x border-gray-300">{item.nom}</td>
                                                        <td className="text-center py-2 px-3 border-x border-gray-300 font-bold">
                                                            {item.quantite} {getPackagingLabel(item.type, item.quantite)} ({item.unitesParEmballage} trous)
                                                        </td>
                                                        <td className="text-right py-2 px-3 border-x border-gray-300">{item.valeur.toLocaleString()}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                ))}
                            </section>
                        )}

                        <section className="mb-8" style={{ breakInside: 'avoid' }}>
                            <SectionTitle>DÉTAIL STOCK PHYSIQUE</SectionTitle>
                            <table className="w-full text-xs border-collapse border-2 border-black">
                                <thead>
                                    <tr className="bg-gray-800 text-white">
                                        <th className="text-left py-2.5 px-3 font-bold uppercase border border-gray-600">Boisson</th>
                                        <th className="text-center py-2.5 px-3 font-bold uppercase border border-gray-600">Quantité</th>
                                        <th className="text-right py-2.5 px-3 font-bold uppercase border border-gray-600">Valeur (FCFA)</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {entry.stockDetails.map((item, i) => (
                                        <tr key={i} className={`border-b border-black ${i % 2 === 0 ? 'bg-white' : 'bg-gray-100'}`}>
                                            <td className="py-2.5 px-3 font-bold border-x border-gray-300">{item.boisson.nom}</td>
                                            <td className="text-center py-2.5 px-3 font-black border-x border-gray-300">{item.quantity}</td>
                                            <td className="text-right py-2.5 px-3 border-x border-gray-300">{item.value.toLocaleString()}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </section>

                        {entry.expenseDetails && entry.expenseDetails.length > 0 && (
                            <section style={{ breakInside: 'avoid' }}>
                                <SectionTitle>JUSTIFICATIFS DES DÉPENSES</SectionTitle>
                                <table className="w-full text-xs border-collapse border-2 border-black">
                                   <thead>
                                       <tr className="bg-gray-800 text-white">
                                           <th className="text-left py-2.5 px-3 font-bold uppercase border border-gray-600">Désignation</th>
                                           <th className="text-right py-2.5 px-3 font-bold uppercase border border-gray-600">Montant (FCFA)</th>
                                       </tr>
                                   </thead>
                                    <tbody>
                                        {entry.expenseDetails.map((exp, i) => (
                                            <tr key={exp.id} className={`border-b border-black ${i % 2 === 0 ? 'bg-white' : 'bg-gray-100'}`}>
                                                <td className="py-2.5 px-3 italic font-medium border-x border-gray-300">{exp.motif}</td>
                                                <td className="text-right py-2.5 px-3 font-black border-x border-gray-300">{exp.montant.toLocaleString()}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                    <tfoot>
                                        <tr className="bg-gray-200 border-t-2 border-black font-black">
                                            <td className="text-right py-3 px-3 text-sm uppercase">TOTAL DÉPENSES</td>
                                            <td className="text-right py-3 px-3 text-sm">{entry.totalExpenses.toLocaleString()} FCFA</td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </section>
                        )}
                    </main>
                    
                    <footer className="mt-12 text-center pt-8 border-t-4 border-double border-black">
                        <div className="flex flex-col items-center mb-16">
                            <p className="font-black underline uppercase text-xs mb-4">AUTHENTICITÉ CERTIFIÉE INVENTAIRE PRO</p>
                            <img 
                                src={SIGNATURE_URL}
                                alt="Sceau officiel"
                                className="h-auto max-h-32 w-auto object-contain block"
                            />
                        </div>
                        <p className="text-center text-[7px] text-gray-400 mt-4 font-mono uppercase">
                            Document vérifié - ID: {entry.id}
                        </p>
                    </footer>
                </div>
            </div>
        </div>
    );
}