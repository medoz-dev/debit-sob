"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { type HistoryEntry } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Loader2, TrendingUp, ArrowDownCircle, DollarSign, Activity, Printer, ShieldCheck } from "lucide-react";
import { collection, query, where, getDocs, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { format, subMonths } from 'date-fns';
import { fr } from 'date-fns/locale';

const SIGNATURE_URL = "https://fhdpgpaocx7ivlk7.public.blob.vercel-storage.com/SIGNAT-08SL5SuGl7H74nF2WNIJK1AQ2wWTnT.png";

interface BilanResult {
    totalVentes: number;
    totalDepenses: number;
    bilanNet: number;
    entries: (HistoryEntry & { revenu: number })[];
    startDate: string;
    endDate: string;
}

const SummaryCard = ({ title, value, icon: Icon, colorClass = 'text-primary' }: { title: string, value: string, icon: React.ElementType, colorClass?: string }) => (
    <Card className="shadow-md hover:shadow-lg transition-shadow duration-300">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{title}</CardTitle>
            <Icon className={`h-5 w-5 ${colorClass}`} />
        </CardHeader>
        <CardContent>
            <div className={`text-2xl font-bold ${colorClass}`}>{value}</div>
        </CardContent>
    </Card>
);

export default function BilanClient() {
    const { user, userData } = useAuth();
    const { toast } = useToast();

    const [startDate, setStartDate] = useState(format(subMonths(new Date(), 1), 'yyyy-MM-dd'));
    const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [isLoading, setIsLoading] = useState(false);
    const [bilanResult, setBilanResult] = useState<BilanResult | null>(null);

    const handleAnalysis = async () => {
        if (!user) {
            toast({ title: "Erreur", description: "Utilisateur non connecté.", variant: "destructive" });
            return;
        }

        setIsLoading(true);
        setBilanResult(null);

        try {
            const historyRef = collection(db, 'users', user.uid, 'history');
            
            const q = query(historyRef, 
                where('date', '>=', startDate), 
                where('date', '<=', endDate),
                orderBy('date', 'desc')
            );

            const querySnapshot = await getDocs(q);
            const entriesData = querySnapshot.docs.map(doc => doc.data() as HistoryEntry);

            if (entriesData.length === 0) {
                toast({ title: "Aucun résultat", description: `Aucun inventaire trouvé dans cette période.` });
            }

            let totalVentes = 0;
            let totalDepenses = 0;

            const entries = entriesData.map(entry => {
                const revenu = entry.theoreticalSales - entry.totalExpenses;
                totalVentes += entry.theoreticalSales;
                totalDepenses += entry.totalExpenses;
                return { ...entry, revenu };
            });

            const bilanNet = totalVentes - totalDepenses;

            setBilanResult({
                totalVentes,
                totalDepenses,
                bilanNet,
                entries,
                startDate,
                endDate
            });

        } catch (error: any) {
            console.error("Erreur lors de l'analyse du bilan:", error);
            toast({ title: "Erreur", description: "Impossible de récupérer les données.", variant: "destructive" });
        } finally {
            setIsLoading(false);
        }
    };

    const handlePrint = () => {
        window.print();
    };

    return (
        <>
            <div className="hidden print:block bg-white text-black p-10 pt-16 font-sans printable-area min-h-screen security-bg relative">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-45 text-gray-100 text-[120px] font-black pointer-events-none select-none z-0 whitespace-nowrap opacity-20 uppercase border-[20px] border-gray-100 p-10">
                    INVENTAIRE PRO
                </div>

                <div className="flex justify-between items-start mb-10 border-b-4 border-black pb-6 relative z-10">
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <ShieldCheck className="h-8 w-8 text-black" />
                            <h1 className="text-3xl font-black uppercase text-black">Inventaire Pro</h1>
                        </div>
                        <p className="text-[10px] font-bold text-gray-600 uppercase tracking-widest">Rapport de Bilan Financier</p>
                    </div>
                    <div className="text-right">
                        <h2 className="text-2xl font-black uppercase text-black">{userData?.name || 'VOTRE ÉTABLISSEMENT'}</h2>
                        <p className="text-sm font-bold text-gray-800 mt-1">Période : {bilanResult ? `${format(new Date(bilanResult.startDate), 'dd/MM/yyyy')} au ${format(new Date(bilanResult.endDate), 'dd/MM/yyyy')}` : ''}</p>
                    </div>
                </div>

                {bilanResult && (
                    <div className="relative z-10 space-y-8">
                        <div className="grid grid-cols-3 gap-4">
                            <div className="border-2 border-black p-4 text-center">
                                <p className="text-xs font-bold uppercase text-gray-600">Total Ventes</p>
                                <p className="text-xl font-black">{bilanResult.totalVentes.toLocaleString()} F</p>
                            </div>
                            <div className="border-2 border-black p-4 text-center">
                                <p className="text-xs font-bold uppercase text-gray-600">Total Dépenses</p>
                                <p className="text-xl font-black">{bilanResult.totalDepenses.toLocaleString()} F</p>
                            </div>
                            <div className="border-2 border-black p-4 text-center bg-gray-100">
                                <p className="text-xs font-bold uppercase text-gray-600">Bilan Net</p>
                                <p className="text-xl font-black">{bilanResult.bilanNet.toLocaleString()} F</p>
                            </div>
                        </div>

                        <table className="w-full text-xs border-collapse border-2 border-black">
                            <thead>
                                <tr className="bg-gray-800 text-white">
                                    <th className="text-left py-2 px-3 border border-gray-600">Date</th>
                                    <th className="text-right py-2 px-3 border border-gray-600">Ventes</th>
                                    <th className="text-right py-2 px-3 border border-gray-600">Dépenses</th>
                                    <th className="text-right py-2 px-3 border border-gray-600">Revenu Net</th>
                                </tr>
                            </thead>
                            <tbody>
                                {bilanResult.entries.map((entry, i) => (
                                    <tr key={i} className="border-b border-black">
                                        <td className="py-2 px-3 font-bold border-x border-gray-300">{format(new Date(entry.date), 'dd MMMM yyyy', { locale: fr })}</td>
                                        <td className="text-right py-2 px-3 border-x border-gray-300">{entry.theoreticalSales.toLocaleString()}</td>
                                        <td className="text-right py-2 px-3 border-x border-gray-300">{entry.totalExpenses.toLocaleString()}</td>
                                        <td className="text-right py-2 px-3 font-black border-x border-gray-300">{entry.revenu.toLocaleString()}</td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot>
                                <tr className="bg-gray-200 font-black">
                                    <td className="py-3 px-3">TOTAUX</td>
                                    <td className="text-right py-3 px-3">{bilanResult.totalVentes.toLocaleString()} F</td>
                                    <td className="text-right py-3 px-3">{bilanResult.totalDepenses.toLocaleString()} F</td>
                                    <td className="text-right py-3 px-3">{bilanResult.bilanNet.toLocaleString()} F</td>
                                </tr>
                            </tfoot>
                        </table>

                        <footer className="mt-16 text-center pt-10 border-t-2 border-double border-black">
                            <div className="flex flex-col items-center">
                                <p className="font-bold underline uppercase text-xs mb-4">AUTHENTICITÉ CERTIFIÉE INVENTAIRE PRO</p>
                                <img 
                                    src={SIGNATURE_URL}
                                    alt="Sceau officiel"
                                    className="h-auto max-h-32 w-auto object-contain block"
                                />
                            </div>
                        </footer>
                    </div>
                )}
            </div>

            <header className="bg-primary text-primary-foreground shadow-md no-print">
                <div className="container mx-auto py-6 text-center relative">
                    <div className="absolute top-1/2 -translate-y-1/2 left-4">
                        <Link href="/dashboard">
                            <Button variant="secondary" size="icon">
                                <ArrowLeft />
                                <span className="sr-only">Retour</span>
                            </Button>
                        </Link>
                    </div>
                    <h1 className="text-4xl font-bold font-headline flex items-center justify-center gap-3"><Activity /> Bilan Financier</h1>
                    <p className="text-lg mt-2">Analysez vos revenus et vos dépenses.</p>
                </div>
            </header>

            <main className="container mx-auto p-4 md:p-8 no-print">
                <Card>
                    <CardHeader>
                        <CardTitle>Filtrage par Période</CardTitle>
                        <CardDescription>Sélectionnez une période pour générer le bilan.</CardDescription>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                        <div className="space-y-2">
                            <Label htmlFor="startDate">Date de début</Label>
                            <Input type="date" id="startDate" value={startDate} onChange={e => setStartDate(e.target.value)} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="endDate">Date de fin</Label>
                            <Input type="date" id="endDate" value={endDate} onChange={e => setEndDate(e.target.value)} />
                        </div>
                        <Button onClick={handleAnalysis} disabled={isLoading} className="w-full md:w-auto">
                            {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Analyse...</> : "Générer le Bilan"}
                        </Button>
                    </CardContent>
                </Card>

                {bilanResult && (
                    <Card className="mt-8 animate-fade-in-up">
                        <CardHeader className="flex flex-row items-center justify-between">
                            <div>
                                <CardTitle>Résultats du Bilan</CardTitle>
                                <CardDescription>
                                    Période du {format(new Date(bilanResult.startDate), 'd MMMM yyyy', { locale: fr })} au {format(new Date(bilanResult.endDate), 'd MMMM yyyy', { locale: fr })}
                                </CardDescription>
                            </div>
                            <Button variant="outline" onClick={handlePrint}>
                                <Printer className="mr-2 h-4 w-4" /> Imprimer PDF
                            </Button>
                        </CardHeader>
                        <CardContent>
                             {bilanResult.entries.length === 0 ? (
                                <p className="text-muted-foreground text-center py-8">Aucun inventaire trouvé.</p>
                            ) : (
                                <>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                                        <SummaryCard title="Total des Ventes" value={`${bilanResult.totalVentes.toLocaleString()} FCFA`} icon={TrendingUp} colorClass="text-green-600" />
                                        <SummaryCard title="Total des Dépenses" value={`${bilanResult.totalDepenses.toLocaleString()} FCFA`} icon={ArrowDownCircle} colorClass="text-destructive" />
                                        <SummaryCard title="Bilan Net (Revenu)" value={`${bilanResult.bilanNet.toLocaleString()} FCFA`} icon={DollarSign} colorClass={bilanResult.bilanNet >= 0 ? 'text-blue-600' : 'text-destructive'} />
                                    </div>

                                    <h3 className="text-lg font-semibold mb-4">Détail des inventaires</h3>
                                    <div className="border rounded-md overflow-x-auto">
                                        <Table>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead>Date</TableHead>
                                                    <TableHead className="text-right">Ventes Théoriques</TableHead>
                                                    <TableHead className="text-right">Dépenses</TableHead>
                                                    <TableHead className="text-right font-bold">Revenu</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {bilanResult.entries.map((entry, i) => (
                                                    <TableRow key={i}>
                                                        <TableCell className="whitespace-nowrap font-medium">{format(new Date(entry.date), 'd MMMM yyyy', { locale: fr })}</TableCell>
                                                        <TableCell className="text-right whitespace-nowrap text-green-700">{entry.theoreticalSales.toLocaleString()} FCFA</TableCell>
                                                        <TableCell className="text-right whitespace-nowrap text-red-700">{entry.totalExpenses.toLocaleString()} FCFA</TableCell>
                                                        <TableCell className={`text-right font-bold whitespace-nowrap ${entry.revenu >= 0 ? 'text-blue-700' : 'text-red-700'}`}>
                                                            {entry.revenu.toLocaleString()} FCFA
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                            <TableFooter>
                                                <TableRow className="bg-muted/50">
                                                    <TableHead>Totaux</TableHead>
                                                    <TableHead className="text-right text-green-600">{bilanResult.totalVentes.toLocaleString()} FCFA</TableHead>
                                                    <TableHead className="text-right text-red-600">{bilanResult.totalDepenses.toLocaleString()} FCFA</TableHead>
                                                    <TableHead className={`text-right font-bold ${bilanResult.bilanNet >= 0 ? 'text-blue-600' : 'text-red-700'}`}>{bilanResult.bilanNet.toLocaleString()} FCFA</TableHead>
                                                </TableRow>
                                            </TableFooter>
                                        </Table>
                                    </div>
                                </>
                            )}
                        </CardContent>
                    </Card>
                )}
            </main>
            
            <footer className="bg-primary/5 py-8 no-print border-t">
                <div className="container mx-auto px-4 text-center text-muted-foreground">
                    <p className="font-bold">Service Client : +229 0161170017</p>
                </div>
            </footer>
        </>
    );
}