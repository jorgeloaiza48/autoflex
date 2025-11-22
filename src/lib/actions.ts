"use server";

import { z } from "zod";
import { vehicles } from "./data";

const reservationSchema = z.object({
  name: z.string().min(2, { message: "El nombre debe tener al menos 2 caracteres." }),
  email: z.string().email({ message: "Por favor, introduce un email válido." }),
  startDate: z.coerce.date({ required_error: "La fecha de inicio es obligatoria." }),
  endDate: z.coerce.date({ required_error: "La fecha de devolución es obligatoria." }),
  vehicleId: z.string().refine(id => vehicles.some(v => v.id === id), { message: "Vehículo no válido." }),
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
  });

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      message: "Error en la validación. Por favor, revisa los campos.",
      success: false,
    };
  }

  // Here you would typically save the data to your database (e.g., Firestore)
  // For this example, we'll just log it and simulate success.
  console.log("Reservation data:", validatedFields.data);

  // Simulate a delay
  await new Promise(resolve => setTimeout(resolve, 1000));

  return {
    message: "¡Reservación creada con éxito!",
    success: true,
  };
}
