import type { ArrivalItem } from "@/components/arrival-tab";
import type { Expense } from "@/components/calculations-tab";
import type { StockItem } from "@/components/stock-tab";
import type { Timestamp } from "firebase/firestore";

export interface CalculationData {
    date: string;
    managerName: string;
    managerPhone?: string;
    oldStock: number;
    arrivalTotal: number;
    generalStock: number;
    currentStockTotal: number;
    theoreticalSales: number;
    encaissement: number;
    reste: number;
    totalExpenses: number;
    finalReste: number;
    especeGerant: number;
    finalResult: number;
}

export interface StockMovement {
    nom: string;
    initial: number; // En bouteilles
    arrival: number; // En casiers/cartons (pour affichage)
    arrivalUnits: number; // En bouteilles (pour calcul)
    theoretical: number; // En bouteilles
    physical: number; // En bouteilles
    sold: number; // En bouteilles
    unitPrice: number;
    totalValue: number;
    type: string; // Type de conditionnement (casier, carton, etc.)
    trous?: number; // Nombre de trous pour les conversions historiques
}

export interface ChangeLog {
    type: 'stock' | 'expense_added' | 'expense_removed' | 'field' | 'arrival_added' | 'arrival_removed' | 'arrival_modified';
    champ: string;
    ancienneValeur: any;
    nouvelleValeur: any;
}

export interface Modification {
    dateModification: string;
    changements: ChangeLog[];
}
  
export interface HistoryEntry extends CalculationData {
    id: string; 
    stockDetails: StockItem[];
    arrivalDetails: ArrivalItem[];
    expenseDetails: Expense[];
    movements?: StockMovement[];
    modifieLe?: string; 
    modificationLog?: Modification[]; 
}

export interface Manager {
    id: string; 
    nom: string;
    telephone: string;
    dateEntree: string; 
}

export interface UserPreferences {
    font?: string;
}

export interface UserSecurity {
    failedAttempts: number;
    isLocked: boolean;
    lockReason?: string;
    lockedAt?: Timestamp;
}

export interface UserData {
    uid: string;
    email: string;
    name: string;
    createdAt: Timestamp;
    finAbonnement: Timestamp | null;
    preferences: UserPreferences;
    security: UserSecurity;
}