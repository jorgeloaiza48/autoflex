"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { createReservation, State, getVehicles } from "@/lib/actions";
import { useToast } from "@/hooks/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import type { Vehicle } from "@/lib/types";

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
      {pending ? 'Confirmando...' : 'Confirmar Reservación'}
    </Button>
  );
}

export function ReservationForm({ defaultVehicleId }: { defaultVehicleId?: string }) {
  const { user } = useAuth();
  const router = useRouter();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loadingVehicles, setLoadingVehicles] = useState(true);

  const initialState: State = { message: null, errors: {}, success: false };
  const [state, dispatch] = useActionState(createReservation, initialState);
  const { toast } = useToast();
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    async function fetchVehicles() {
        setLoadingVehicles(true);
        const fetchedVehicles = await getVehicles();
        setVehicles(fetchedVehicles);
        setLoadingVehicles(false);
    }
    fetchVehicles();
  }, [])

  useEffect(() => {
    if(!user) {
        toast({
            variant: "destructive",
            title: "Acceso denegado",
            description: "Debes iniciar sesión para hacer una reserva.",
        });
        router.push("/login");
    }
  }, [user, router, toast]);
  
  useEffect(() => {
    if (state.message) {
      if (state.success) {
        toast({
          title: "¡Éxito!",
          description: state.message,
        });
        formRef.current?.reset();
        router.push("/profile");
      } else {
        toast({
          variant: "destructive",
          title: "Error",
          description: state.message,
        });
      }
    }
  }, [state, toast, router]);

  const action = (formData: FormData) => {
    if (user) {
        formData.append('userId', user.uid);
    }
    dispatch(formData);
  };

  if (!user) {
    return (
        <div className="flex justify-center items-center h-64">
             <Loader2 className="mr-2 h-8 w-8 animate-spin" />
             <p>Redireccionando a la página de inicio de sesión...</p>
        </div>
    )
  }

  return (
    <Card className="w-full max-w-2xl mx-auto shadow-2xl">
      <CardHeader>
        <CardTitle className="text-3xl font-headline">Haz tu Reservación</CardTitle>
        <CardDescription>Completa el formulario para asegurar tu vehículo.</CardDescription>
      </CardHeader>
      <CardContent>
        <form ref={formRef} action={action} className="space-y-6">
           <input type="hidden" name="email" value={user.email || ''} />
           {user && <input type="hidden" name="userId" value={user.uid} />}
          <div className="space-y-2">
            <Label htmlFor="name">Nombre Completo</Label>
            <Input id="name" name="name" placeholder="Ej: Juan Pérez" required defaultValue={user.displayName || ''}/>
            {state.errors?.name && <p className="text-sm font-medium text-destructive">{state.errors.name[0]}</p>}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
                <Label htmlFor="startDate">Fecha de Inicio</Label>
                <Input type="date" id="startDate" name="startDate" required className="block w-full"/>
                 {state.errors?.startDate && <p className="text-sm font-medium text-destructive">{state.errors.startDate[0]}</p>}
            </div>
             <div className="space-y-2">
                <Label htmlFor="endDate">Fecha de Devolución</Label>
                <Input type="date" id="endDate" name="endDate" required className="block w-full"/>
                 {state.errors?.endDate && !state.errors.startDate && <p className="text-sm font-medium text-destructive">{state.errors.endDate[0]}</p>}
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="vehicleId">Vehículo</Label>
            <Select name="vehicleId" defaultValue={defaultVehicleId} required>
              <SelectTrigger id="vehicleId" disabled={loadingVehicles}>
                <SelectValue placeholder={loadingVehicles ? "Cargando vehículos..." : "Selecciona un vehículo"} />
              </SelectTrigger>
              <SelectContent>
                {vehicles.map((vehicle) => (
                  <SelectItem key={vehicle.id} value={vehicle.id}>
                    {vehicle.name} - {vehicle.model}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {state.errors?.vehicleId && <p className="text-sm font-medium text-destructive">{state.errors.vehicleId[0]}</p>}
          </div>

          <SubmitButton />
        </form>
      </CardContent>
    </Card>
  );
}
