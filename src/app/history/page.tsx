"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { collection, onSnapshot, query, orderBy, doc, deleteDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle, DrawerClose } from "@/components/ui/drawer";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter as TableFoot } from "@/components/ui/table";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ArrowLeft, Eye, Trash2, Pencil, History as HistoryIcon, ScrollText, PlusCircle, MinusCircle, ArrowRight, PackagePlus, PackageMinus, PackageSearch, Printer, Search, Calendar, User as UserIcon, X, ShieldCheck, TrendingUp } from "lucide-react";
import { HistoryEntry, ChangeLog } from "@/lib/types";
import { Separator } from "@/components/ui/separator";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { format, formatDistanceToNow, startOfDay, endOfDay } from 'date-fns';
import { fr } from 'date-fns/locale';
import { useMediaQuery } from "@/hooks/use-media-query";
import PasswordPromptDialog from "@/components/PasswordPromptDialog";

const SIGNATURE_URL = "https://fhdpgpaocx7ivlk7.public.blob.vercel-storage.com/SIGNAT-08SL5SuGl7H74nF2WNIJK1AQ2wWTnT.png";

const SummaryItem = ({ label, value, className = '' }: { label: string, value: string, className?: string }) => (
    <div className={`flex justify-between items-center py-2 ${className}`}>
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold">{value}</span>
    </div>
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

export default function HistoryPage() {
    const [history, setHistory] = useState<HistoryEntry[]>([]);
    const [selectedEntry, setSelectedEntry] = useState<HistoryEntry | null>(null);
    const { user } = useAuth();
    const [isLoading, setIsLoading] = useState(true);
    const [entryToDelete, setEntryToDelete] = useState<HistoryEntry | null>(null);
    const [isDeletePasswordPromptOpen, setIsDeletePasswordPromptOpen] = useState(false);
    
    // Filtres
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [searchManager, setSearchManager] = useState("");

    const router = useRouter();
    const searchParams = useSearchParams();
    const targetId = searchParams.get('id');
    const { toast } = useToast();
    const [isDetailsOpen, setIsDetailsOpen] = useState(false);
    const isDesktop = useMediaQuery("(min-width: 768px)");

    useEffect(() => {
        if (!user) {
            setIsLoading(false);
            return;
        };

        const historyColRef = collection(db, 'users', user.uid, 'history');
        const q = query(historyColRef, orderBy('date', 'desc'));

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const historyData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as HistoryEntry));
            setHistory(historyData);
            setIsLoading(false);
            
            // If targetId is provided in URL, open details automatically
            if (targetId && !isDetailsOpen) {
                const entry = historyData.find(h => h.id === targetId);
                if (entry) {
                    setSelectedEntry(entry);
                    setIsDetailsOpen(true);
                }
            }
        }, (error) => {
            console.error("Erreur de lecture de l'historique:", error);
            setIsLoading(false);
        });

        return () => unsubscribe();
    }, [user, targetId]);

    const filteredHistory = useMemo(() => {
        return history.filter(entry => {
            const entryDate = startOfDay(new Date(entry.date));
            const start = startDate ? startOfDay(new Date(startDate)) : null;
            const end = endDate ? endOfDay(new Date(endDate)) : null;
            
            const dateMatch = (!start || entryDate >= start) && (!end || entryDate <= end);
            const managerMatch = !searchManager || entry.managerName.toLowerCase().includes(searchManager.toLowerCase());
            
            return dateMatch && managerMatch;
        });
    }, [history, startDate, endDate, searchManager]);

    const clearFilters = () => {
        setStartDate("");
        setEndDate("");
        setSearchManager("");
    };

    const handleDelete = async () => {
        if (!user || !entryToDelete) return;
        try {
            const docRef = doc(db, 'users', user.uid, 'history', entryToDelete.id);
            await deleteDoc(docRef);
            toast({ title: "Succès", description: "Enregistrement supprimé de l'historique." });
        } catch (error: any) {
            toast({ title: "Erreur", description: "Impossible de supprimer l'enregistrement.", variant: "destructive" });
        } finally {
            setEntryToDelete(null); 
        }
    };
    
    const handleRecharge = (entry: HistoryEntry) => {
        sessionStorage.setItem('correctionData', JSON.stringify(entry));
        toast({ title: "Mode Correction", description: `Rechargement de l'inventaire du ${format(new Date(entry.date), 'd MMMM yyyy', { locale: fr })}.`});
        router.push('/dashboard');
    }
    
    const openDetails = (entry: HistoryEntry) => {
        setSelectedEntry(entry);
        setIsDetailsOpen(true);
    };

    return (
        <>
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
                    <h1 className="text-4xl font-bold font-headline">Historique Inventaire Pro</h1>
                    <p className="text-lg mt-2">Consultez les rapports certifiés du réseau.</p>
                </div>
            </header>
            <main className="container mx-auto p-4 md:p-8">
                <Card className="mb-6 no-print">
                    <CardHeader className="pb-3">
                        <CardTitle className="text-xl flex items-center gap-2">
                            <Search className="h-5 w-5" /> Filtres de recherche
                        </CardTitle>
                        <CardDescription>Affinez la liste par date ou par gérant.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                            <div className="space-y-2">
                                <Label htmlFor="startDate" className="flex items-center gap-2">
                                    <Calendar className="h-4 w-4" /> Du
                                </Label>
                                <Input 
                                    id="startDate" 
                                    type="date" 
                                    value={startDate} 
                                    onChange={(e) => setStartDate(e.target.value)} 
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="endDate" className="flex items-center gap-2">
                                    <Calendar className="h-4 w-4" /> Au
                                </Label>
                                <Input 
                                    id="endDate" 
                                    type="date" 
                                    value={endDate} 
                                    onChange={(e) => setEndDate(e.target.value)} 
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="manager" className="flex items-center gap-2">
                                    <UserIcon className="h-4 w-4" /> Gérant
                                </Label>
                                <Input 
                                    id="manager" 
                                    placeholder="Nom du gérant..." 
                                    value={searchManager} 
                                    onChange={(e) => setSearchManager(e.target.value)} 
                                />
                            </div>
                            <div className="flex gap-2">
                                <Button 
                                    variant="outline" 
                                    className="flex-1" 
                                    onClick={clearFilters}
                                    disabled={!startDate && !endDate && !searchManager}
                                >
                                    <X className="mr-2 h-4 w-4" /> Réinitialiser
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <div className="flex justify-between items-center">
                            <div>
                                <CardTitle>Enregistrements Certifiés</CardTitle>
                                <CardDescription>
                                    {filteredHistory.length} inventaire(s) trouvé(s)
                                </CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        {isLoading ? (
                            <p className="text-center text-muted-foreground py-12">Chargement de l'historique...</p>
                        ) : filteredHistory.length === 0 ? (
                            <div className="text-center text-muted-foreground py-12">
                                <p>Aucun inventaire trouvé pour ces critères.</p>
                                {(startDate || endDate || searchManager) && (
                                    <Button variant="link" onClick={clearFilters}>Effacer les filtres</Button>
                                )}
                            </div>
                        ) : (
                            <div className="border rounded-md overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Date & Statut</TableHead>
                                            <TableHead>Gérant</TableHead>
                                            <TableHead>Résultat</TableHead>
                                            <TableHead className="text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {filteredHistory.map(entry => (
                                            <TableRow key={entry.id}>
                                                <TableCell className="whitespace-nowrap">
                                                    <div className="flex flex-col">
                                                        <span className="font-medium">{format(new Date(entry.date), 'd MMMM yyyy', { locale: fr })}</span>
                                                        {entry.modifieLe && (
                                                             <Badge variant="outline" className="w-fit mt-1">
                                                                <HistoryIcon className="h-3 w-3 mr-1" />
                                                                Corrigé {formatDistanceToNow(new Date(entry.modifieLe), { locale: fr, addSuffix: true })}
                                                            </Badge>
                                                        )}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="whitespace-nowrap">{entry.managerName}</TableCell>
                                                <TableCell className={`whitespace-nowrap font-bold ${entry.finalResult > 0 ? 'text-green-600' : entry.finalResult < 0 ? 'text-destructive' : ''}`}>
                                                    {entry.finalResult > 0 ? `Surplus ${entry.finalResult.toLocaleString()} F` : entry.finalResult < 0 ? `Manquant ${Math.abs(entry.finalResult).toLocaleString()} F` : 'Point Bon'}
                                                </TableCell>
                                                <TableCell className="text-right space-x-1 whitespace-nowrap">
                                                    <Button variant="outline" size="sm" onClick={() => openDetails(entry)}>
                                                        <Eye className="mr-2 h-4 w-4" /> Détails
                                                    </Button>
                                                    <PasswordPromptDialog
                                                        trigger={
                                                            <Button variant="outline" size="sm">
                                                                <Pencil className="mr-2 h-4 w-4" /> Corriger
                                                            </Button>
                                                        }
                                                        onSuccess={() => handleRecharge(entry)}
                                                        actionDescription={`la correction de l'inventaire du ${format(new Date(entry.date), 'd MMMM yyyy', { locale: fr })}`}
                                                    />
                                                     <Link href={`/history/${entry.id}/print`} target="_blank" rel="noopener noreferrer">
                                                        <Button variant="outline" size="sm">
                                                            <Printer className="mr-2 h-4 w-4" /> Imprimer
                                                        </Button>
                                                    </Link>
                                                    <AlertDialog>
                                                        <AlertDialogTrigger asChild>
                                                            <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                                                                <Trash2 className="h-4 w-4" />
                                                            </Button>
                                                        </AlertDialogTrigger>
                                                        <AlertDialogContent>
                                                            <AlertDialogHeader>
                                                                <AlertDialogTitle>Êtes-vous absolument sûr?</AlertDialogTitle>
                                                                <AlertDialogDescription>
                                                                    Cette action est irréversible. Pour confirmer, tapez "DELETE" ci-dessous.
                                                                </AlertDialogDescription>
                                                            </AlertDialogHeader>
                                                            <AlertDialogFooter>
                                                                <AlertDialogCancel>Annuler</AlertDialogCancel>
                                                                <AlertDialogAction onClick={() => { setEntryToDelete(entry); setIsDeletePasswordPromptOpen(true); }}>
                                                                    Continuer
                                                                </AlertDialogAction>
                                                            </AlertDialogFooter>
                                                        </AlertDialogContent>
                                                    </AlertDialog>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </main>

            <footer className="bg-primary/5 py-8 no-print border-t">
                <div className="container mx-auto px-4 text-center text-muted-foreground">
                    <p className="font-bold">Service Client : +229 0161170017</p>
                </div>
            </footer>

            {entryToDelete && (
                <PasswordPromptDialog
                    isOpen={isDeletePasswordPromptOpen}
                    setIsOpen={setIsDeletePasswordPromptOpen}
                    onSuccess={handleDelete}
                    actionDescription={`la suppression de l'inventaire du ${format(new Date(entryToDelete.date), 'd MMMM yyyy', { locale: fr })}`}
                    requireConfirmation
                    confirmationText="DELETE"
                />
            )}

            <HistoryDetails
                isOpen={isDetailsOpen}
                setIsOpen={setIsDetailsOpen}
                entry={selectedEntry}
                isDesktop={isDesktop}
            />
        </>
    );
}

const renderChange = (change: ChangeLog) => {
    switch (change.type) {
        case 'stock':
            return <>Stock <strong>{change.champ}</strong> modifié : <span className="font-mono">{change.ancienneValeur}</span> <ArrowRight className="inline h-3 w-3 mx-1" /> <span className="font-mono">{change.nouvelleValeur}</span></>;
        case 'expense_added':
            return <>Dépense ajoutée : <strong>{change.champ}</strong> ({Number(change.nouvelleValeur).toLocaleString()} FCFA)</>;
        case 'expense_removed':
            return <>Dépense supprimée : <strong>{change.champ}</strong> ({Number(change.ancienneValeur).toLocaleString()} FCFA)</>;
        case 'arrival_added':
            return <>Arrivage ajouté : <strong>{change.champ}</strong> (x{change.nouvelleValeur})</>;
        case 'arrival_removed':
            return <>Arrivage supprimé : <strong>{change.champ}</strong> (x{change.ancienneValeur})</>;
        case 'arrival_modified':
            return <>Arrivage <strong>{change.champ}</strong> modifié : <span className="font-mono">x{change.ancienneValeur}</span> <ArrowRight className="inline h-3 w-3 mx-1" /> <span className="font-mono">x{change.nouvelleValeur}</span></>;
        case 'field':
            const formatValue = (value: any) => typeof value === 'number' ? `${Number(value).toLocaleString()} FCFA` : String(value);
            return <>{change.champ} modifié : <span className="text-destructive line-through">{formatValue(change.ancienneValeur)}</span> <ArrowRight className="inline h-3 w-3 mx-1" /> <span className="text-green-600 font-semibold">{formatValue(change.nouvelleValeur)}</span></>;
        default:
             return <>{change.champ}: {String(change.ancienneValeur)} ➔ {String(change.nouvelleValeur)}</>;
    }
};

const getChangeIcon = (change: ChangeLog) => {
    switch (change.type) {
        case 'expense_added':
            return <PlusCircle className="h-4 w-4 text-green-600" />;
        case 'expense_removed':
            return <MinusCircle className="h-4 w-4 text-destructive" />;
        case 'arrival_added':
            return <PackagePlus className="h-4 w-4 text-blue-600" />;
        case 'arrival_removed':
            return <PackageMinus className="h-4 w-4 text-orange-600" />;
        case 'arrival_modified':
            return <PackageSearch className="h-4 w-4 text-purple-600" />;
        default:
            return <Pencil className="h-4 w-4 text-muted-foreground" />;
    }
};

interface HistoryDetailsProps {
    isOpen: boolean;
    setIsOpen: (open: boolean) => void;
    entry: HistoryEntry | null;
    isDesktop: boolean;
}

function HistoryDetails({ isOpen, setIsOpen, entry, isDesktop }: HistoryDetailsProps) {
    if (!entry) return null;
    
    const title = `Détails du ${format(new Date(entry.date), 'd MMMM yyyy', { locale: fr })}`;
    const description = `Gérant: ${entry.managerName}`;

    if (isDesktop) {
        return (
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
                <DialogContent className="max-w-5xl">
                    <DialogHeader>
                        <DialogTitle>{title}</DialogTitle>
                        <DialogDescription>{description}</DialogDescription>
                    </DialogHeader>
                    <HistoryDetailsContent entry={entry} />
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsOpen(false)}>Fermer</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        );
    }
    
    return (
        <Drawer open={isOpen} onOpenChange={setIsOpen}>
            <DrawerContent>
                <DrawerHeader className="text-left">
                    <DrawerTitle>{title}</DrawerTitle>
                    <DialogDescription>{description}</DialogDescription>
                </DrawerHeader>
                <div className="px-4">
                    <HistoryDetailsContent entry={entry} />
                </div>
                <DrawerFooter className="pt-2">
                    <DrawerClose asChild>
                        <Button variant="outline">Fermer</Button>
                    </DrawerClose>
                </DrawerFooter>
            </DrawerContent>
        </Drawer>
    );
}

