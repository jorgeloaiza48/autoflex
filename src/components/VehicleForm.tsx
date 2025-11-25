'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import Image from 'next/image';
import { upsertVehicle, VehicleState } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { Vehicle } from '@/lib/types';
import { Card, CardContent } from '@/components/ui/card';

function SubmitButton({ isEditing }: { isEditing: boolean }) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
      {pending
        ? isEditing
          ? 'Actualizando...'
          : 'Guardando...'
        : isEditing
        ? 'Actualizar Vehículo'
        : 'Guardar Vehículo'}
    </Button>
  );
}

export function VehicleForm({
  vehicle,
  onSuccess,
}: {
  vehicle: Vehicle | null;
  onSuccess: () => void;
}) {
  const initialState: VehicleState = { message: null, errors: {}, success: false };
  const [state, formAction] = useActionState(upsertVehicle, initialState);
  const { toast } = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(vehicle?.imageUrl || null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    } else {
        setImagePreview(vehicle?.imageUrl || null);
    }
  };

  const handleRemoveImage = () => {
    setImagePreview(null);
    if(fileInputRef.current) {
        fileInputRef.current.value = '';
    }
  }

  useEffect(() => {
    if (state.message) {
        if (state.success) {
            toast({
                title: '¡Éxito!',
                description: state.message,
            });
            onSuccess();
        } else if (!state.success && state.errors) {
            // This handles validation errors, we don't show a toast for these
            // as they are displayed inline in the form.
        } else if (!state.success) {
            // This handles generic errors (e.g., from the catch block)
            toast({
                variant: 'destructive',
                title: 'Error al guardar',
                description: state.message,
            });
        }
    }
}, [state, onSuccess, toast]);

  return (
    <form ref={formRef} action={formAction} className="grid gap-6 py-4">
      {vehicle?.id && <input type="hidden" name="id" value={vehicle.id} />}
      {vehicle?.imageUrl && <input type="hidden" name="oldImageUrl" value={vehicle.imageUrl} />}
        
      <div className="space-y-2">
        <Label htmlFor="name">Nombre del Vehículo</Label>
        <Input
          id="name"
          name="name"
          defaultValue={vehicle?.name || ''}
          placeholder="Ej: Toyota Camry"
        />
        {state.errors?.name && <p className="text-sm font-medium text-destructive">{state.errors.name[0]}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="model">Modelo</Label>
        <Input
          id="model"
          name="model"
          defaultValue={vehicle?.model || ''}
          placeholder="Ej: Sedán"
        />
        {state.errors?.model && <p className="text-sm font-medium text-destructive">{state.errors.model[0]}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="pricePerDay">Precio por día</Label>
        <Input
          id="pricePerDay"
          name="pricePerDay"
          type="number"
          step="0.01"
          defaultValue={vehicle?.pricePerDay || ''}
          placeholder="Ej: 75.50"
        />
        {state.errors?.pricePerDay && <p className="text-sm font-medium text-destructive">{state.errors.pricePerDay[0]}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Descripción</Label>
        <Textarea
          id="description"
          name="description"
          defaultValue={vehicle?.description || ''}
          placeholder="Describe las características principales del vehículo."
        />
        {state.errors?.description && <p className="text-sm font-medium text-destructive">{state.errors.description[0]}</p>}
      </div>
      
       <div className="space-y-2">
            <Label htmlFor="imageFile">Imagen del Vehículo</Label>
            <div className="flex items-center gap-4">
                <Card className="w-32 h-20 relative overflow-hidden">
                    <CardContent className="p-0 h-full">
                    {imagePreview ? (
                        <Image src={imagePreview} alt="Vista previa" layout="fill" objectFit="cover" />
                    ) : (
                        <div className="w-full h-full bg-muted flex items-center justify-center text-xs text-muted-foreground">
                            Sin imagen
                        </div>
                    )}
                    </CardContent>
                </Card>
                <div className="flex-grow">
                    <Input
                        id="imageFile"
                        name="imageFile"
                        type="file"
                        accept="image/*"
                        ref={fileInputRef}
                        onChange={handleImageChange}
                        className="file:text-foreground"
                    />
                     {imagePreview && (
                        <Button variant="link" size="sm" onClick={handleRemoveImage} className="mt-1 px-0 h-auto">
                            Quitar imagen
                        </Button>
                    )}
                </div>
            </div>
            <p className="text-xs text-muted-foreground">Tamaño máximo: 5MB. Formatos: JPG, PNG, WEBP.</p>
            {state.errors?.imageFile && <p className="text-sm font-medium text-destructive">{state.errors.imageFile[0]}</p>}
        </div>

      <div className="space-y-2">
        <Label htmlFor="imageHint">Palabras Clave de Imagen (para IA)</Label>
        <Input
          id="imageHint"
          name="imageHint"
          defaultValue={vehicle?.imageHint || ''}
          placeholder="Ej: blue sedan"
        />
        {state.errors?.imageHint && <p className="text-sm font-medium text-destructive">{state.errors.imageHint[0]}</p>}
      </div>
        
      <SubmitButton isEditing={!!vehicle} />
    </form>
  );
}
