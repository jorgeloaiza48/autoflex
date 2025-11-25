"use server";

import "dotenv/config";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/firebase.server";
import type { Vehicle } from "./types";
import { getStorage } from "firebase-admin/storage";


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

async function getVehicleById(vehicleId: string): Promise<Vehicle | null> {
    try {
        const vehicleDoc = await db.collection("vehicles").doc(vehicleId).get();
        if (!vehicleDoc.exists) {
            return null;
        }
        return { id: vehicleDoc.id, ...vehicleDoc.data() } as Vehicle;
    } catch (error) {
        console.error("Error fetching vehicle by ID:", error);
        return null;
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

    const populatedReservations = await Promise.all(reservations.map(async (res) => {
        const vehicle = await getVehicleById(res.vehicleId);
        return {
            ...res,
            vehicleName: vehicle ? vehicle.name : 'Vehículo no encontrado',
            vehicleModel: vehicle ? vehicle.model : '',
            vehicleImage: vehicle ? vehicle.imageUrl : 'https://placehold.co/600x400'
        }
    }));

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
        const reservations = await Promise.all(reservationsSnapshot.docs.map(async (doc) => {
            const data = doc.data();
            const vehicle = await getVehicleById(data.vehicleId);
            return {
                id: doc.id,
                userName: data.name,
                userEmail: data.email,
                vehicleName: vehicle?.name || 'N/A',
                startDate: data.startDate.toDate(),
                endDate: data.endDate.toDate(),
                createdAt: data.createdAt.toDate(),
            };
        }));
        return reservations;
    } catch (error) {
        console.error("Error fetching all reservations: ", error);
        return [];
    }
}

const fileSchema = z.object({
  file: z
    .any()
    .refine((file) => file?.size > 0, "Se requiere una imagen.")
    .refine((file) => file?.size <= 5 * 1024 * 1024, `El tamaño máximo del archivo es 5MB.`)
    .refine(
      (file) => ["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(file?.type),
      "Solo se permiten formatos .jpg, .jpeg, .png y .webp."
    ).optional(),
});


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

async function uploadFileToStorage(file: Blob): Promise<string> {
    const bucket = getStorage().bucket();
    const fileName = `vehicles/${Date.now()}-${Math.random().toString(36).substring(2)}`;
    const storageFile = bucket.file(fileName);
    const buffer = Buffer.from(await file.arrayBuffer());

    await storageFile.save(buffer, {
        metadata: {
            contentType: file.type,
        },
    });

    const [url] = await storageFile.getSignedUrl({
        action: 'read',
        expires: '03-09-2491', // Far future date
    });

    return url;
}

async function deleteFileFromStorage(fileUrl: string): Promise<void> {
    if (!fileUrl) return;

    try {
        const bucket = getStorage().bucket();
        // Extract the file path from the URL
        const url = new URL(fileUrl);
        // The pathname is encoded, so we need to decode it. It looks like /v0/b/bucket-name/o/path%2Fto%2Ffile.jpg
        const decodedPath = decodeURIComponent(url.pathname);
        const filePath = decodedPath.split('/o/')[1];

        if (filePath) {
            const file = bucket.file(filePath);
            await file.delete();
        }
    } catch (error) {
        console.error("Error deleting file from storage:", error);
        // Don't throw, just log the error
    }
}


export async function upsertVehicle(prevState: VehicleState, formData: FormData): Promise<VehicleState> {
    const id = formData.get("id") as string | undefined;
    const imageFile = formData.get("imageFile") as Blob | null;
    let imageUrl = formData.get("imageUrl") as string | null;
    const oldImageUrl = formData.get("imageUrl") as string | null;

    try {
        if (imageFile && imageFile.size > 0) {
            const validatedFile = fileSchema.safeParse({ file: imageFile });
            if (!validatedFile.success) {
                return {
                    errors: validatedFile.error.issues,
                    message: "Error de validación del archivo.",
                    success: false,
                };
            }
            // Upload new image
            imageUrl = await uploadFileToStorage(imageFile);

            // If it's an edit and there was an old image, delete it
            if (id && oldImageUrl) {
                await deleteFileFromStorage(oldImageUrl);
            }
        } else if (!id && !imageUrl) {
            return { message: "Se requiere una imagen para crear un nuevo vehículo.", success: false };
        }

        const validatedFields = vehicleSchema.safeParse({
            name: formData.get("name"),
            model: formData.get("model"),
            pricePerDay: formData.get("pricePerDay"),
            description: formData.get("description"),
            imageUrl: imageUrl, // Use the potentially new imageUrl
            imageHint: formData.get("imageHint"),
        });

        if (!validatedFields.success) {
            // If validation fails and we uploaded a new image, we should delete it to avoid orphans
            if (imageUrl && imageUrl !== oldImageUrl) {
                await deleteFileFromStorage(imageUrl);
            }
            return {
                errors: validatedFields.error.issues,
                message: "Error de validación.",
                success: false,
            };
        }

        const vehicleData = validatedFields.data;

        if (id) {
            const vehicleRef = db.collection("vehicles").doc(id);
            await vehicleRef.update(vehicleData);
        } else {
            await db.collection("vehicles").add(vehicleData);
        }

        revalidatePath("/admin");
        revalidatePath("/catalog");
        revalidatePath("/");

        return { message: `Vehículo ${id ? 'actualizado' : 'creado'} con éxito.`, success: true };

    } catch (error) {
        console.error("Error upserting vehicle:", error);
        // If there's an error during DB operation, and we uploaded a new image, delete it.
        if (imageUrl && imageUrl !== oldImageUrl) {
            await deleteFileFromStorage(imageUrl);
        }
        return { message: "Error al guardar el vehículo.", success: false };
    }
}

export async function deleteVehicle(vehicleId: string) {
    if (!vehicleId) {
        return { message: "ID de vehículo no válido.", success: false };
    }
    try {
        const vehicle = await getVehicleById(vehicleId);

        if (vehicle?.imageUrl) {
            await deleteFileFromStorage(vehicle.imageUrl);
        }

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

export async function getVehicles(): Promise<Vehicle[]> {
    try {
        const snapshot = await db.collection("vehicles").get();
        if (snapshot.empty) {
            return [];
        }
        const dbVehicles = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Vehicle));
        return dbVehicles;
    } catch (error) {
        console.error("Error fetching vehicles from Firestore:", error);
        return [];
    }
}
