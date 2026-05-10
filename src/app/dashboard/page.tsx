"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { doc, getDocs, setDoc, onSnapshot, collection, query, orderBy, limit, writeBatch, Timestamp, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import StockTab from "@/components/stock-tab";
import ArrivalTab from "@/components/arrival-tab";
import CalculationsTab from "@/components/calculations-tab";
import { useToast } from "@/hooks/use-toast";
import { useBoissons } from "@/hooks/useBoissons";
import { Button } from "@/components/ui/button";
import { Settings, History, LogOut, LifeBuoy, Home, AlertTriangle, Users, BarChart2, Menu, User, KeyRound, SlidersHorizontal, Palette, ShoppingCart, Archive, TrendingUp, Eye } from "lucide-react";
import { auth } from '@/lib/firebase';
import type { StockItem } from "@/components/stock-tab";
import type { ArrivalItem } from "@/components/arrival-tab";
import type { Expense } from "@/components/calculations-tab";
import type { CalculationData, HistoryEntry, UserData, ChangeLog, Modification, StockMovement } from "@/lib/types";
import { addDays, isBefore, format } from 'date-fns';
import { fr } from 'date-fns/locale';
import HelpDialog from "@/components/HelpDialog";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useManagers } from "@/hooks/useManagers";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from "firebase/auth";
import PasswordPromptDialog from "@/components/PasswordPromptDialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useSubscriptionStatus } from "@/hooks/useSubscriptionStatus";
import { ToastAction } from "@/components/ui/toast";
import { useRouter } from "next/navigation";


function AccountDialog({ isOpen, setIsOpen, user, userData }: { isOpen: boolean, setIsOpen: (open: boolean) => void, user: any, userData: any }) {
    const [name, setName] = useState(userData?.name || '');
    const [font, setFont] = useState(userData?.preferences?.font || 'font-body');
    const [isPasswordDialogOpen, setIsPasswordDialogOpen] = useState(false);
    const { toast } = useToast();

    const { isSubscriptionActive, planName, expiryText, isTrial } = useSubscriptionStatus();

    useEffect(() => {
        if (userData) {
            setName(userData.name || '');
            setFont(userData.preferences?.font || 'font-body');
        }
    }, [userData]);

    const handleSave = async () => {
        if (!user) {
            toast({ title: "Erreur", description: "Utilisateur non trouvé.", variant: "destructive" });
            return;
        }
        if (!name.trim()) {
            toast({ title: "Erreur", description: "Le nom ne peut pas être vide.", variant: "destructive" });
            return;
        }

        const userDocRef = doc(db, 'users', user.uid);
        try {
            await updateDoc(userDocRef, { 
                name: name.trim(),
                preferences: {
                    ...userData.preferences,
                    font: font,
                }
            });
            toast({ title: "Succès", description: "Votre profil a été mis à jour." });
            setIsOpen(false);
        } catch (error: any) {
            console.error("Error updating profile:", error);
            toast({ title: "Erreur", description: "Impossible de mettre à jour le profil.", variant: "destructive" });
        }
    };
    
    const handleOpenPasswordDialog = () => {
        setIsOpen(false);
        setIsPasswordDialogOpen(true);
    }

    return (
        <>
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Mon Compte</DialogTitle>
                        <DialogDescription>Gérez les informations de votre profil et vos préférences.</DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="space-y-2">
                            <Label>Email</Label>
                            <Input value={user?.email || ''} disabled />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="name">Nom d'affichage</Label>
                            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="font-select">Police de l'application</Label>
                            <Select value={font} onValueChange={setFont}>
                                <SelectTrigger id="font-select">
                                    <SelectValue placeholder="Choisir une police" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="font-body"><span className="font-body">Défaut (PT Sans)</span></SelectItem>
                                    <SelectItem value="font-lato"><span className="font-lato">Simple (Lato)</span></SelectItem>
                                    <SelectItem value="font-roboto"><span className="font-roboto">Moderne (Roboto)</span></SelectItem>
                                    <SelectItem value="font-poppins"><span className="font-poppins">Arrondie (Poppins)</span></SelectItem>
                                    <SelectItem value="font-merriweather"><span className="font-merriweather">Classique (Merriweather)</span></SelectItem>
                                    <SelectItem value="font-playfair"><span className="font-playfair">Élégante (Playfair)</span></SelectItem>
                                    <SelectItem value="font-lobster"><span className="font-lobster">Signature (Lobster)</span></SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        
                        <Separator />

                        <div className="space-y-2">
                            <Label>Statut de l'abonnement</Label>
                            <Card className="bg-secondary/50">
                                <CardContent className="p-4">
                                    <div className="flex justify-between items-center">
                                        <span className={`font-semibold ${isSubscriptionActive ? (isTrial ? 'text-yellow-600 dark:text-yellow-400' : 'text-green-600 dark:text-green-400') : 'text-destructive'}`}>
                                            {planName}
                                        </span>
                                        <Badge variant={isSubscriptionActive ? "secondary" : "destructive"} className={`${isSubscriptionActive && 'bg-green-100 text-green-800 dark:bg-green-800/20 dark:text-green-300'}`}>
                                            {isSubscriptionActive ? "Actif" : "Expiré"}
                                        </Badge>
                                    </div>
                                    <p className="text-sm text-muted-foreground mt-1">{expiryText}</p>
                                </CardContent>
                            </Card>
                        </div>
                        
                        <div className="pt-4">
                             <Button variant="outline" onClick={handleOpenPasswordDialog} className="w-full">
                                <KeyRound className="mr-2 h-4 w-4" />
                                Changer mon mot de passe
                             </Button>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsOpen(false)}>Annuler</Button>
                        <Button onClick={handleSave}>Enregistrer</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <PasswordChangeDialog
                isOpen={isPasswordDialogOpen}
                setIsOpen={setIsPasswordDialogOpen}
                user={user}
            />
        </>
    );
}


