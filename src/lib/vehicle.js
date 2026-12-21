// Bike for small light things, car for heavy or bulky ones (the server decides, from what is in the cart).
export const VEHICLE_LABEL = { bike: 'bike', car: 'car' };
export const vehicleNote = (v) => (v === 'car' ? 'Delivered by car: it is heavy or bulky' : 'Delivered by bike: it is small and light');
