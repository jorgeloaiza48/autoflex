'use client';

import { useEffect, useState } from 'react';
import { useActionState } from 'react';
import { upsertVehicle, type VehicleState } from '@/lib/actions';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { Vehicle } from '@/lib/types';
import Image from 'next/image';

interface VehicleFormProps {
  vehicle?: Vehicle | null;
  onSuccess: () => void;
}

export function VehicleForm({ vehicle, onSuccess }: VehicleFormProps) {
  const isEditing = !!vehicle;
  const [imagePreview, setImagePreview] = useState<string | null>(
    vehicle?.imageUrl || null
  );
  const { toast } = useToast();

  const initialState: VehicleState = { message: null, errors: {}, success: false };
  const [state, formAction] = useActionState(upsertVehicle, initialState);
  
  const [isPending, setIsPending] = useState(false);

  useEffect(() => {
    if (state.success) {
      toast({ title: 'Éxito', description: state.message });
      onSuccess();
    } else if (state.message && !state.success) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: state.message,
      });
    }
    setIsPending(false);
  }, [state, toast, onSuccess]);


  function handleImageChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  }
  
  const handleSubmit = (formData: FormData) => {
    setIsPending(true);
    formAction(formData);
  }

  return (
    <form
      action={handleSubmit}
      className="grid gap-4 py-4"
    >
      {isEditing && <input type="hidden" name="id" value={vehicle?.id} />}
      <input type="hidden" name="oldImageUrl" value={vehicle?.imageUrl || ''} />
      
      <div className="space-y-2">
        <Label htmlFor="name">Nombre del Vehículo</Label>
        <Input id="name" name="name" defaultValue={vehicle?.name} required />
        {state.errors?.name && <p className="text-sm font-medium text-destructive">{state.errors.name[0]}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="model">Modelo</Label>
        <Input id="model" name="model" defaultValue={vehicle?.model} required />
         {state.errors?.model && <p className="text-sm font-medium text-destructive">{state.errors.model[0]}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="pricePerDay">Precio por Día</Label>
        <Input
          id="pricePerDay"
          name="pricePerDay"
          type="number"
          defaultValue={vehicle?.pricePerDay}
          required
        />
        {state.errors?.pricePerDay && <p className="text-sm font-medium text-destructive">{state.errors.pricePerDay[0]}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Descripción</Label>
        <Textarea
          id="description"
          name="description"
          defaultValue={vehicle?.description}
          required
        />
        {state.errors?.description && <p className="text-sm font-medium text-destructive">{state.errors.description[0]}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="imageFile">Imagen del Vehículo</Label>
        <Input
          id="imageFile"
          name="imageFile"
          type="file"
          accept="image/png, image/jpeg, image/webp"
          onChange={handleImageChange}
        />
         <p className="text-xs text-muted-foreground">
          Tamaño máximo: 5MB. Formatos: .jpg, .png, .webp.
        </p>
        {imagePreview && (
          <div className="mt-4 relative w-full aspect-video">
            <Image
              src={imagePreview}
              alt="Vista previa"
              fill
              className="rounded-md object-cover"
            />
          </div>
        )}
        {state.errors?.imageFile && <p className="text-sm font-medium text-destructive">{state.errors.imageFile[0]}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="imageHint">Palabras Clave de Imagen</Label>
        <Input
          id="imageHint"
          name="imageHint"
          defaultValue={vehicle?.imageHint}
          required
        />
        <p className="text-xs text-muted-foreground">
          Dos palabras en inglés (ej: “red sportscar”).
        </p>
         {state.errors?.imageHint && <p className="text-sm font-medium text-destructive">{state.errors.imageHint[0]}</p>}
      </div>

      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {isPending
          ? isEditing
            ? 'Guardando...'
            : 'Agregando...'
          : isEditing
          ? 'Guardar Cambios'
          : 'Agregar Vehículo'}
      </Button>
    </form>
  );
}
