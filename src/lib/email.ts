
"use server";
import "dotenv/config";
import nodemailer from "nodemailer";

interface EmailData {
    to: string;
    name: string;
    reservationId: string;
    vehicleName: string;
    startDate: string;
    endDate: string;
}

interface AdminEmailData extends EmailData {
    adminEmail: string;
}

const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_SERVER_HOST,
    port: Number(process.env.EMAIL_SERVER_PORT),
    secure: Number(process.env.EMAIL_SERVER_PORT) === 465, // true for 465, false for other ports
    auth: {
        user: process.env.EMAIL_SERVER_USER,
        pass: process.env.EMAIL_SERVER_PASSWORD,
    },
});

export async function sendReservationConfirmationEmail({ to, name, reservationId, vehicleName, startDate, endDate }: EmailData) {
    const mailOptions = {
        from: process.env.EMAIL_FROM,
        to: to,
        subject: `Confirmación de tu reserva en AutoFlex - #${reservationId}`,
        html: `
            <h1>¡Hola, ${name}!</h1>
            <p>Tu reserva ha sido confirmada con éxito.</p>
            <h2>Detalles de la Reserva:</h2>
            <ul>
                <li><strong>ID de Reserva:</strong> ${reservationId}</li>
                <li><strong>Vehículo:</strong> ${vehicleName}</li>
                <li><strong>Desde:</strong> ${startDate}</li>
                <li><strong>Hasta:</strong> ${endDate}</li>
            </ul>
            <p>Gracias por confiar en AutoFlex. ¡Disfruta de tu viaje!</p>
        `,
    };

    await transporter.sendMail(mailOptions);
}


export async function sendAdminNotificationEmail({ adminEmail, name, reservationId, vehicleName, startDate, endDate }: AdminEmailData) {
     if (!adminEmail) {
        console.log("ADMIN_EMAIL no está configurado. Omitiendo notificación al administrador.");
        return;
    }
    const mailOptions = {
        from: process.env.EMAIL_FROM,
        to: adminEmail,
        subject: `Nueva Reserva Realizada - #${reservationId}`,
        html: `
            <h1>Nueva Reserva en AutoFlex</h1>
            <p>Se ha realizado una nueva reserva en la plataforma.</p>
            <h2>Detalles:</h2>
            <ul>
                <li><strong>Cliente:</strong> ${name}</li>
                <li><strong>ID de Reserva:</strong> ${reservationId}</li>
                <li><strong>Vehículo:</strong> ${vehicleName}</li>
                <li><strong>Desde:</strong> ${startDate}</li>
                <li><strong>Hasta:</strong> ${endDate}</li>
            </ul>
        `,
    };

    await transporter.sendMail(mailOptions);
}

