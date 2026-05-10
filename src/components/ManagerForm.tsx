
"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle, DrawerClose } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useManagers } from "@/hooks/useManagers";
import { type Manager } from "@/lib/types";

interface ManagerFormProps {
    isOpen: boolean;
    setIsOpen: (open: boolean) => void;
    manager?: Manager | null;
    onManagerAdded?: (newManagerName: string) => void;
}

export function ManagerForm({ isOpen, setIsOpen, manager = null, onManagerAdded }: ManagerFormProps) {
    const isDesktop = useMediaQuery("(min-width: 768px)");
    const { addManager, updateManager, managers: existingManagers } = useManagers();

    const title = manager ? 'Modifier le gérant' : 'Ajouter un nouveau gérant';
    
    if (isDesktop) {
        return (
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>{title}</DialogTitle>
                    </DialogHeader>
                    <ManagerFormContent
                        manager={manager}
                        addManager={addManager}
                        updateManager={updateManager}
                        existingManagers={existingManagers}
                        setIsOpen={setIsOpen}
                        onManagerAdded={onManagerAdded}
                    />
                </DialogContent>
            </Dialog>
        );
    }
    
    return (
        <Drawer open={isOpen} onOpenChange={setIsOpen}>
            <DrawerContent>
                 <DrawerHeader className="text-left">
                    <DrawerTitle>{title}</DrawerTitle>
                </DrawerHeader>
                <ManagerFormContent
                    className="px-4"
                    manager={manager}
                    addManager={addManager}
                    updateManager={updateManager}
                    existingManagers={existingManagers}
                    setIsOpen={setIsOpen}
                    onManagerAdded={onManagerAdded}
                />
                 <DrawerFooter className="pt-2">
                    <DrawerClose asChild>
                        <Button variant="outline">Annuler</Button>
                    </DrawerClose>
                </DrawerFooter>
            </DrawerContent>
        </Drawer>
    )
}

interface ManagerFormContentProps extends React.HTMLAttributes<HTMLDivElement> {
    manager: Manager | null;
    addManager: (manager: Omit<Manager, 'id'>) => Promise<void>;
    updateManager: (id: string, manager: Partial<Manager>) => Promise<void>;
    existingManagers: Manager[];
    setIsOpen: (open: boolean) => void;
    onManagerAdded?: (newManagerName: string) => void;
}

function ManagerFormContent({ className, manager, addManager, updateManager, existingManagers, setIsOpen, onManagerAdded }: ManagerFormContentProps) {
    const [formData, setFormData] = useState<Partial<Manager>>({});
    const { toast } = useToast();

    useEffect(() => {
        if (manager) {
            setFormData(manager);
        } else {
            setFormData({
                nom: '',
                telephone: '',
                dateEntree: new Date().toISOString().split('T')[0],
            });
        }
    }, [manager]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async () => {
        const nom = formData.nom?.trim();
        if (!nom) {
            toast({ title: "Erreur", description: "Le nom du gérant est requis.", variant: "destructive" });
            return;
        }

        if (!manager && existingManagers.some(m => m.nom.toLowerCase() === nom.toLowerCase())) {
            toast({ title: "Erreur", description: "Un gérant avec ce nom existe déjà.", variant: "destructive" });
            return;
        }

        const finalManager = {
            nom,
            telephone: formData.telephone || '',
            dateEntree: formData.dateEntree || new Date().toISOString().split('T')[0],
        };

        try {
            if (manager) {
                await updateManager(manager.id, finalManager);
                toast({ title: "Succès", description: "Gérant mis à jour." });
            } else {
                await addManager(finalManager);
                toast({ title: "Succès", description: "Gérant ajouté." });
                if(onManagerAdded) {
                    onManagerAdded(nom);
                }
            }
            setIsOpen(false);
        } catch (error: any) {
             toast({ title: "Erreur", description: error.message || "Une erreur est survenue.", variant: "destructive" });
        }
    };

    return (
        <div className={className}>
            <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="nom" className="text-right">Nom</Label>
                    <Input id="nom" name="nom" value={formData.nom || ''} onChange={handleChange} className="col-span-3" />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="telephone" className="text-right">Téléphone</Label>
                    <Input id="telephone" name="telephone" value={formData.telephone || ''} onChange={handleChange} className="col-span-3" />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="dateEntree" className="text-right">Date d'entrée</Label>
                    <Input id="dateEntree" name="dateEntree" type="date" value={formData.dateEntree || ''} onChange={handleChange} className="col-span-3" />
                </div>
            </div>
            <div className="pt-2">
                <Button onClick={handleSubmit} className="w-full md:w-auto">{manager ? 'Enregistrer les modifications' : 'Ajouter le gérant'}</Button>
            </div>
        </div>
    );
}
