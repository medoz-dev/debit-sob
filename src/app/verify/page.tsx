"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ShieldCheck, Search, ArrowLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';

export default function VerifyInputPage() {
    const [id, setId] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const router = useRouter();

    const handleVerify = (e: React.FormEvent) => {
        e.preventDefault();
        if (!id.trim()) return;
        
        setIsLoading(true);
        router.push(`/v/${id.trim()}`);
    };

    return (
        <main className="flex min-h-screen flex-col items-center justify-center bg-primary/5 p-4">
            <Card className="w-full max-w-md shadow-2xl">
                <CardHeader className="text-center">
                    <div className="mx-auto bg-primary/10 p-4 rounded-full w-fit mb-4">
                        <ShieldCheck className="h-12 w-12 text-primary" />
                    </div>
                    <CardTitle className="text-3xl font-bold">Vérification Officielle</CardTitle>
                    <CardDescription>
                        Entrez le code VERIF-ID présent sur le document pour consulter sa version numérique certifiée.
                    </CardDescription>
                </CardHeader>
                <form onSubmit={handleVerify}>
                    <CardContent className="space-y-4">
                        <div className="relative">
                            <Input
                                placeholder="Ex: ABC-123-XYZ"
                                value={id}
                                onChange={(e) => setId(e.target.value)}
                                className="text-lg py-6 uppercase font-mono tracking-widest text-center"
                                required
                                autoFocus
                            />
                        </div>
                    </CardContent>
                    <CardFooter className="flex flex-col gap-4">
                        <Button className="w-full text-lg py-6" type="submit" disabled={isLoading}>
                            {isLoading ? <Loader2 className="animate-spin mr-2" /> : <Search className="mr-2" />}
                            Vérifier l'authenticité
                        </Button>
                        <Link href="/" className="w-full">
                            <Button variant="ghost" className="w-full">
                                <ArrowLeft className="mr-2 h-4 w-4" /> Retour à l'accueil
                            </Button>
                        </Link>
                    </CardFooter>
                </form>
            </Card>
            <p className="mt-8 text-sm text-muted-foreground text-center max-w-sm">
                Ce service permet de vérifier l'authenticité de vos rapports ou de les retrouver instantanément grâce à leur identifiant unique (VERIF-ID).
            </p>
        </main>
    );
}
