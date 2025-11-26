
"use server";

import "dotenv/config";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { db, storage } from "@/lib/firebase.server";
import type { Vehicle } from "./types";
import { v2 as cloudinary } from 'cloudinary';
import { sendReservationConfirmationEmail, sendAdminNotificationEmail } from "./email";
import { format } from "date-fns";
import { es } from "date-fns/locale";

// Configure Cloudinary
cloudinary.config({ 
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME, 
  api_key: process.env.CLOUDINARY_API_KEY, 
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});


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
  
  const { vehicleId, email, name, startDate, endDate } = validatedFields.data;

  try {
    const reservationData = {
      ...validatedFields.data,
      createdAt: new Date(),
    };
    const docRef = await db.collection("reservas").add(reservationData);
    const reservationId = docRef.id;

    // Fetch vehicle details for email
    const vehicle = await getVehicleById(vehicleId);
    if (!vehicle) {
        // Handle case where vehicle is not found, though unlikely if form is populated correctly
        console.error(`Vehicle with ID ${vehicleId} not found for reservation ${reservationId}`);
        // Still treat reservation as success, but log the issue.
    }

    // Prepare email data
    const emailData = {
      to: email,
      name,
      reservationId,
      vehicleName: vehicle?.name || 'N/A',
      startDate: format(startDate, 'PPP', { locale: es }),
      endDate: format(endDate, 'PPP', { locale: es }),
    };

    // Send emails
    try {
        await sendReservationConfirmationEmail(emailData);
        await sendAdminNotificationEmail({ ...emailData, adminEmail: process.env.ADMIN_EMAIL! });
    } catch (emailError) {
        // Log email error but don't fail the whole operation
        console.error(`[Reservation ${reservationId}] Failed to send confirmation emails:`, emailError);
        // Optionally, you could return a specific message to the user
    }

    revalidatePath("/profile");
    revalidatePath("/admin");

    return {
      message: "¡Reservación creada con éxito! Recibirás un correo de confirmación.",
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
        // Convert dates to ISO strings for serialization
        startDate: data.startDate.toDate().toISOString(),
        endDate: data.endDate.toDate().toISOString(),
        vehicleId: data.vehicleId,
        createdAt: data.createdAt.toDate().toISOString(),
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

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

const vehicleFormSchema = z.object({
  id: z.string().optional(),
  oldImageUrl: z.string().optional(),
  name: z.string().min(3, "El nombre debe tener al menos 3 caracteres."),
  model: z.string().min(1, "El modelo es requerido."),
  pricePerDay: z.coerce.number().positive("El precio debe ser un número positivo."),
  description: z.string().min(10, "La descripción debe tener al menos 10 caracteres."),
  imageHint: z.string().min(2, "Las palabras clave de la imagen son requeridas."),
  imageFile: z.instanceof(File)
    .optional()
    .refine((file) => !file || file.size <= MAX_FILE_SIZE, `El tamaño máximo es 5MB.`)
    .refine(
      (file) => !file || ACCEPTED_IMAGE_TYPES.includes(file.type),
      "Solo se permiten formatos .jpg, .jpeg, .png y .webp."
    ),
});


export type VehicleState = {
    errors?: z.ZodError<typeof vehicleFormSchema>['formErrors']['fieldErrors'];
    message?: string | null;
    success: boolean;
};

async function uploadFileToCloudinary(file: File): Promise<string> {
    const buffer = Buffer.from(await file.arrayBuffer());
    
    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
            { folder: "autoflex-vehicles" },
            (error, result) => {
                if (error) {
                    reject(error);
                } else if (result) {
                    resolve(result.secure_url);
                } else {
                    reject(new Error("Cloudinary upload failed without error."));
                }
            }
        );
        uploadStream.end(buffer);
    });
}

