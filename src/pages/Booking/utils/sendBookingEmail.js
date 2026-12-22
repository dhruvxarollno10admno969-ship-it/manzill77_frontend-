// src/pages/Booking/utils/sendBookingEmail.js
import emailjs from "@emailjs/browser";

/** Notify the admin by email. Never throws: the booking is already saved. */
export async function sendBookingEmail(bookingId, bookingData) {
  const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
  const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
  const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

  if (!serviceId || !templateId || !publicKey) return;

  try {
    await emailjs.send(
      serviceId,
      templateId,
      {
        booking_id: bookingId,
        trip_type: bookingData.tripType,
        status: bookingData.status,
        customer_name: bookingData.customer,
        customer_email: bookingData.email,
        customer_phone: bookingData.phone,
        pickup: bookingData.pickup,
        destination: bookingData.destination,
        date: bookingData.date,
        time: bookingData.time,
        return_time: bookingData.returnTime || "N/A",
        vehicle: bookingData.vehicle,
        passengers: bookingData.passengers,
        distance: bookingData.distance,
        duration: bookingData.duration,
        fare: bookingData.fare,
      },
      { publicKey }
    );
  } catch (err) {
    console.error("EmailJS notification failed:", err);
  }
}
