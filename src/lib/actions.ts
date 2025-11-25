"use server";

import "dotenv/config";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/firebase.server";
import { vehicles, getVehicleById } from "./data"; // Keep for validation reference

// Reservation Schemas and Actions
const reservationSchema = z.object({
  name: z.string().min(2, { message: "El nombre debe tener al menos 2 caracteres." }),
  email: z.string().email({ message: "Por favor, introduce un email válido." }),
  startDate: z.coerce.date({ required_error: "La fecha de inicio es obligatoria." }),
  endDate: z.coerce.date({ required_error: "La fecha de devolución es obligatoria." }),
  vehicleId: z.string().min(1, { message: "Debe seleccionar un vehículo." }),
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

    revalidatePath("/profile");
    revalidatePath("/admin");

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

export async function getReservationsForUser(userId: string) {
  if (!userId) return [];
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
        const vehicle = getVehicleById(res.vehicleId); // Using getVehicleById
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

// Admin Actions
export async function getAllReservations() {
    try {
        const reservationsSnapshot = await db.collection('reservas').orderBy('createdAt', 'desc').get();
        const reservations = reservationsSnapshot.docs.map(doc => {
            const data = doc.data();
            const vehicle = getVehicleById(data.vehicleId);
            return {
                id: doc.id,
                userName: data.name,
                userEmail: data.email,
                vehicleName: vehicle?.name || 'N/A',
                startDate: data.startDate.toDate(),
                endDate: data.endDate.toDate(),
                createdAt: data.createdAt.toDate(),
            };
        });
        return reservations;
    } catch (error) {
        console.error("Error fetching all reservations: ", error);
        return [];
    }
}


const vehicleSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(3, "El nombre debe tener al menos 3 caracteres."),
  model: z.string().min(1, "El modelo es requerido."),
  pricePerDay: z.coerce.number().positive("El precio debe ser un número positivo."),
  description: z.string().min(10, "La descripción debe tener al menos 10 caracteres."),
  imageUrl: z.string().url("Debe ser una URL de imagen válida."),
  imageHint: z.string().min(2, "El hint de la imagen es requerido."),
});

export type VehicleState = {
    errors?: z.ZodIssue[];
    message?: string | null;
    success: boolean;
};

export async function upsertVehicle(prevState: VehicleState, formData: FormData): Promise<VehicleState> {
    const validatedFields = vehicleSchema.safeParse({
        id: formData.get("id") || undefined,
        name: formData.get("name"),
        model: formData.get("model"),
        pricePerDay: formData.get("pricePerDay"),
        description: formData.get("description"),
        imageUrl: formData.get("imageUrl"),
        imageHint: formData.get("imageHint"),
    });

    if (!validatedFields.success) {
        return {
            errors: validatedFields.error.issues,
            message: "Error de validación.",
            success: false,
        };
    }

    const { id, ...vehicleData } = validatedFields.data;

    try {
        if (id) {
            // Update
            const vehicleRef = db.collection("vehicles").doc(id);
            await vehicleRef.update(vehicleData);
        } else {
            // Create
            await db.collection("vehicles").add(vehicleData);
        }

        revalidatePath("/admin");
        revalidatePath("/catalog");
        revalidatePath("/");
        
        return { message: `Vehículo ${id ? 'actualizado' : 'creado'} con éxito.`, success: true };
    } catch (error) {
        console.error("Error upserting vehicle:", error);
        return { message: "Error al guardar el vehículo.", success: false };
    }
}

export async function deleteVehicle(vehicleId: string) {
    if (!vehicleId) {
        return { message: "ID de vehículo no válido.", success: false };
    }
    try {
        await db.collection("vehicles").doc(vehicleId).delete();
        revalidatePath("/admin");
        revalidatePath("/catalog");
        revalidatePath("/");
        return { message: "Vehículo eliminado con éxito.", success: true };
    } catch (error) {
        console.error("Error deleting vehicle:", error);
        return { message: "Error al eliminar el vehículo.", success: false };
    }
}

export async function getVehicles() {
    try {
        const snapshot = await db.collection("vehicles").get();
        if (snapshot.empty) {
            console.log("No vehicles found, seeding from local data...");
            const batch = db.batch();
            vehicles.forEach(vehicle => {
                const { id, ...vehicleData } = vehicle;
                const docRef = db.collection("vehicles").doc(id);
                batch.set(docRef, vehicleData);
            });
            await batch.commit();
            
            // Re-fetch after seeding
            const seededSnapshot = await db.collection("vehicles").get();
            const seededVehicles = seededSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as (typeof vehicles[0])));
            return seededVehicles;
        }

        const dbVehicles = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as (typeof vehicles[0])));
        return dbVehicles;
    } catch (error) {
        console.error("Error fetching vehicles from Firestore, falling back to local data:", error);
        return vehicles; // Fallback to local data on error
    }
}
