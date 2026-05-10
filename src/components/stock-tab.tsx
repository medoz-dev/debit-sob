"use client";

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableFooter as TableFoot, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { type Boisson } from '@/lib/data';
import { Printer, Search, ShieldCheck } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { UserData } from '@/lib/types';

const SIGNATURE_URL = "https://fhdpgpaocx7ivlk7.public.blob.vercel-storage.com/SIGNAT-08SL5SuGl7H74nF2WNIJK1AQ2wWTnT.png";

export interface StockItem {
  boisson: Boisson;
  quantity: number;
  value: number;
}

interface StockTabProps {
  onStockUpdate: (total: number, details: StockItem[]) => void;
  boissons: Boisson[];
  stockQuantities: Record<string, number>;
  onQuantityChange: (quantities: Record<string, number>) => void;
  isCorrectionMode?: boolean;
  userData?: UserData | null;
}

function calculateValue(quantity: number, boisson: Boisson): number {
    if (quantity === 0) return 0;
    
    if (boisson.special) {
        // Special calculation: (units / 3) * 1000, then rounded.
        const rawValue = (quantity / 3) * 1000;
        return Math.ceil(rawValue / 50) * 50;
    }
    
    // Default calculation
    return quantity * boisson.prix;
}


export default function StockTab({ onStockUpdate, boissons, stockQuantities, onQuantityChange, isCorrectionMode = false, userData }: StockTabProps) {
  const [stockDate, setStockDate] = useState(new Date().toISOString().split('T')[0]);
  const [searchTerm, setSearchTerm] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  const filteredBoissons = useMemo(() => {
    if (!searchTerm) {
      // In correction mode, we want to show all reloaded items, even if they were deleted from the catalog
      if (isCorrectionMode) {
          const reloadedNoms = Object.keys(stockQuantities);
          const currentBoissonsNoms = boissons.map(b => b.nom);
          const allNoms = [...new Set([...reloadedNoms, ...currentBoissonsNoms])];
          
          return allNoms.map(nom => {
              const currentBoisson = boissons.find(b => b.nom === nom);
              // We need to reconstruct a Boisson object if it was deleted.
              return currentBoisson || { nom, prix: 0, type: 'unite', trous: 0 }; 
          }).sort((a, b) => a.nom.localeCompare(b.nom));
      }
      return boissons;
    }
    return boissons.filter(b =>
      b.nom.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [searchTerm, boissons, isCorrectionMode, stockQuantities]);

  const stockDetails: StockItem[] = useMemo(() => {
    const allItems = boissons.map(boisson => {
      const quantity = stockQuantities[boisson.nom] || 0;
      let value = calculateValue(quantity, boisson);
      return { boisson, quantity, value };
    });
    if (isCorrectionMode) {
        Object.keys(stockQuantities).forEach(nom => {
            if (!allItems.some(item => item.boisson.nom === nom)) {
                 const quantity = stockQuantities[nom];
                 const placeholderBoisson: Boisson = { nom, prix: 0, type: 'unite', trous: 0 }; 
                 allItems.push({boisson: placeholderBoisson, quantity, value: 0 });
            }
        });
    }
    return allItems;
  }, [stockQuantities, boissons, isCorrectionMode]);

  const totalStockValue = useMemo(() => {
    return stockDetails.reduce((acc, item) => acc + item.value, 0);
  }, [stockDetails]);


  useEffect(() => {
    const allStockDetails = boissons
      .map(boisson => {
        const quantity = stockQuantities[boisson.nom] || 0;
        if (quantity > 0) {
            const value = calculateValue(quantity, boisson);
            return { boisson, quantity, value };
        }
        return null;
      })
      .filter((d): d is StockItem => d !== null);

    onStockUpdate(totalStockValue, allStockDetails);
  }, [totalStockValue, stockQuantities, boissons, onStockUpdate]);
  
  const handleQuantityChange = (nom: string, value: string) => {
    const quantity = Number(value);
    if (!isNaN(quantity) && quantity >= 0) {
        const newQuantities = { ...stockQuantities, [nom]: quantity };
        onQuantityChange(newQuantities);
    }
  };

  const handleQuantityKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (searchInputRef.current) {
        searchInputRef.current.focus();
        searchInputRef.current.select();
      }
    }
  };

  const printReport = () => {
    window.print();
  };

  const displayDetails: StockItem[] = useMemo(() => {
    return filteredBoissons.map(boisson => {
        const quantity = stockQuantities[boisson.nom] || 0;
        let value = calculateValue(quantity, boisson);
        return { boisson, quantity, value };
    });
  }, [filteredBoissons, stockQuantities]);


  return (
    <div className="space-y-6">
        <div className="hidden print:block bg-white text-black p-10 pt-16 font-sans printable-area min-h-screen security-bg relative overflow-hidden">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-45 text-slate-200/50 text-[120px] font-black pointer-events-none select-none z-0 whitespace-nowrap opacity-50 uppercase border-[20px] border-slate-200/50 p-10">
                INVENTAIRE PRO
            </div>

            <div className="flex justify-between items-start mb-10 border-b-4 border-black pb-6 relative z-10">
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <ShieldCheck className="h-8 w-8 text-black" />
                        <h1 className="text-2xl font-black uppercase text-black">Inventaire Pro</h1>
                    </div>
                    <p className="text-sm font-medium text-gray-700 italic">Rapport du Stock Physique</p>
                </div>
                <div className="text-right">
                    <h2 className="text-xl font-black uppercase text-black">{userData?.name || 'VOTRE ÉTABLISSEMENT'}</h2>
                    <p className="text-sm font-bold text-gray-800 mt-1">{format(new Date(stockDate), "d MMMM yyyy", { locale: fr })}</p>
                </div>
            </div>
            
            <div className="relative z-10">
                <table className="w-full text-sm border-collapse border-2 border-black">
                    <thead>
                        <tr className="bg-gray-800 text-white">
                            <th className="text-left py-3 px-3 font-bold uppercase border border-gray-600">Boisson</th>
                            <th className="text-center py-3 px-3 font-bold uppercase border border-gray-600">Quantité</th>
                            <th className="text-right py-3 px-3 font-bold uppercase border border-gray-600">Valeur (FCFA)</th>
                        </tr>
                    </thead>
                    <tbody>
                        {stockDetails.filter(item => item.quantity > 0).map((item, i) => (
                            <tr key={i} className={`border-b border-black ${i % 2 === 0 ? 'bg-white' : 'bg-gray-100'}`}>
                                <td className="py-2.5 px-3 font-bold border-x border-gray-300">{item.boisson.nom}</td>
                                <td className="text-center py-2.5 px-3 font-black border-x border-gray-300">{item.quantity}</td>
                                <td className="text-right py-2.5 px-3 border-x border-gray-300">{item.value.toLocaleString()}</td>
                            </tr>
                        ))}
                    </tbody>
                    <tfoot>
                        <tr className="bg-gray-200 border-t-2 border-black font-black">
                            <td colSpan={2} className="text-right py-4 px-3 text-base">TOTAL STOCK PHYSIQUE</td>
                            <td className="text-right py-4 px-3 text-base">{totalStockValue.toLocaleString()} FCFA</td>
                        </tr>
                    </tfoot>
                </table>
                
                <footer className="mt-16 text-center pt-8 border-t-4 border-double border-black">
                    <div className="flex flex-col items-center">
                        <p className="font-bold underline uppercase text-xs mb-4">AUTHENTICITÉ CERTIFIÉE</p>
                        <img 
                            src={SIGNATURE_URL}
                            alt="Sceau officiel"
                            className="h-auto max-h-32 w-auto object-contain block"
                        />
                    </div>
                </footer>
            </div>
        </div>

        <Card className="no-print">
            <CardHeader>
                <CardTitle>Calcul du Stock Restant</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="bg-primary/5 border-l-4 border-accent text-primary/80 p-4 mb-6 rounded-md" role="alert">
                    <p>Veuillez entrer le nombre de boissons restantes en stock pour chaque type. Le système calculera automatiquement la valeur totale du stock.</p>
                </div>
                 <div className="flex justify-between items-end gap-4">
                    <div className="max-w-sm">
                        <Label htmlFor="stockDate">Date d'inventaire:</Label>
                        <Input type="date" id="stockDate" value={stockDate} onChange={(e) => setStockDate(e.target.value)} disabled={isCorrectionMode} />
                    </div>
                     <div className="flex items-end gap-2 w-full max-xs md:max-w-xs">
                        <div className="relative w-full">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                            <Input
                                ref={searchInputRef}
                                type="text"
                                placeholder="Rechercher une boisson..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10"
                            />
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>

        <Card className="no-print">
            <CardContent className="pt-6">
                <div className="overflow-x-auto">
                  <Table>
                      <TableHeader>
                          <TableRow>
                              <TableHead>Boisson</TableHead>
                              <TableHead>Prix Unitaire</TableHead>
                              <TableHead className="w-32">Nombre</TableHead>
                              <TableHead className="text-right">Valeur</TableHead>
                          </TableRow>
                      </TableHeader>
                      <TableBody>
                          {displayDetails.map(({ boisson, quantity, value }) => (
                              <TableRow key={boisson.nom}>
                                  <TableCell className="font-medium whitespace-nowrap">{boisson.nom}</TableCell>
                                  <TableCell className="whitespace-nowrap">
                                      {boisson.prix === 0 && !boisson.special ? <span className="text-muted-foreground">N/A</span> : boisson.special ? 'Prix spécial' : `${boisson.prix} FCFA`}
                                  </TableCell>
                                  <TableCell>
                                      <Input 
                                          type="number" 
                                          min="0"
                                          value={quantity === 0 ? '' : quantity} 
                                          placeholder='0'
                                          onChange={(e) => handleQuantityChange(boisson.nom, e.target.value)}
                                          onKeyDown={handleQuantityKeyDown}
                                          className="text-center"
                                      />
                                  </TableCell>
                                  <TableCell className="text-right whitespace-nowrap">{value.toLocaleString()} FCFA</TableCell>
                              </TableRow>
                          ))}
                      </TableBody>
                      <TableFoot>
                          <TableRow>
                              <TableCell colSpan={3} className="font-bold text-lg">Total Général</TableCell>
                              <td className="text-right font-bold text-lg whitespace-nowrap">{totalStockValue.toLocaleString()} FCFA</td>
                          </TableRow>
                      </TableFoot>
                  </Table>
                </div>
            </CardContent>
            <CardFooter className="flex justify-end gap-2">
                <Button variant="outline" onClick={printReport}><Printer className="mr-2 h-4 w-4" />Imprimer le Rapport</Button>
            </CardFooter>
        </Card>
    </div>
  );
}
