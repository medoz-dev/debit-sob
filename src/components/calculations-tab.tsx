"use client";

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Trash2, Save, Printer, RefreshCw, UserPlus, ShieldCheck, TrendingUp, PackageSearch, PackagePlus } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { CalculationData, Manager, UserData, HistoryEntry, StockMovement } from '@/lib/types';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ManagerForm } from './ManagerForm';
import PasswordPromptDialog from '@/components/PasswordPromptDialog';
import type { StockItem } from './stock-tab';
import type { ArrivalItem } from './arrival-tab';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const SIGNATURE_URL = "https://fhdpgpaocx7ivlk7.public.blob.vercel-storage.com/SIGNAT-08SL5SuGl7H74nF2WNIJK1AQ2wWTnT.png";

export interface Expense {
    id: number;
    motif: string;
    montant: number;
}

interface CalculationsTabProps {
    initialOldStock: number;
    setInitialOldStock: (value: number) => void;
    arrivalTotal: number;
    currentStockTotal: number;
    onSaveResults: (calculationData: CalculationData) => void;
    calculationDate: string;
    setCalculationDate: (date: string) => void;
    managerName: string;
    setManagerName: (name: string) => void;
    encaissement: number;
    setEncaissement: (value: number) => void;
    expenses: Expense[];
    setExpenses: (expenses: Expense[]) => void;
    especeGerant: number;
    setEspeceGerant: (value: number) => void;
    isCorrectionMode?: boolean;
    managers: Manager[];
    userData?: UserData | null;
    stockDetails?: StockItem[];
    arrivalDetails?: ArrivalItem[];
    historyId?: string;
    lastHistoryEntry?: HistoryEntry | null;
    stockQuantities?: Record<string, number>;
}

const SummaryItem = ({ label, value, className = '' }: { label: string, value: string | number, className?: string }) => (
    <div className={`flex justify-between items-center py-1.5 border-b border-gray-100 last:border-0 ${className}`}>
        <span className="text-sm text-gray-700">{label}</span>
        <span className="text-sm font-bold text-black">{typeof value === 'number' ? value.toLocaleString() + ' FCFA' : value}</span>
    </div>
);

const SectionTitle = ({ children }: { children: React.ReactNode }) => (
    <h3 className="text-base font-bold uppercase tracking-wider border-b-2 border-black pb-1 mb-4 text-black mt-8">{children}</h3>
);

const getUnitLabel = (type: string, quantity: number) => {
    return 'bt.';
};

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
    if (sold % trous === 0) {
        return `(soit ${count} ${count > 1 ? 'casiers' : 'casier'})`;
    }
    
    if (sold % trous === trous / 2) {
        const whole = Math.floor(count);
        if (whole === 0) return "(soit demi casier)";
        return `(soit ${whole} et demi casier)`;
    }
    
    return null;
};