function PasswordChangeDialog({ isOpen, setIsOpen, user }: { isOpen: boolean, setIsOpen: (open: boolean) => void, user: any }) {
    const [oldPassword, setOldPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const { toast } = useToast();

    const handlePasswordChange = async () => {
        if (!user || !user.email) {
            toast({ title: "Erreur", description: "Session utilisateur invalide.", variant: "destructive" });
            return;
        }
        if (!oldPassword || !newPassword || !confirmPassword) {
            toast({ title: "Erreur", description: "Veuillez remplir tous les champs.", variant: "destructive" });
            return;
        }
        if (newPassword !== confirmPassword) {
            toast({ title: "Erreur", description: "Les nouveaux mots de passe ne correspondent pas.", variant: "destructive" });
            return;
        }
        if (newPassword.length < 6) {
             toast({ title: "Erreur", description: "Le nouveau mot de passe doit contenir au moins 6 caractères.", variant: "destructive" });
            return;
        }
        
        setIsSaving(true);
        
        try {
            const credential = EmailAuthProvider.credential(user.email, oldPassword);
            await reauthenticateWithCredential(user, credential);
            
            await updatePassword(user, newPassword);

            toast({ title: "Succès", description: "Votre mot de passe a été mis à jour." });
            setIsOpen(false);
            setOldPassword('');
            setNewPassword('');
            setConfirmPassword('');

        } catch (error: any) {
            console.error("Error changing password:", error);
            let errorMessage = "Une erreur est survenue.";
            if (error.code === 'auth/wrong-password') {
                errorMessage = "L'ancien mot de passe est incorrect.";
            } else if (error.code === 'auth/weak-password') {
                errorMessage = "Le nouveau mot de passe est trop faible.";
            }
            toast({ title: "Échec de la modification", description: errorMessage, variant: "destructive" });
        } finally {
            setIsSaving(false);
        }
    };
    
    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Changer le mot de passe</DialogTitle>
                    <DialogDescription>Pour des raisons de sécurité, veuillez confirmer votre ancien mot de passe.</DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="oldPassword">Ancien mot de passe</Label>
                        <Input id="oldPassword" type="password" value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} />
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="newPassword">Nouveau mot de passe</Label>
                        <Input id="newPassword" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="confirmPassword">Confirmer le nouveau mot de passe</Label>
                        <Input id="confirmPassword" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setIsOpen(false)} disabled={isSaving}>Annuler</Button>
                    <Button onClick={handlePasswordChange} disabled={isSaving}>
                        {isSaving ? 'Enregistrement...' : 'Enregistrer'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

const StatCard = ({ title, value, icon: Icon, color = "text-primary" }: { title: string, value: string, icon: React.ElementType, color?: string }) => (
    <Card className="hover:shadow-lg transition-shadow duration-300 animate-fade-in-up">
        <CardContent className="p-4 flex items-center gap-4">
            <div className={`p-3 rounded-lg bg-primary/10 ${color}`}>
                <Icon className="h-8 w-8" />
            </div>
            <div>
                <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
                <p className="text-2xl font-bold">{value}</p>
            </div>
        </CardContent>
    </Card>
);

interface CountdownDuration {
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
}

function SubscriptionCountdown() {
    const { status, expiryDate } = useSubscriptionStatus();
    const [timeLeft, setTimeLeft] = useState<CountdownDuration | null>(null);

    useEffect(() => {
        if (status === 'expired' || !expiryDate) {
            setTimeLeft(null);
            return;
        }

        const calculateTimeLeft = () => {
            const now = new Date();
            const difference = expiryDate.getTime() - now.getTime();

            if (difference > 0) {
                const totalDays = Math.floor(difference / (1000 * 60 * 60 * 24));
                setTimeLeft({
                    days: totalDays,
                    hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
                    minutes: Math.floor((difference / 1000 / 60) % 60),
                    seconds: Math.floor((difference / 1000) % 60),
                });
            } else {
                setTimeLeft(null); 
            }
        };

        calculateTimeLeft();
        const timer = setInterval(calculateTimeLeft, 1000);

        return () => clearInterval(timer);
    }, [status, expiryDate]);

    if (status === 'expired' || !timeLeft) {
        return (
             <div className="mt-2">
                <Badge variant="destructive" className="text-lg py-1 px-3">Abonnement Expiré</Badge>
            </div>
        );
    }
    
    const formatPart = (part: number | undefined) => (part ?? 0).toString().padStart(2, '0');

    return (
        <div className="mt-4 text-center">
            <Badge variant="secondary" className="mb-3 text-base">{status === 'trial' ? 'Période d\'essai restante' : 'Temps d\'abonnement restant'}</Badge>
            <div className="flex justify-center items-baseline gap-x-2 md:gap-x-4">
                <div className="flex flex-col items-center">
                    <span className="text-3xl md:text-4xl font-bold">{timeLeft.days}</span>
                    <span className="text-xs uppercase tracking-widest text-primary-foreground/80">Jours</span>
                </div>
                <span className="text-3xl md:text-4xl font-bold">:</span>
                <div className="flex flex-col items-center">
                    <span className="text-3xl md:text-4xl font-bold">{formatPart(timeLeft.hours)}</span>
                    <span className="text-xs uppercase tracking-widest text-primary-foreground/80">Heures</span>
                </div>
                 <span className="text-3xl md:text-4xl font-bold">:</span>
                <div className="flex flex-col items-center">
                    <span className="text-3xl md:text-4xl font-bold">{formatPart(timeLeft.minutes)}</span>
                    <span className="text-xs uppercase tracking-widest text-primary-foreground/80">Minutes</span>
                </div>
                 <span className="text-3xl md:text-4xl font-bold">:</span>
                <div className="flex flex-col items-center">
                    <span className="text-3xl md:text-4xl font-bold">{formatPart(timeLeft.seconds)}</span>
                    <span className="text-xs uppercase tracking-widest text-primary-foreground/80">Secondes</span>
                </div>
            </div>
        </div>
    );
}

export default function DashboardPage() {
  const [stockTotal, setStockTotal] = useState(0);
  const [stockDetails, setStockDetails] = useState<StockItem[]>([]);
  const [arrivalTotal, setArrivalTotal] = useState(0);
  const [arrivalDetails, setArrivalDetails] = useState<ArrivalItem[]>([]);
  const [oldStock, setOldStock] = useState(0);
  const [lastHistoryEntry, setLastHistoryEntry] = useState<HistoryEntry | null>(null);
  const [stockQuantities, setStockQuantities] = useState<Record<string, number>>({});
  const { toast } = useToast();
  const { boissons, isLoading } = useBoissons();
  const { managers } = useManagers();
  const { user, userData } = useAuth();
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isMobileAdminPromptOpen, setIsMobileAdminPromptOpen] = useState(false);
  const router = useRouter();

  const [activeCalculationId, setActiveCalculationId] = useState<string>("");
  const [correctionEntry, setCorrectionEntry] = useState<HistoryEntry | null>(null);

  const [calculationDate, setCalculationDate] = useState(new Date().toISOString().split('T')[0]);
  const [managerName, setManagerName] = useState('');
  const [encaissement, setEncaissement] = useState(0);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [especeGerant, setEspeceGerant] = useState(0);


  useEffect(() => {
    if (!user) return;
    
    if (!activeCalculationId && !correctionEntry) {
        setActiveCalculationId(doc(collection(db, 'users', user.uid, 'history')).id);
    }

    const correctionDataString = sessionStorage.getItem('correctionData');
    if (correctionDataString) {
        const data = JSON.parse(correctionDataString) as HistoryEntry;
        setCorrectionEntry(data);
        setActiveCalculationId(data.id); 
        
        setCalculationDate(data.date);
        setManagerName(data.managerName);
        setEncaissement(data.encaissement);
        setExpenses(data.expenseDetails);
        setEspeceGerant(data.especeGerant);
        setOldStock(data.oldStock);

        const reloadedQuantities = data.stockDetails.reduce((acc, item) => {
            acc[item.boisson.nom] = item.quantity;
            return acc;
        }, {} as Record<string, number>);
        setStockQuantities(reloadedQuantities);

        setArrivalDetails(data.arrivalDetails);

        sessionStorage.removeItem('correctionData'); 
    }

    let unsubQuantities = () => {};
    if (!correctionEntry) {
       const quantitiesDocRef = doc(db, 'users', user.uid, 'inventoryState', 'stockQuantities');
       unsubQuantities = onSnapshot(quantitiesDocRef, (doc) => {
         if (doc.exists()) {
           setStockQuantities(doc.data() || {});
         }
       });
    }

    let unsubArrivals = () => {};
     if (!correctionEntry) {
        const arrivalsColRef = collection(db, 'users', user.uid, 'currentArrivals');
        unsubArrivals = onSnapshot(arrivalsColRef, (snapshot) => {
          const arrivalsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ArrivalItem));
          setArrivalDetails(arrivalsData);
        });
     }
    
    let unsubHistory = () => {};
    if (!correctionEntry) {
      const historyColRef = collection(db, 'users', user.uid, 'history');
      const q = query(historyColRef, orderBy('date', 'desc'), limit(1));
      unsubHistory = onSnapshot(q, (snapshot) => {
          if (!snapshot.empty) {
              const lastEntry = snapshot.docs[0].data() as HistoryEntry;
              setLastHistoryEntry(lastEntry);
              setOldStock(lastEntry.currentStockTotal || 0);
          } else {
              setLastHistoryEntry(null);
              setOldStock(0);
          }
      });
    }


    return () => {
      unsubQuantities();
      unsubArrivals();
      unsubHistory();
    };
  }, [user, correctionEntry, userData, activeCalculationId]);

   useEffect(() => {
        const total = arrivalDetails.reduce((acc, arrival) => acc + arrival.total, 0);
        setArrivalTotal(total);
    }, [arrivalDetails]);


  const handleStockQuantitiesChange = useCallback(async (quantities: Record<string, number>) => {
    setStockQuantities(quantities);
    if (user && !correctionEntry) { 
      const docRef = doc(db, 'users', user.uid, 'inventoryState', 'stockQuantities');
      await setDoc(docRef, quantities, { merge: true });
    }
  }, [user, correctionEntry]);

  const handleStockUpdate = useCallback((total: number, details: StockItem[]) => {
      setStockTotal(total);
      setStockDetails(details);
  }, []);

  const handleArrivalUpdate = useCallback((total: number, details: ArrivalItem[]) => {
    setArrivalTotal(total);
    if (correctionEntry) {
        setArrivalDetails(details);
    }
  }, [correctionEntry]);

  const handleCancelCorrection = () => {
      setCorrectionEntry(null);
      setActiveCalculationId(""); 
      window.location.reload();
  };

  const handleSaveResults = async (calculationData: CalculationData) => {
    if (!user) {
      toast({ title: "Erreur", description: "Vous devez être connecté.", variant: "destructive" });
      return;
    }
    try {
        const historyDocRef = correctionEntry 
            ? doc(db, 'users', user.uid, 'history', correctionEntry.id)
            : doc(db, 'users', user.uid, 'history', activeCalculationId);

        const batch = writeBatch(db);

        // Calcul des mouvements LOGISTIQUES RECTIFIÉS
        const movements: StockMovement[] = boissons.map(boisson => {
            // Initial en bouteilles
            const initialBouteilles = lastHistoryEntry?.stockDetails.find(s => s.boisson.nom === boisson.nom)?.quantity || 0;
            
            // Arrivage (Entrées en conditionnement original)
            const packagingCount = arrivalDetails.reduce((acc, a) => {
                const item = a.details.find(d => d.nom === boisson.nom);
                return acc + (item?.quantite || 0); // Nombre de casiers/cartons
            }, 0);
            
            const arrivalUnits = arrivalDetails.reduce((acc, a) => {
                const item = a.details.find(d => d.nom === boisson.nom);
                return acc + (item?.totalUnites || 0); // Converti en bouteilles
            }, 0);

            const physical = stockQuantities[boisson.nom] || 0; // En bouteilles
            const theoretical = initialBouteilles + arrivalUnits;
            const sold = theoretical - physical; // En bouteilles
            
            const trous = Array.isArray(boisson.trous) ? boisson.trous[0] : boisson.trous;

            return {
                nom: boisson.nom,
                initial: initialBouteilles,
                arrival: packagingCount,
                arrivalUnits: arrivalUnits,
                theoretical,
                physical,
                sold,
                unitPrice: boisson.prix,
                totalValue: sold * boisson.prix,
                type: boisson.type,
                trous: trous
            };
        }).filter(m => m.theoretical > 0 || m.physical > 0 || m.sold > 0);

        const newHistoryData: HistoryEntry = {
            ...calculationData,
            id: historyDocRef.id,
            stockDetails: stockDetails,
            arrivalDetails: arrivalDetails,
            expenseDetails: expenses,
            movements: movements,
            modificationLog: [], 
        };

        if (correctionEntry) {
            const originalData = correctionEntry;
            const changes: ChangeLog[] = [];

            const createChange = (type: ChangeLog['type'], field: string, oldValue: any, newValue: any) => ({
                type,
                champ: field,
                ancienneValeur: oldValue,
                nouvelleValeur: newValue,
            });

            if (calculationData.managerName !== originalData.managerName) changes.push(createChange('field', 'Gérant', originalData.managerName, calculationData.managerName));
            if (calculationData.encaissement !== originalData.encaissement) changes.push(createChange('field', 'Encaissement', originalData.encaissement, calculationData.encaissement));
            if (calculationData.especeGerant !== originalData.especeGerant) changes.push(createChange('field', 'Espèce Gérant', originalData.especeGerant, calculationData.especeGerant));
            if (calculationData.oldStock !== originalData.oldStock) changes.push(createChange('field', 'Stock Ancien', originalData.oldStock, calculationData.oldStock));

            const oldStockMap = originalData.stockDetails.reduce((acc, item) => ({ ...acc, [item.boisson.nom]: item.quantity }), {} as Record<string, number>);
            const newStockMap = stockDetails.reduce((acc, item) => ({ ...acc, [item.boisson.nom]: item.quantity }), {} as Record<string, number>);
            const allStockKeys = new Set([...Object.keys(oldStockMap), ...Object.keys(newStockMap)]);
            allStockKeys.forEach(nom => {
                const oldQty = oldStockMap[nom] || 0;
                const newQty = newStockMap[nom] || 0;
                if (oldQty !== newQty) {
                    changes.push(createChange('stock', nom, oldQty, newQty));
                }
            });

            const oldExpensesMap = new Map(originalData.expenseDetails.map(e => [e.motif, e]));
            const newExpensesMap = new Map(expenses.map(e => [e.motif, e]));
            originalData.expenseDetails.forEach(oldExpense => {
                if (!newExpensesMap.has(oldExpense.motif)) {
                    changes.push(createChange('expense_removed', oldExpense.motif, oldExpense.montant, ''));
                }
            });
            expenses.forEach(newExpense => {
                if (!oldExpensesMap.has(newExpense.motif)) {
                    changes.push(createChange('expense_added', newExpense.motif, '', newExpense.montant));
                }
            });

            const oldArrivalItems = new Map(originalData.arrivalDetails.flatMap(a => a.details.map(d => [`${a.date}-${d.nom}`, d])));
            const newArrivalItems = new Map(arrivalDetails.flatMap(a => a.details.map(d => [`${a.date}-${d.nom}`, d])));
            
            newArrivalItems.forEach((newItem, key) => {
                const oldItem = oldArrivalItems.get(key);
                if (!oldItem) { 
                    changes.push(createChange('arrival_added', newItem.nom, '', newItem.quantite));
                } else if (oldItem.quantite !== newItem.quantite) { 
                    changes.push(createChange('arrival_modified', newItem.nom, oldItem.quantite, newItem.quantite));
                }
            });
            oldArrivalItems.forEach((oldItem, key) => {
                if (!newArrivalItems.has(key)) { 
                    changes.push(createChange('arrival_removed', oldItem.nom, oldItem.quantite, ''));
                }
            });


            if (changes.length > 0) {
                const modification: Modification = {
                    dateModification: new Date().toISOString(),
                    changements: changes,
                };
                
                const newLog = [...(originalData.modificationLog || []), modification];
                
                const updatedData = {
                    ...newHistoryData,
                    modifieLe: modification.dateModification,
                    modificationLog: newLog
                };
                
                batch.set(historyDocRef, updatedData);

                toast({
                    title: "Correction Enregistrée!",
                    description: `Le journal des modifications a été mis à jour.`
                });
            } else {
                 toast({ title: "Aucune modification", description: "Aucun changement n'a été détecté." });
            }

        } else {
            batch.set(historyDocRef, newHistoryData);

            toast({
                title: "Succès!",
                description: `Résultats pour ${calculationData.managerName} enregistrés.`,
                action: (
                    <ToastAction altText="Voir le bilan logistique" onClick={() => router.push(`/history?id=${historyDocRef.id}`)}>
                        <Eye className="mr-2 h-4 w-4" /> Bilan Logistique
                    </ToastAction>
                ),
            });

            const arrivalsColRef = collection(db, 'users', user.uid, 'currentArrivals');
            const arrivalsSnapshot = await getDocs(arrivalsColRef);
            arrivalsSnapshot.forEach((doc) => {
                batch.delete(doc.ref);
            });
            
            const quantitiesDocRef = doc(db, 'users', user.uid, 'inventoryState', 'stockQuantities');
            batch.set(quantitiesDocRef, {});
        }
        
        await batch.commit();

        if (!correctionEntry) {
            setManagerName('');
            setEncaissement(0);
            setExpenses([]);
            setEspeceGerant(0);
            setCalculationDate(new Date().toISOString().split('T')[0]);
            setActiveCalculationId(doc(collection(db, 'users', user.uid, 'history')).id);
        }
        
        if (correctionEntry) {
            setCorrectionEntry(null);
            setActiveCalculationId("");
            window.location.reload();
        }

    } catch (error: any) {
        console.error("Failed to save results to Firestore", error);
        toast({
            title: "Erreur",
            description: "Impossible d'enregistrer les résultats. " + error.message,
            variant: "destructive",
        });
    }
  };
  
  const handleLogout = async () => {
    await auth.signOut();
  }

  return (
    <>
      <header className="bg-primary text-primary-foreground shadow-md no-print">
        <div className="container mx-auto py-6 text-center relative">
          <h1 className="text-4xl font-bold font-headline">Inventaire Pro</h1>
          <p className="text-lg mt-2">Bienvenue, {userData?.name || user?.email}</p>
          <SubscriptionCountdown />
          <div className="absolute top-1/2 -translate-y-1/2 left-4">
             <Link href="/">
                <Button asChild variant="secondary" size="icon" title="Page d'accueil">
                    <Home />
                </Button>
            </Link>
          </div>
           <div className="absolute top-1/2 -translate-y-1/2 right-4 flex items-center gap-2">
             <ThemeToggle />

            <div className="hidden md:flex items-center gap-2">
                <Button variant="secondary" size="icon" title="Mon Compte" onClick={() => setIsAccountOpen(true)}>
                    <User />
                    <span className="sr-only">Mon Compte</span>
                </Button>
                <Button variant="secondary" size="icon" title="Aide et Infos" onClick={() => setIsHelpOpen(true)}>
                    <LifeBuoy />
                    <span className="sr-only">Aide</span>
                </Button>
                <Link href="/analysis">
                    <Button asChild variant="secondary" size="icon" title="Analyse des Performances">
                        <BarChart2 />
                    </Button>
                </Link>
                <Link href="/bilan">
                    <Button asChild variant="secondary" size="icon" title="Bilan Financier">
                        <TrendingUp />
                    </Button>
                </Link>
                <Link href="/history">
                    <Button asChild variant="secondary" size="icon" title="Historique">
                        <History />
                    </Button>
                </Link>
                 <PasswordPromptDialog
                    trigger={
                        <Button asChild variant="secondary" size="icon" title="Administration">
                           <SlidersHorizontal />
                        </Button>
                    }
                    onSuccess={() => window.location.href = '/admin'}
                    actionDescription="l'accès à la page d'administration"
                 />
                <Button variant="destructive" size="icon" title="Déconnexion" onClick={handleLogout}>
                    <LogOut />
                    <span className="sr-only">Déconnexion</span>
                </Button>
            </div>

            <div className="md:hidden">
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="secondary" size="icon">
                            <Menu />
                            <span className="sr-only">Ouvrir le menu</span>
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                         <DropdownMenuItem onSelect={() => setIsAccountOpen(true)}>
                            <User className="mr-2 h-4 w-4" />
                            <span>Mon Compte</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => setIsHelpOpen(true)}>
                            <LifeBuoy className="mr-2 h-4 w-4" />
                            <span>Aide et Infos</span>
                        </DropdownMenuItem>
                        <Link href="/analysis">
                            <DropdownMenuItem>
                                <BarChart2 className="mr-2 h-4 w-4" />
                                <span>Analyse</span>
                            </DropdownMenuItem>
                        </Link>
                        <Link href="/bilan">
                            <DropdownMenuItem>
                                <TrendingUp className="mr-2 h-4 w-4" />
                                <span>Bilan Financier</span>
                            </DropdownMenuItem>
                        </Link>
                        <Link href="/history">
                             <DropdownMenuItem>
                                <History className="mr-2 h-4 w-4" />
                                <span>Historique</span>
                            </DropdownMenuItem>
                        </Link>
                         <DropdownMenuItem onSelect={() => setIsMobileAdminPromptOpen(true)}>
                            <SlidersHorizontal className="mr-2 h-4 w-4" />
                            <span>Administration</span>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:text-destructive">
                            <LogOut className="mr-2 h-4 w-4" />
                            <span>Déconnexion</span>
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
           </div>
        </div>
      </header>
      <main className="container mx-auto p-4 md:p-8">
        <div className="sticky top-0 z-10 bg-background/80 backdrop-blur-sm py-4 -mx-4 px-4 mb-4 hidden md:grid gap-4 md:grid-cols-2 no-print">
            <StatCard 
                title="Valeur du Stock Actuel" 
                value={`${stockTotal.toLocaleString()} FCFA`} 
                icon={Archive}
                color="text-blue-500"
            />
            <StatCard 
                title="Total des Arrivages" 
                value={`${arrivalTotal.toLocaleString()} FCFA`}
                icon={ShoppingCart}
                color="text-green-500"
            />
        </div>
        {correctionEntry && (
            <div className="mb-6 p-4 border-l-4 border-yellow-500 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300 rounded-r-lg flex justify-between items-center no-print">
                <div className="flex items-center">
                    <AlertTriangle className="h-6 w-6 mr-3"/>
                    <div>
                        <h3 className="font-bold">Mode Correction</h3>
                        <p className="text-sm">Vous modifiez l'inventaire du {format(new Date(correctionEntry.date), "d MMMM yyyy", { locale: fr })}.</p>
                    </div>
                </div>
                <Button variant="destructive" size="sm" onClick={handleCancelCorrection}>Annuler la Correction</Button>
            </div>
        )}
        {isLoading ? (
          <p>Chargement des données sur les boissons...</p>
        ) : (
        <Tabs defaultValue="stock" className="w-full">
          <TabsList className="grid w-full grid-cols-1 h-auto md:h-10 md:grid-cols-3 no-print">
            <TabsTrigger value="stock">Stock Restant</TabsTrigger>
            <TabsTrigger value="arrival">Arrivage</TabsTrigger>
            <TabsTrigger value="calculations">Calculs Généraux</TabsTrigger>
          </TabsList>
          <TabsContent value="stock" className="printable-area">
            <StockTab 
              onStockUpdate={handleStockUpdate} 
              boissons={boissons} 
              stockQuantities={stockQuantities}
              onQuantityChange={handleStockQuantitiesChange}
              isCorrectionMode={!!correctionEntry}
              userData={userData}
            />
          </TabsContent>
          <TabsContent value="arrival" className="printable-area">
            <ArrivalTab 
              onArrivalUpdate={handleArrivalUpdate} 
              boissons={boissons} 
              initialArrivals={correctionEntry ? arrivalDetails : null}
            />
          </TabsContent>
          <TabsContent value="calculations" className="printable-area">
            <CalculationsTab
              initialOldStock={oldStock}
              setInitialOldStock={setOldStock}
              arrivalTotal={arrivalTotal}
              currentStockTotal={stockTotal}
              onSaveResults={handleSaveResults}
              calculationDate={calculationDate}
              setCalculationDate={setCalculationDate}
              managerName={managerName}
              setManagerName={setManagerName}
              encaissement={encaissement}
              setEncaissement={setEncaissement}
              expenses={expenses}
              setExpenses={setExpenses}
              especeGerant={especeGerant}
              setEspeceGerant={setEspeceGerant}
              isCorrectionMode={!!correctionEntry}
              managers={managers}
              userData={userData}
              stockDetails={stockDetails}
              arrivalDetails={arrivalDetails}
              historyId={activeCalculationId}
              lastHistoryEntry={lastHistoryEntry}
              stockQuantities={stockQuantities}
            />
          </TabsContent>
        </Tabs>
        )}
      </main>
      
      <footer className="bg-primary/5 py-8 no-print border-t">
        <div className="container mx-auto px-4 text-center text-muted-foreground">
            <p className="font-bold">Service Client : +229 0161170017</p>
        </div>
      </footer>

      <HelpDialog isOpen={isHelpOpen} setIsOpen={setIsHelpOpen} />
      {user && <AccountDialog isOpen={isAccountOpen} setIsOpen={setIsAccountOpen} user={user} userData={userData} />}
      <PasswordPromptDialog
        isOpen={isMobileAdminPromptOpen}
        setIsOpen={setIsMobileAdminPromptOpen}
        onSuccess={() => window.location.href = '/admin'}
        actionDescription="l'accès à la page d'administration"
      />
    </>
  );
}
