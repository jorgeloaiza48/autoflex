"use server";

import "dotenv/config";
import { z } from "zod";
import { vehicles } from "./data";
import { db } from "@/lib/firebase.server";

const reservationSchema = z.object({
  name: z.string().min(2, { message: "El nombre debe tener al menos 2 caracteres." }),
  email: z.string().email({ message: "Por favor, introduce un email válido." }),
  startDate: z.coerce.date({ required_error: "La fecha de inicio es obligatoria." }),
  endDate: z.coerce.date({ required_error: "La fecha de devolución es obligatoria." }),
  vehicleId: z.string().refine(id => vehicles.some(v => v.id === id), { message: "Vehículo no válido." }),
  userId: z.string().min(1, { message: "El ID de usuario es obligatorio." }),
}).refine((data) => data.endDate > data.startDate, {
  message: "La fecha de devolución debe ser posterior a la fecha de inicio.",
  path: ["endDate"],
});

export type State = {
  errors?: {
    name?: string[];
    email?: string[];
    startDate?: string[];
    endDate?: string[];
    vehicleId?: string[];
    userId?: string[];
  };
  message?: string | null;
  success: boolean;
};

export async function createReservation(prevState: State, formData: FormData): Promise<State> {
  const validatedFields = reservationSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    startDate: formData.get("startDate"),
    endDate: formData.get("endDate"),
    vehicleId: formData.get("vehicleId"),
    userId: formData.get("userId"),
  });

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      message: "Error en la validación. Por favor, revisa los campos.",
      success: false,
    };
  }

  try {
    const reservationData = {
      ...validatedFields.data,
      createdAt: new Date(),
    };
    await db.collection("reservas").add(reservationData);

    return {
      message: "¡Reservación creada con éxito!",
      success: true,
    };
  } catch (error) {
    console.error("Error creating reservation:", error);
    return {
        message: "Ocurrió un error al guardar la reservación. Por favor, inténtalo de nuevo.",
        success: false,
    };
  }
}

export type AuthState = {
  message: string;
  success: boolean;
};

export async function getReservationsForUser(userId: string) {
  try {
    const reservationsSnapshot = await db.collection('reservas').where('userId', '==', userId).orderBy('createdAt', 'desc').get();
    const reservations = reservationsSnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        name: data.name,
        startDate: data.startDate.toDate(),
        endDate: data.endDate.toDate(),
        vehicleId: data.vehicleId,
        createdAt: data.createdAt.toDate(),
      };
    });

    const populatedReservations = reservations.map(res => {
        const vehicle = vehicles.find(v => v.id === res.vehicleId);
        return {
            ...res,
            vehicleName: vehicle ? vehicle.name : 'Vehículo no encontrado',
            vehicleModel: vehicle ? vehicle.model : '',
            vehicleImage: vehicle ? vehicle.imageUrl : 'https://placehold.co/600x400'
        }
    });

    return populatedReservations;
  } catch (error) {
    console.error("Error fetching reservations: ", error);
    return [];
  }
}