function getPublicIdFromUrl(url: string): string | null {
    try {
        const parts = url.split('/');
        const versionIndex = parts.findIndex(part => part.startsWith('v') && !isNaN(Number(part.substring(1))));
        if (versionIndex !== -1 && versionIndex < parts.length -1) {
            // Rejoin the path after the folder name which is the segment after the version
            const publicIdWithExtension = parts.slice(versionIndex + 2).join('/');
            const publicId = publicIdWithExtension.substring(0, publicIdWithExtension.lastIndexOf('.'));
             // The publicId should include the folder name
            return `${parts[versionIndex + 1]}/${publicId}`;
        }
        return null;
    } catch (e) {
        console.error("Could not extract public_id from url:", e);
        return null;
    }
}


async function deleteFileFromCloudinary(fileUrl: string): Promise<void> {
    if (!fileUrl) {
      return;
    }

    const publicId = getPublicIdFromUrl(fileUrl);
    if (!publicId) {
        console.error("Could not determine public_id from URL:", fileUrl);
        return;
    }

    try {
        await cloudinary.uploader.destroy(publicId);
    } catch (error) {
        console.error("Error deleting file from Cloudinary:", error);
    }
}


export async function upsertVehicle(prevState: VehicleState, formData: FormData): Promise<VehicleState> {
    const rawData = {
        id: formData.get("id") || undefined,
        oldImageUrl: formData.get("oldImageUrl") || undefined,
        name: formData.get("name"),
        model: formData.get("model"),
        pricePerDay: formData.get("pricePerDay"),
        description: formData.get("description"),
        imageHint: formData.get("imageHint"),
        imageFile: formData.get("imageFile") instanceof File && (formData.get("imageFile") as File).size > 0 ? formData.get("imageFile") : undefined,
    };

    const validatedFields = vehicleFormSchema.safeParse(rawData);

    if (!validatedFields.success) {
        return {
            errors: validatedFields.error.flatten().fieldErrors,
            message: "Error de validación. Por favor, revisa los campos.",
            success: false,
        };
    }
    
    const { id, name, model, pricePerDay, description, imageHint, oldImageUrl, imageFile } = validatedFields.data;

    let newImageUrl: string | undefined = oldImageUrl;
    
    try {
        if (!id && !imageFile) {
            return { 
               errors: { imageFile: ["La imagen es requerida para crear un nuevo vehículo."] },
               message: "Se requiere una imagen.",
               success: false
           };
       }
        
        if (imageFile) {
            newImageUrl = await uploadFileToCloudinary(imageFile);
            if (oldImageUrl && newImageUrl !== oldImageUrl) {
                await deleteFileFromCloudinary(oldImageUrl);
            }
        }
        
        const vehicleData = {
            name,
            model,
            pricePerDay,
            description,
            imageUrl: newImageUrl,
            imageHint,
        };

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
        
        if (newImageUrl && newImageUrl !== oldImageUrl) {
            await deleteFileFromCloudinary(newImageUrl);
        }

        const errorMessage = error instanceof Error ? error.message : "Ocurrió un error desconocido.";
        return { message: `Error al guardar el vehículo: ${errorMessage}`, success: false };
    }
}

export async function deleteVehicle(vehicleId: string) {
    if (!vehicleId) {
        return { message: "ID de vehículo no válido.", success: false };
    }
    try {
        const vehicle = await getVehicleById(vehicleId);

        if (vehicle?.imageUrl) {
            await deleteFileFromCloudinary(vehicle.imageUrl);
        }

        await db.collection("vehicles").doc(vehicleId).delete();

        revalidatePath("/admin");
        revalidatePath("/catalog");
        revalidatePath("/");
        return { message: "Vehículo eliminado con éxito.", success: true };
    } catch (error) {
        console.error("Error deleting vehicle:", error);
        const errorMessage = error instanceof Error ? error.message : "Ocurrió un error desconocido.";
        return { message: `Error al eliminar el vehículo: ${errorMessage}`, success: false };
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

    

    