function HistoryDetailsContent({ entry }: { entry: HistoryEntry }) {
    return (
        <div className="max-h-[70vh] overflow-y-auto p-1 pr-4 security-bg relative">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-45 text-slate-200/50 text-6xl font-black pointer-events-none select-none z-0 whitespace-nowrap opacity-30 uppercase p-10">
                INVENTAIRE PRO
            </div>

            <Accordion type="multiple" collapsible className="w-full relative z-10" defaultValue={['summary', 'movements']}>
                <AccordionItem value="summary">
                    <AccordionTrigger className="text-lg font-semibold">Résumé des Calculs</AccordionTrigger>
                    <AccordionContent className="space-y-2 pr-2">
                        <SummaryItem label="Stock Ancien" value={`${entry.oldStock.toLocaleString()} FCFA`} />
                        <SummaryItem label="Arrivage Total" value={`${entry.arrivalTotal.toLocaleString()} FCFA`} />
                        <Separator />
                        <SummaryItem label="Stock Général" value={`${entry.generalStock.toLocaleString()} FCFA`} />
                        <SummaryItem label="Stock Restant" value={`${entry.currentStockTotal.toLocaleString()} FCFA`} />
                        <Separator />
                        <SummaryItem label="Vente Théorique" value={`${entry.theoreticalSales.toLocaleString()} FCFA`} />
                        <SummaryItem label="Somme Encaissée" value={`${entry.encaissement.toLocaleString()} FCFA`} />
                        <SummaryItem label="Reste" value={`${entry.reste.toLocaleString()} FCFA`} />
                        <SummaryItem label="Total des Dépenses" value={`${entry.totalExpenses.toLocaleString()} FCFA`} />
                        <Separator />
                        <SummaryItem label="Reste Final" value={`${entry.finalReste.toLocaleString()} FCFA`} />
                        <SummaryItem label="Espèce disponible (gérant)" value={`${entry.especeGerant.toLocaleString()} FCFA`} />
                        <Separator />
                         <div className={`text-xl font-bold mt-2 p-4 rounded-md text-center ${entry.finalResult > 0 ? 'bg-green-100 text-green-800 border border-green-600' : entry.finalResult < 0 ? 'bg-red-100 text-red-800 border border-red-600' : 'bg-secondary text-secondary-foreground'}`}>
                            {entry.finalResult > 0 ? "SURPLUS" : entry.finalResult < 0 ? "MANQUANT" : "POINT BON"} : {Math.abs(entry.finalResult).toLocaleString()} FCFA
                        </div>
                    </AccordionContent>
                </AccordionItem>

                {entry.movements && entry.movements.length > 0 && (
                    <AccordionItem value="movements">
                        <AccordionTrigger className="text-lg font-semibold">
                            <div className="flex items-center gap-2">
                                <TrendingUp className="h-5 w-5" /> Bilan Logistique (Flux de Sortie)
                            </div>
                        </AccordionTrigger>
                        <AccordionContent>
                            <div className="border rounded-md overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow className="bg-muted/50">
                                            <TableHead className="text-xs">Boisson</TableHead>
                                            <TableHead className="text-xs text-center">Initial (bt.)</TableHead>
                                            <TableHead className="text-xs text-center">Entrées</TableHead>
                                            <TableHead className="text-xs text-center">Reste (bt.)</TableHead>
                                            <TableHead className="text-xs text-center bg-primary/10">Vendus (bt.)</TableHead>
                                            <TableHead className="text-xs text-right">Valeur</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {entry.movements.map((m, i) => (
                                            <TableRow key={i}>
                                                <TableCell className="text-xs font-medium">{m.nom}</TableCell>
                                                <TableCell className="text-xs text-center">{m.initial}</TableCell>
                                                <TableCell className="text-xs text-center">
                                                    {m.arrival} {getPackagingLabel(m.type, m.arrival)}
                                                </TableCell>
                                                <TableCell className="text-xs text-center font-bold">{m.physical}</TableCell>
                                                <TableCell className="text-xs text-center bg-blue-50">
                                                    <div className="flex flex-col">
                                                        <span className="font-black text-blue-600">{m.sold} {getUnitLabel(m.type, m.sold)}</span>
                                                        <span className="text-[9px] italic text-muted-foreground">{getSmartComment(m.sold, m.trous)}</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-xs text-right">{m.totalValue.toLocaleString()} F</TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                )}
                
                {(entry.modificationLog && entry.modificationLog.length > 0) && (
                    <AccordionItem value="audit-log">
                        <AccordionTrigger className="text-lg font-semibold">
                            <div className="flex items-center gap-2">
                                <ScrollText /> Journal des Modifications
                            </div>
                        </AccordionTrigger>
                        <AccordionContent>
                            <div className="space-y-4">
                                {entry.modificationLog.slice().reverse().map((log, index) => (
                                    <div key={index} className="border p-4 rounded-md bg-secondary/50">
                                        <h4 className="font-semibold text-base mb-2">
                                            Correction du {format(new Date(log.dateModification), 'd MMMM yyyy à HH:mm', { locale: fr })}
                                        </h4>
                                        <ul className="space-y-2 text-sm">
                                            {log.changements.map((change, cIndex) => (
                                                <li key={cIndex} className="flex items-start gap-3">
                                                    <div className="pt-0.5">{getChangeIcon(change)}</div>
                                                    <span className="flex-1">{renderChange(change)}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                ))}
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                )}

                <AccordionItem value="stock">
                    <AccordionTrigger className="text-lg font-semibold">Détails du Stock Restant</AccordionTrigger>
                    <AccordionContent>
                       <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Boisson</TableHead>
                                    <TableHead>Quantité (bt.)</TableHead>
                                    <TableHead className="text-right">Valeur</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {entry.stockDetails.map((item, i) => (
                                    <TableRow key={i}>
                                        <TableCell>{item.boisson.nom}</TableCell>
                                        <TableCell>{item.quantity}</TableCell>
                                        <TableCell className="text-right">{item.value.toLocaleString()} FCFA</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                            <TableFoot>
                                <TableRow>
                                    <TableCell colSpan={2} className="font-bold text-base">Total Stock</TableCell>
                                    <TableCell className="text-right font-bold text-base">{entry.currentStockTotal.toLocaleString()} FCFA</TableCell>
                                </TableRow>
                            </TableFoot>
                        </Table>
                    </AccordionContent>
                </AccordionItem>

                <AccordionItem value="arrivals">
                     <AccordionTrigger className="text-lg font-semibold">Détails des Arrivages</AccordionTrigger>
                     <AccordionContent>
                        {entry.arrivalDetails.length === 0 ? <p>Aucun arrivage pour cette période.</p> :
                            entry.arrivalDetails.map(arrival => (
                                <div key={arrival.id} className="mb-4 border p-4 rounded-md">
                                    <h4 className="font-semibold mb-2">Arrivage du {format(new Date(arrival.date), 'd MMMM yyyy', { locale: fr })} - Total: {arrival.total.toLocaleString()} FCFA</h4>
                                    <Table>
                                        <TableHeader><TableRow><TableHead>Boisson</TableHead><TableHead>Quantité Arrivée</TableHead><TableHead className="text-right">Valeur</TableHead></TableRow></TableHeader>
                                        <TableBody>
                                            {arrival.details.map((d, i) => (
                                                <TableRow key={i}>
                                                    <TableCell>{d.nom}</TableCell>
                                                    <TableCell>
                                                        {d.quantite} {getPackagingLabel(d.type || 'casier', d.quantite)} ({d.unitesParEmballage || 0} trous)
                                                    </TableCell>
                                                    <TableCell className="text-right">{d.valeur.toLocaleString()} FCFA</TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>
                            ))
                        }
                     </AccordionContent>
                </AccordionItem>

                <AccordionItem value="expenses">
                    <AccordionTrigger className="text-lg font-semibold">Détails des Dépenses</AccordionTrigger>
                    <AccordionContent>
                        <Table>
                            <TableHeader><TableRow><TableHead>Motif</TableHead><TableHead className="text-right">Montant</TableHead></TableRow></TableHeader>
                            <TableBody>
                                {entry.expenseDetails.map(exp => <TableRow key={exp.id}><TableCell>{exp.motif}</TableCell><TableCell className="text-right">{exp.montant.toLocaleString()} FCFA</TableCell></TableRow>)}
                            </TableBody>
                             <TableFoot>
                                <TableRow>
                                    <TableCell className="font-bold text-base">Total Dépenses</TableCell>
                                    <TableCell className="text-right font-bold text-base">{entry.totalExpenses.toLocaleString()} FCFA</TableCell>
                                </TableRow>
                            </TableFoot>
                        </Table>
                    </AccordionContent>
                </AccordionItem>
            </Accordion>
            
            <div className="mt-10 flex flex-col items-center border-t-2 border-double border-black pt-8">
                <p className="font-bold underline uppercase text-xs mb-4">AUTHENTICITÉ CERTIFIÉE INVENTAIRE PRO</p>
                <img 
                    src={SIGNATURE_URL}
                    alt="Sceau officiel"
                    className="h-auto max-h-24 w-auto object-contain block"
                />
            </div>
        </div>
    );
}
