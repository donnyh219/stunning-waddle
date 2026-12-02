export const CAR_DATABASE = [];
const bodyTypes = ['GT-R', 'Hypercar', 'Coupe', 'Sedan', 'Muscle', 'Pro-Stock', 'Prototype'];

for (let i = 1; i <= 50; i++) {
  const type = bodyTypes[i % bodyTypes.length];
  CAR_DATABASE.push({
    id: i,
    name: `Apex ${type} MK-${i < 10 ? '0' + i : i}`,
    type: type,
    topSpeed: 175 + (i * 3.1),              // Max km/h
    acceleration: 7.5 + (i * 0.16),         // Drive power
    handling: 2.1 + (i * 0.022),           // Angular responsiveness
    braking: 11.5 + (i * 0.12),            // Retardation force
    mass: 1450 - (i * 9),                  // KG
    color: `hsl(${(i * 27) % 360}, 75%, 48%)`
  });
}