export default function CalculationsTab({
    initialOldStock,
    setInitialOldStock,
    arrivalTotal,
    currentStockTotal,
    onSaveResults,
    calculationDate,
    setCalculationDate,
    managerName,
    setManagerName,
    encaissement,
    setEncaissement,
    expenses,
    setExpenses,
    especeGerant,
    setEspeceGerant,
    isCorrectionMode = false,
    managers,
    userData,
    stockDetails = [],
    arrivalDetails = [],
    historyId = "",
    lastHistoryEntry = null,
    stockQuantities = {}
}: CalculationsTabProps) {
    const [oldStockInput, setOldStockInput] = useState(initialOldStock.toString());
    const [newExpenseMotif, setNewExpenseMotif] = useState('');
    const [newExpenseAmount, setNewExpenseAmount] = useState('');
    const [showFinalResult, setShowFinalResult] = useState(false);
    const { toast } = useToast();
    const [isManagerFormOpen, setIsManagerFormOpen] = useState(false);

    useEffect(() => {
        setOldStockInput(initialOldStock.toString());
    }, [initialOldStock]);

    useEffect(() => {
        setShowFinalResult(false);
    }, [initialOldStock, arrivalTotal, currentStockTotal]);
    
    useEffect(() => {
        if(isCorrectionMode) {
            setShowFinalResult(true);
        }
    }, [isCorrectionMode]);

    const handleUpdateOldStock = () => {
        const newValue = Number(oldStockInput);
        if (!isNaN(newValue)) {
            setInitialOldStock(newValue);
            toast({ title: "Succès", description: "Le stock ancien a été mis à jour." });
        }
    };

    const selectedManagerObject = useMemo(() => managers.find(m => m.nom === managerName), [managers, managerName]);
    const managerPhone = selectedManagerObject?.telephone || '';

    const generalStock = useMemo(() => initialOldStock + arrivalTotal, [initialOldStock, arrivalTotal]);
    const theoreticalSales = useMemo(() => generalStock - currentStockTotal, [generalStock, currentStockTotal]);
    const reste = useMemo(() => theoreticalSales - encaissement, [theoreticalSales, encaissement]);
    
    const totalExpenses = useMemo(() => expenses.reduce((acc, exp) => acc + exp.montant, 0), [expenses]);
    const finalReste = useMemo(() => reste - totalExpenses, [reste, totalExpenses]);
    const finalResult = useMemo(() => especeGerant - finalReste, [especeGerant, finalReste]);

    const movements: StockMovement[] = useMemo(() => {
        const uniqueBoissons = new Set([
            ...(lastHistoryEntry?.stockDetails.map(s => s.boisson.nom) || []),
            ...Object.keys(stockQuantities),
            ...arrivalDetails.flatMap(a => a.details.map(d => d.nom))
        ]);

        return Array.from(uniqueBoissons).map(nom => {
            const initial = lastHistoryEntry?.stockDetails.find(s => s.boisson.nom === nom)?.quantity || 0;
            
            const packagingCount = arrivalDetails.reduce((acc, a) => {
                const item = a.details.find(d => d.nom === nom);
                return acc + (item?.quantite || 0);
            }, 0);

            const arrivalUnits = arrivalDetails.reduce((acc, a) => {
                const item = a.details.find(d => d.nom === nom);
                return acc + (item?.totalUnites || 0);
            }, 0);

            const physical = stockQuantities[nom] || 0;
            const theoretical = initial + arrivalUnits;
            const sold = theoretical - physical;
            
            const boisson = stockDetails.find(s => s.boisson.nom === nom)?.boisson || 
                           lastHistoryEntry?.stockDetails.find(s => s.boisson.nom === nom)?.boisson;
            
            const unitPrice = boisson?.prix || 0;
            const type = boisson?.type || 'unite';
            const trous = boisson ? (Array.isArray(boisson.trous) ? boisson.trous[0] : boisson.trous) : undefined;

            return {
                nom,
                initial,
                arrival: packagingCount,
                arrivalUnits: arrivalUnits,
                theoretical,
                physical,
                sold,
                unitPrice,
                totalValue: sold * unitPrice,
                type,
                trous
            };
        }).filter(m => m.theoretical > 0 || m.physical > 0 || m.sold > 0);
    }, [lastHistoryEntry, stockQuantities, arrivalDetails, stockDetails]);

    const addExpense = () => {
        const montant = parseFloat(newExpenseAmount);
        if (newExpenseMotif && !isNaN(montant) && montant > 0) {
            setExpenses(prev => [...prev, { id: Date.now(), motif: newExpenseMotif, montant }]);
            setNewExpenseMotif('');
            setNewExpenseAmount('');
        } else {
            toast({ title: "Erreur", description: "Veuillez entrer un motif et un montant valide.", variant: "destructive" });
        }
    };
    
    const removeExpense = (id: number) => {
        setExpenses(prev => prev.filter(exp => exp.id !== id));
    };

    const handleCalculateFinal = () => {
        if (!managerName.trim()) {
            toast({ title: "Attention", description: "Veuillez sélectionner un gérant avant de calculer.", variant: "destructive" });
            return;
        }
        setShowFinalResult(true);
    };

    const handleSave = () => {
        if (!managerName.trim() || !showFinalResult) {
            toast({ title: "Attention", description: "Veuillez d'abord sélectionner un gérant et cliquer sur 'Calculer' avant d'enregistrer.", variant: "destructive" });
            return;
        }
        const calculationData: CalculationData = {
            date: calculationDate,
            managerName,
            managerPhone,
            oldStock: initialOldStock,
            arrivalTotal,
            generalStock,
            currentStockTotal,
            theoreticalSales,
            encaissement,
            reste,
            totalExpenses,
            finalReste,
            especeGerant,
            finalResult
        };
        onSaveResults(calculationData);
        setShowFinalResult(false);
    }
    
    const printReport = () => {
        if (!managerName.trim()) {
            toast({
                title: "Attention",
                description: "Veuillez sélectionner un gérant avant d'imprimer.",
                variant: "destructive"
            });
            return;
        }
        window.print();
    }

    const formattedDate = format(new Date(calculationDate), 'd MMMM yyyy', { locale: fr });
    const resultLabel = finalResult > 0 ? "SURPLUS" : finalResult < 0 ? "MANQUANT" : "POINT BON";
    const resultColorClass = finalResult > 0 ? 'bg-green-100 border-green-600 text-green-800' : finalResult < 0 ? 'bg-red-100 border-red-600 text-red-800' : 'bg-gray-100 border-gray-600 text-gray-800';
    
    const verificationUrl = typeof window !== 'undefined' ? `${window.location.origin}/v/${historyId}` : '';
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(verificationUrl)}`;

    return (
        <>
            <div className="hidden print:block bg-white text-black p-10 pt-16 font-sans max-w-4xl mx-auto printable-area min-h-screen security-bg relative overflow-hidden" style={{ width: '210mm' }}>
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-45 text-slate-200/50 text-[120px] font-black pointer-events-none select-none z-0 whitespace-nowrap opacity-50 uppercase border-[20px] border-slate-200/50 p-10">
                    INVENTAIRE PRO
                </div>

                <div className="relative z-10">
                    <div className="flex justify-between items-start mb-10 border-b-4 border-black pb-6">
                        <div className="flex gap-4">
                            <div className="bg-black p-2 rounded">
                                <img src={qrCodeUrl} alt="Vérification" className="w-20 h-20 invert" />
                            </div>
                            <div>
                                <div className="flex items-center gap-2 mb-1">
                                    <ShieldCheck className="h-8 w-8 text-black" />
                                    <h1 className="text-3xl font-black uppercase text-black tracking-tighter">Inventaire Pro</h1>
                                </div>
                                <p className="text-[10px] font-bold text-gray-600 uppercase tracking-widest">Certification de Gestion Cloud</p>
                                <p className="text-[10px] text-gray-800 mt-2 font-mono font-bold">VERIF-ID: {historyId}</p>
                            </div>
                        </div>
                        <div className="text-right">
                            <h2 className="text-2xl font-black uppercase text-black">{userData?.name || 'VOTRE ÉTABLISSEMENT'}</h2>
                            <p className="text-base font-bold text-gray-800 mt-1">RAPPORT OFFICIEL DU {formattedDate}</p>
                            <p className="text-base text-gray-700 mt-1">Gérant Responsable: <span className="font-bold underline">{managerName || 'Non défini'}</span></p>
                        </div>
                    </div>

                    <main>
                        <section className="mb-8">
                            <SectionTitle>RÉSUMÉ FINANCIER GLOBAL</SectionTitle>
                            <div className="grid grid-cols-2 gap-x-16 bg-gray-50/80 p-6 rounded-md border border-gray-300">
                                <div className="space-y-1">
                                    <SummaryItem label="Valeur Stock Ancien" value={initialOldStock} />
                                    <SummaryItem label="Valeur Arrivage Total" value={arrivalTotal} />
                                    <div className="my-2 border-t-2 border-gray-400"></div>
                                    <SummaryItem label="STOCK GÉNÉRAL (Total)" value={generalStock} className="font-bold text-base" />
                                    <SummaryItem label="Valeur Stock Restant" value={currentStockTotal} />
                                    <div className="my-2 border-t-2 border-gray-400"></div>
                                    <SummaryItem label="VENTE THÉORIQUE" value={theoreticalSales} className="text-lg text-black font-black" />
                                </div>
                                <div className="space-y-1">
                                    <SummaryItem label="Somme ENCAISSÉE" value={encaissement} />
                                    <SummaryItem label="Reste calculé" value={reste} />
                                    <SummaryItem label="Total des Dépenses" value={totalExpenses} />
                                    <div className="my-2 border-t-2 border-gray-400"></div>
                                    <SummaryItem label="RESTE FINAL" value={finalReste} className="font-bold" />
                                    <SummaryItem label="Espèce Gérant (Réel)" value={especeGerant} />
                                </div>
                            </div>
                            
                            <div className={`mt-8 p-8 border-[6px] rounded-xl text-center shadow-md ${resultColorClass}`}>
                                <p className="text-xs font-bold uppercase tracking-[0.2em] mb-2 text-gray-600">ÉTAT FINAL DE LA CAISSE</p>
                                <div className="text-5xl font-black tracking-tighter">
                                    {resultLabel} : {Math.abs(finalResult).toLocaleString()} FCFA
                                </div>
                            </div>
                        </section>

                        {movements.length > 0 && (
                            <section className="mb-8" style={{ breakInside: 'avoid' }}>
                                <SectionTitle>MOUVEMENTS DE STOCK (BILAN LOGISTIQUE)</SectionTitle>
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
                                        {movements.map((m, i) => (
                                            <tr key={i} className={`border-b border-black ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                                                <td className="py-1 px-2 font-bold">{m.nom}</td>
                                                <td className="text-center py-1 px-2">{m.initial}</td>
                                                <td className="text-center py-1 px-2">
                                                    {m.arrival} {getPackagingLabel(m.type, m.arrival)}
                                                </td>
                                                <td className="text-center py-1 px-2 font-bold">{m.physical}</td>
                                                <td className="text-center py-1 px-2 font-black bg-gray-100">
                                                    <div className="flex flex-col">
                                                        <span>{m.sold} {getUnitLabel(m.type, m.sold)}</span>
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

                        {arrivalDetails && arrivalDetails.length > 0 && (
                            <section className="mb-8" style={{ breakInside: 'avoid' }}>
                                <SectionTitle>DÉTAIL DES ARRIVAGES PHYSIQUES</SectionTitle>
                                {arrivalDetails.map((arrival, idx) => (
                                    <div key={arrival.id || idx} className="mb-6">
                                        <h4 className="text-sm font-bold bg-gray-200 px-3 py-1 mb-2 border-l-4 border-black">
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

                        {expenses.length > 0 && (
                            <section className="mb-8" style={{ breakInside: 'avoid' }}>
                                <SectionTitle>JUSTIFICATIFS DES DÉPENSES</SectionTitle>
                                <table className="w-full text-xs border-collapse border-2 border-black">
                                   <thead>
                                       <tr className="bg-gray-800 text-white">
                                           <th className="text-left py-2.5 px-3 font-bold uppercase border border-gray-600">Désignation</th>
                                           <th className="text-right py-2.5 px-3 font-bold uppercase border border-gray-600">Montant (FCFA)</th>
                                       </tr>
                                   </thead>
                                    <tbody>
                                        {expenses.map((exp, i) => (
                                            <tr key={exp.id} className={`border-b border-black ${i % 2 === 0 ? 'bg-white' : 'bg-gray-100'}`}>
                                                <td className="py-2.5 px-3 italic font-medium border-x border-gray-300">{exp.motif}</td>
                                                <td className="text-right py-2.5 px-3 font-black border-x border-gray-300">{exp.montant.toLocaleString()}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                    <tfoot>
                                        <tr className="bg-gray-200 border-t-2 border-black font-black">
                                            <td className="text-right py-3 px-3 text-sm uppercase">TOTAL DÉPENSES</td>
                                            <td className="text-right py-3 px-3 text-sm">{totalExpenses.toLocaleString()} FCFA</td>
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
                            Généré le {format(new Date(), 'd MMMM yyyy à HH:mm:ss', { locale: fr })} - ID Session: {historyId}
                        </p>
                    </footer>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 no-print">
                <div className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Résumé des données</CardTitle>
                            <CardDescription>
                                Date du calcul: {formattedDate}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                             <div className="space-y-2">
                                 <Label htmlFor="managerName">Nom du Gérant</Label>
                                 <Select value={managerName} onValueChange={setManagerName}>
                                    <SelectTrigger id="managerName">
                                        <SelectValue placeholder="Sélectionnez un gérant" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {managers.map(manager => (
                                            <SelectItem key={manager.id} value={manager.nom}>
                                                {manager.nom}
                                            </SelectItem>
                                        ))}
                                        <Separator className="my-1" />
                                        <div 
                                            onMouseDown={(e) => {
                                                e.preventDefault();
                                                setIsManagerFormOpen(true);
                                            }}
                                            className="relative flex cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none hover:bg-accent focus:bg-accent"
                                        >
                                            <UserPlus className="absolute left-2 h-4 w-4" />
                                            Ajouter un nouveau gérant
                                        </div>
                                    </SelectContent>
                                </Select>
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor="calculationDate">Date du Calcul</Label>
                                <Input id="calculationDate" type="date" value={calculationDate} onChange={(e) => setCalculationDate(e.target.value)} disabled={isCorrectionMode} />
                            </div>
                            <Separator />
                            <div className="flex gap-2 items-end">
                                <div className="flex-grow">
                                    <Label htmlFor="oldStockInput">Stock Ancien (FCFA)</Label>
                                    <Input type="number" id="oldStockInput" value={oldStockInput} onChange={(e) => setOldStockInput(e.target.value)} placeholder="Valeur du stock ancien..." />
                                </div>
                                <PasswordPromptDialog
                                    trigger={<Button className="no-print"><RefreshCw className="mr-2 h-4 w-4"/> Mettre à jour</Button>}
                                    onSuccess={handleUpdateOldStock}
                                    actionDescription="la mise à jour du stock ancien"
                                />
                            </div>
                            <div className="border-l-4 border-accent p-4 rounded-r-md bg-secondary/30 space-y-2">
                                <SummaryItem label="Stock Ancien" value={`${initialOldStock.toLocaleString()} FCFA`} />
                                <SummaryItem label="Arrivage Total" value={`${arrivalTotal.toLocaleString()} FCFA`} />
                                <Separator />
                                <SummaryItem label="Stock Général" value={`${generalStock.toLocaleString()} FCFA`} />
                                <SummaryItem label="Stock Restant Actuel" value={`${currentStockTotal.toLocaleString()} FCFA`} />
                                <Separator />
                                <SummaryItem label="Vente Théorique" value={`${theoreticalSales.toLocaleString()} FCFA`} />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader><CardTitle>Encaissement</CardTitle></CardHeader>
                        <CardContent>
                            <div>
                                <Label htmlFor="encaissement">Somme encaissée</Label>
                                <Input type="number" id="encaissement" value={encaissement || ''} onChange={(e) => setEncaissement(Number(e.target.value))} placeholder="Entrez la somme encaissée..." />
                            </div>
                            <div className="border-l-4 border-accent p-4 mt-4 rounded-r-md bg-secondary/30 space-y-2">
                                <SummaryItem label="Vente Théorique" value={`${theoreticalSales.toLocaleString()} FCFA`} />
                                <SummaryItem label="Somme Encaissée" value={`${encaissement.toLocaleString()} FCFA`} />
                                <Separator />
                                <SummaryItem label="Reste" value={`${reste.toLocaleString()} FCFA`} />
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <div className="space-y-6">
                    <Card>
                        <CardHeader><CardTitle>Dépenses</CardTitle></CardHeader>
                        <CardContent>
                            <form onSubmit={(e) => { e.preventDefault(); addExpense(); }} className="flex flex-col md:flex-row gap-2 mb-4 no-print">
                                <Input type="text" value={newExpenseMotif} onChange={e => setNewExpenseMotif(e.target.value)} placeholder="Motif de la dépense..." />
                                <Input type="number" value={newExpenseAmount} onChange={e => setNewExpenseAmount(e.target.value)} placeholder="Montant..." className="md:w-40" />
                                <Button type="submit" className="shrink-0">Ajouter</Button>
                            </form>
                            <div className="space-y-2 mb-4 max-h-40 overflow-y-auto pr-2">
                                {expenses.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">Aucune dépense ajoutée.</p>}
                                {expenses.map(exp => (
                                    <div key={exp.id} className="flex justify-between items-center bg-secondary/50 p-2 rounded-md">
                                        <span>{exp.motif}: {exp.montant.toLocaleString()} FCFA</span>
                                        <Button variant="ghost" size="icon" className="h-7 w-7 no-print" onClick={() => removeExpense(exp.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                                    </div>
                                ))}
                            </div>
                            <Separator className="my-4"/>
                            <SummaryItem label="Total des Dépenses" value={`${totalExpenses.toLocaleString()} FCFA`} />
                            <div className="border-l-4 border-accent p-4 mt-4 rounded-r-md bg-secondary/30 space-y-2">
                                <SummaryItem label="Reste après vente" value={`${reste.toLocaleString()} FCFA`} />
                                <SummaryItem label="Total des Dépenses" value={`${totalExpenses.toLocaleString()} FCFA`} />
                                <Separator />
                                <SummaryItem label="Reste Final" value={`${finalReste.toLocaleString()} FCFA`} />
                            </div>
                        </CardContent>
                    </Card>
                    
                    <Card>
                        <CardHeader><CardTitle>Résultat Final</CardTitle></CardHeader>
                        <CardContent>
                            <div className="flex gap-2 items-end">
                                <div className="flex-grow">
                                    <Label htmlFor="especeGerant">Espèce disponible chez le gérant</Label>
                                    <Input
                                        type="number"
                                        id="especeGerant"
                                        value={especeGerant || ''}
                                        onChange={(e) => setEspeceGerant(Number(e.target.value))}
                                    />
                                </div>
                                <Button onClick={handleCalculateFinal} className="no-print">Calculer</Button>
                            </div>
                            {showFinalResult && (
                                <div className="mt-4 text-center p-4 rounded-md bg-secondary/30 space-y-4">
                                    <div>
                                        <h3 className="font-semibold text-lg">Résultat Final pour {managerName}</h3>
                                        <p className="text-muted-foreground">
                                            {finalResult > 0 ? "Le gérant a un SURPLUS de:" : finalResult < 0 ? "Le gérant a un MANQUANT de:" : "Le point est BON. Le gérant a remis le montant exact."}
                                        </p>
                                        <div className={`text-3xl font-bold mt-2 ${finalResult > 0 ? 'text-green-600' : finalResult < 0 ? 'text-destructive' : 'text-primary'}`}>
                                            {Math.abs(finalResult).toLocaleString()} FCFA
                                        </div>
                                    </div>
                                    
                                    <div className="pt-4 border-t">
                                        <h4 className="text-sm font-bold uppercase flex items-center justify-center gap-2 mb-2">
                                            <PackageSearch className="h-4 w-4" /> Bilan Logistique (Vendus Réels)
                                        </h4>
                                        <div className="max-h-60 overflow-y-auto border rounded-md">
                                            <Table>
                                                <TableHeader>
                                                    <TableRow>
                                                        <TableHead className="text-[10px] py-1">Boisson</TableHead>
                                                        <TableHead className="text-[10px] py-1 text-center">Vendus (bt.)</TableHead>
                                                        <TableHead className="text-[10px] py-1 text-right">Valeur</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {movements.map((m, i) => (
                                                        <TableRow key={i}>
                                                            <TableCell className="text-[10px] py-1 font-medium">{m.nom}</TableCell>
                                                            <TableCell className="text-[10px] py-1 text-center bg-blue-50">
                                                                <div className="flex flex-col">
                                                                    <span className="font-bold text-blue-600">{m.sold} {getUnitLabel(m.type, m.sold)}</span>
                                                                    <span className="text-[8px] italic text-muted-foreground">{getSmartComment(m.sold, m.trous)}</span>
                                                                </div>
                                                            </TableCell>
                                                            <TableCell className="text-[10px] py-1 text-right">{m.totalValue.toLocaleString()}</TableCell>
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </CardContent>
                        <CardFooter className="flex justify-end gap-2 no-print">
                            <Button onClick={handleSave}>
                                <Save className="mr-2 h-4 w-4" />
                                {isCorrectionMode ? 'Enregistrer la Correction' : 'Enregistrer les Résultats'}
                            </Button>
                            <Button variant="outline" onClick={printReport}><Printer className="mr-2 h-4 w-4" />Imprimer le Rapport</Button>
                        </CardFooter>
                    </Card>
                </div>
            </div>
            <ManagerForm 
                isOpen={isManagerFormOpen} 
                setIsOpen={setIsManagerFormOpen}
                onManagerAdded={(newManagerName) => {
                    setManagerName(newManagerName);
                }}
            />
        </>
    );
}