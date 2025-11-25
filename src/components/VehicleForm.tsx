'use client';

import { useTransition, useState } from 'react';
import { upsertVehicle } from '@/lib/actions';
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
  const [isPending, startTransition] = useTransition();

  async function handleSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await upsertVehicle(null as any, formData);

      if (result.success) {
        toast({ title: 'Éxito', description: result.message });
        onSuccess();
      } else {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: result.message || 'Ocurrió un error',
        });
      }
    });
  }

  function handleImageChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  }

  return (
    <form
      action={handleSubmit}
      encType="multipart/form-data"
      className="grid gap-4 py-4"
    >
      {isEditing && <input type="hidden" name="id" value={vehicle?.id} />}
      <input type="hidden" name="oldImageUrl" value={vehicle?.imageUrl || ''} />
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
        <Input
          id="pricePerDay"
          name="pricePerDay"
          type="number"
          defaultValue={vehicle?.pricePerDay}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Descripción</Label>
        <Textarea
          id="description"
          name="description"
          defaultValue={vehicle?.description}
          required
        />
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
