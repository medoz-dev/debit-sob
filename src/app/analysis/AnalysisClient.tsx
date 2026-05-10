"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useManagers } from "@/hooks/useManagers";
import { useAuth } from "@/context/AuthContext";
import { type Manager, type HistoryEntry } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Loader2, Printer, ShieldCheck } from "lucide-react";
import { collection, query, where, getDocs, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { format, subMonths } from 'date-fns';
import { fr } from 'date-fns/locale';

const SIGNATURE_URL = "https://fhdpgpaocx7ivlk7.public.blob.vercel-storage.com/SIGNAT-08SL5SuGl7H74nF2WNIJK1AQ2wWTnT.png";

interface AnalysisResult {
    netBalance: number;
    totalMissing: number;
    totalSurplus: number;
    entries: HistoryEntry[];
    managerName: string;
    startDate: string;
    endDate: string;
}

const SummaryCard = ({ label, value, colorClass = 'text-foreground' }: { label: string, value: string, colorClass?: string }) => (
    <Card>
        <CardHeader className="pb-2">
            <CardDescription>{label}</CardDescription>
        </CardHeader>
        <CardContent>
            <p className={`text-2xl font-bold ${colorClass}`}>{value}</p>
        </CardContent>
    </Card>
);

export default function AnalysisClient() {
    const { managers, isLoading: managersLoading } = useManagers();
    const { user, userData } = useAuth();
    const { toast } = useToast();

    const [selectedManagerId, setSelectedManagerId] = useState<string>('all');
    const [startDate, setStartDate] = useState(format(subMonths(new Date(), 1), 'yyyy-MM-dd'));
    const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [isLoading, setIsLoading] = useState(false);
    const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);

    const handleAnalysis = async () => {
        if (!user) {
            toast({ title: "Erreur", description: "Utilisateur non connecté.", variant: "destructive" });
            return;
        }

        setIsLoading(true);
        setAnalysisResult(null);

        try {
            const historyRef = collection(db, 'users', user.uid, 'history');
            const selectedManager = managers.find(m => m.id === selectedManagerId);
            
            let queryConstraints = [];

            if (selectedManagerId !== 'all' && selectedManager) {
                queryConstraints.push(where('managerName', '==', selectedManager.nom));
            }
            
            queryConstraints.push(where('date', '>=', startDate));
            queryConstraints.push(where('date', '<=', endDate));
            queryConstraints.push(orderBy('date', 'desc'));

            const q = query(historyRef, ...queryConstraints);

            const querySnapshot = await getDocs(q);
            const entries = querySnapshot.docs.map(doc => doc.data() as HistoryEntry);

            if (entries.length === 0 && selectedManagerId !== 'all') {
                toast({ title: "Aucun résultat", description: `Aucun inventaire trouvé pour ${selectedManager?.nom} dans cette période.` });
            }

            let netBalance = 0;
            let totalMissing = 0;
            let totalSurplus = 0;

            entries.forEach(entry => {
                netBalance += entry.finalResult;
                if (entry.finalResult < 0) {
                    totalMissing += Math.abs(entry.finalResult);
                } else {
                    totalSurplus += entry.finalResult;
                }
            });

            setAnalysisResult({
                netBalance,
                totalMissing,
                totalSurplus,
                entries,
                managerName: selectedManager ? selectedManager.nom : 'Tous les gérants',
                startDate,
                endDate
            });

        } catch (error: any) {
            console.error("Erreur lors de l'analyse:", error);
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
                        <p className="text-[10px] font-bold text-gray-600 uppercase tracking-widest">Rapport d'Analyse de Performance</p>
                    </div>
                    <div className="text-right">
                        <h2 className="text-2xl font-black uppercase text-black">{userData?.name || 'VOTRE ÉTABLISSEMENT'}</h2>
                        <p className="text-sm font-bold text-gray-800 mt-1">Cible : {analysisResult?.managerName}</p>
                        <p className="text-xs font-bold text-gray-600">Période : {analysisResult ? `${format(new Date(analysisResult.startDate), 'dd/MM/yyyy')} au ${format(new Date(analysisResult.endDate), 'dd/MM/yyyy')}` : ''}</p>
                    </div>
                </div>

                {analysisResult && (
                    <div className="relative z-10 space-y-8">
                        <div className="grid grid-cols-3 gap-4">
                            <div className="border-2 border-black p-4 text-center">
                                <p className="text-xs font-bold uppercase text-gray-600">Bilan Net</p>
                                <p className="text-xl font-black">{analysisResult.netBalance.toLocaleString()} F</p>
                            </div>
                            <div className="border-2 border-black p-4 text-center">
                                <p className="text-xs font-bold uppercase text-gray-600">Total Manquants</p>
                                <p className="text-xl font-black text-red-600">{analysisResult.totalMissing.toLocaleString()} F</p>
                            </div>
                            <div className="border-2 border-black p-4 text-center">
                                <p className="text-xs font-bold uppercase text-gray-600">Total Surplus</p>
                                <p className="text-xl font-black text-green-600">{analysisResult.totalSurplus.toLocaleString()} F</p>
                            </div>
                        </div>

                        <table className="w-full text-xs border-collapse border-2 border-black">
                            <thead>
                                <tr className="bg-gray-800 text-white">
                                    <th className="text-left py-2 px-3 border border-gray-600">Date</th>
                                    <th className="text-left py-2 px-3 border border-gray-600">Gérant</th>
                                    <th className="text-right py-2 px-3 border border-gray-600">Résultat Final</th>
                                </tr>
                            </thead>
                            <tbody>
                                {analysisResult.entries.map((entry, i) => (
                                    <tr key={i} className="border-b border-black">
                                        <td className="py-2 px-3 font-bold border-x border-gray-300">{format(new Date(entry.date), 'dd MMMM yyyy', { locale: fr })}</td>
                                        <td className="py-2 px-3 border-x border-gray-300">{entry.managerName}</td>
                                        <td className={`text-right py-2 px-3 font-black border-x border-gray-300 ${entry.finalResult < 0 ? 'text-red-600' : 'text-green-600'}`}>
                                            {entry.finalResult.toLocaleString()}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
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
                    <h1 className="text-4xl font-bold font-headline">Analyse des Performances</h1>
                    <p className="text-lg mt-2">Évaluez la performance de vos gérants.</p>
                </div>
            </header>

            <main className="container mx-auto p-4 md:p-8 no-print">
                <Card>
                    <CardHeader>
                        <CardTitle>Filtres d'Analyse</CardTitle>
                        <CardDescription>Sélectionnez un gérant et une période.</CardDescription>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                        <div className="space-y-2">
                            <Label htmlFor="manager">Gérant</Label>
                            {managersLoading ? <Loader2 className="animate-spin" /> : (
                                <Select value={selectedManagerId} onValueChange={setSelectedManagerId}>
                                    <SelectTrigger id="manager">
                                        <SelectValue placeholder="Sélectionnez un gérant" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Tous les gérants</SelectItem>
                                        {managers.map(m => <SelectItem key={m.id} value={m.id}>{m.nom}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            )}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="startDate">Date de début</Label>
                            <Input type="date" id="startDate" value={startDate} onChange={e => setStartDate(e.target.value)} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="endDate">Date de fin</Label>
                            <Input type="date" id="endDate" value={endDate} onChange={e => setEndDate(e.target.value)} />
                        </div>
                        <Button onClick={handleAnalysis} disabled={isLoading}>
                            {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Analyse...</> : "Lancer l'Analyse"}
                        </Button>
                    </CardContent>
                </Card>

                {analysisResult && (
                    <Card className="mt-8 animate-fade-in-up">
                        <CardHeader className="flex flex-row items-center justify-between">
                            <div>
                                <CardTitle>Résultats pour {analysisResult.managerName}</CardTitle>
                                <CardDescription>
                                    Période du {format(new Date(analysisResult.startDate), 'd MMMM yyyy', { locale: fr })} au {format(new Date(analysisResult.endDate), 'd MMMM yyyy', { locale: fr })}
                                </CardDescription>
                            </div>
                            <Button variant="outline" onClick={handlePrint}>
                                <Printer className="mr-2 h-4 w-4" /> Imprimer PDF
                            </Button>
                        </CardHeader>
                        <CardContent>
                             {analysisResult.entries.length === 0 ? (
                                <p className="text-muted-foreground text-center py-8">Aucun inventaire trouvé.</p>
                            ) : (
                                <>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                                        <SummaryCard label="Bilan Net" value={`${analysisResult.netBalance.toLocaleString()} FCFA`} colorClass={analysisResult.netBalance < 0 ? 'text-destructive' : 'text-green-600'} />
                                        <SummaryCard label="Total des Manquants" value={`${analysisResult.totalMissing.toLocaleString()} FCFA`} colorClass="text-destructive" />
                                        <SummaryCard label="Total des Surplus" value={`${analysisResult.totalSurplus.toLocaleString()} FCFA`} colorClass="text-green-600" />
                                    </div>

                                    <h3 className="text-lg font-semibold mb-4">Détail des inventaires</h3>
                                    <div className="border rounded-md overflow-x-auto">
                                        <Table>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead>Date</TableHead>
                                                    <TableHead>Gérant</TableHead>
                                                    <TableHead className="text-right">Résultat</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {analysisResult.entries.map(entry => (
                                                    <TableRow key={entry.id}>
                                                        <TableCell className="whitespace-nowrap">{format(new Date(entry.date), 'd MMMM yyyy', { locale: fr })}</TableCell>
                                                        <TableCell className="whitespace-nowrap">{entry.managerName}</TableCell>
                                                        <TableCell className={`text-right font-medium whitespace-nowrap ${entry.finalResult < 0 ? 'text-destructive' : 'text-green-600'}`}>
                                                            {entry.finalResult.toLocaleString()} FCFA
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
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