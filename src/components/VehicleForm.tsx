'use client';
import { useActionState, useEffect, useRef } from 'react';
import { useFormStatus } from 'react-dom';
import { upsertVehicle, VehicleState } from '@/lib/actions';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { Vehicle } from '@/lib/types';

function SubmitButton({ isEditing }: { isEditing: boolean }) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
      {pending ? (isEditing ? 'Guardando...' : 'Agregando...') : (isEditing ? 'Guardar Cambios' : 'Agregar Vehículo')}
    </Button>
  );
}

interface VehicleFormProps {
  vehicle?: Vehicle | null;
  onSuccess: () => void;
}

export function VehicleForm({ vehicle, onSuccess }: VehicleFormProps) {
  const isEditing = !!vehicle;
  const initialState: VehicleState = { message: null, success: false, errors: [] };
  const [state, dispatch] = useActionState(upsertVehicle, initialState);
  const formRef = useRef<HTMLFormElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (state.success) {
      toast({ title: 'Éxito', description: state.message });
      onSuccess();
    } else if (state.message && state.errors) {
      const errorMessages = state.errors.map(e => `${e.path.join('.')}: ${e.message}`).join('\n');
      toast({
        variant: 'destructive',
        title: 'Error de validación',
        description: errorMessages,
      });
    } else if (state.message) {
       toast({
        variant: 'destructive',
        title: 'Error',
        description: state.message,
      });
    }
  }, [state, toast, onSuccess]);


  return (
    <form ref={formRef} action={dispatch} className="grid gap-4 py-4">
      {isEditing && <input type="hidden" name="id" value={vehicle.id} />}
      
      <div className="space-y-2">
        <Label htmlFor="name">Nombre del Vehículo</Label>
        <Input id="name" name="name" defaultValue={vehicle?.name} required />
      </div>
      
      <div className="space-y-2">
        <Label htmlFor="model">Modelo</Label>
        <Input id="model" name="model" defaultValue={vehicle?.model} required />
      </div>

      <div className="space-y-2">
        <Label htmlFor="pricePerDay">Precio por Día</Label>
        <Input id="pricePerDay" name="pricePerDay" type="number" defaultValue={vehicle?.pricePerDay} required />
      </div>

       <div className="space-y-2">
        <Label htmlFor="description">Descripción</Label>
        <Textarea id="description" name="description" defaultValue={vehicle?.description} required />
      </div>

      <div className="space-y-2">
        <Label htmlFor="imageUrl">URL de la Imagen</Label>
        <Input id="imageUrl" name="imageUrl" type="url" defaultValue={vehicle?.imageUrl} required />
      </div>

       <div className="space-y-2">
        <Label htmlFor="imageHint">Palabras Clave de Imagen</Label>
        <Input id="imageHint" name="imageHint" defaultValue={vehicle?.imageHint} required />
        <p className="text-xs text-muted-foreground">Dos palabras en inglés (ej: 'red sportscar').</p>
      </div>

      <SubmitButton isEditing={isEditing} />
    </form>
  );
}
