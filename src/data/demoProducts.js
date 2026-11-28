// Catálogo de muestra para trabajar la interfaz antes de publicar la API.
// Estos registros usan el mismo contrato JSON definido en el PDF.
export const demoCategories = [
  { id: 1, nombre: 'Acción', descripcion: 'Combate y adrenalina', activa: true },
  { id: 2, nombre: 'Aventura', descripcion: 'Historias para explorar', activa: true },
  { id: 3, nombre: 'RPG', descripcion: 'Mundos de rol y fantasía', activa: true },
  { id: 4, nombre: 'Terror', descripcion: 'Supervivencia y horror', activa: true },
  { id: 5, nombre: 'Indie', descripcion: 'Experiencias independientes', activa: true },
  { id: 6, nombre: 'Cooperativo', descripcion: 'Juega con tu equipo', activa: true },
]

const games = [
  { nombre: 'ARC Raiders', developer: 'Embark Studios', categoriaId: 1, precio: 799, stock: 18, appId: 1808500, badge: 'Recién llegado', color: '#769d8d', descripcion: 'Explora un mundo devastado por máquinas letales. Reúne recursos, mejora tu equipo y decide qué riesgos vale la pena correr en la superficie.' },
  { nombre: 'HELLDIVERS 2', developer: 'Arrowhead Game Studios', categoriaId: 6, precio: 699, stock: 24, appId: 553850, badge: 'Más vendido', color: '#d9a548', descripcion: 'Únete a la fuerza de paz más poderosa de la galaxia. Forma un escuadrón y lucha por la libertad en intensas misiones cooperativas.' },
  { nombre: 'Resident Evil 2', developer: 'CAPCOM', categoriaId: 4, precio: 499, stock: 12, appId: 883710, badge: 'Clásico', color: '#aa5149', descripcion: 'Una pesadilla en Raccoon City. Vive la historia de Leon y Claire en una experiencia de survival horror reconstruida desde cero.' },
  { nombre: 'Resident Evil 3', developer: 'CAPCOM', categoriaId: 4, precio: 599, stock: 9, appId: 952060, badge: '', color: '#7f404c', descripcion: 'Escapa de una ciudad en ruinas mientras Nemesis te pisa los talones en esta frenética historia de supervivencia.' },
  { nombre: 'Resident Evil 4', developer: 'CAPCOM', categoriaId: 4, precio: 899, stock: 16, appId: 2050650, badge: 'Edición especial', color: '#a57946', descripcion: 'Leon S. Kennedy viaja a una aldea remota para rescatar a la hija del presidente. Un clásico de acción y horror reinventado.' },
  { nombre: 'Elden Ring', developer: 'FromSoftware', categoriaId: 3, precio: 999, stock: 15, appId: 1245620, badge: 'Favorito', color: '#a78642', descripcion: 'Recorre las Tierras Intermedias, descubre sus secretos y reclama el Círculo de Elden en una aventura de fantasía oscura.' },
  { nombre: 'Cyberpunk 2077', developer: 'CD PROJEKT RED', categoriaId: 2, precio: 799, stock: 20, appId: 1091500, badge: '', color: '#d4bf4d', descripcion: 'Conviértete en V, un mercenario que busca la inmortalidad en Night City, una metrópolis obsesionada con el poder y las modificaciones.' },
  { nombre: "Baldur's Gate 3", developer: 'Larian Studios', categoriaId: 3, precio: 1199, stock: 10, appId: 1086940, badge: 'Recomendado', color: '#b98370', descripcion: 'Reúne a tu grupo y regresa a los Reinos Olvidados en una historia de amistad, traición, sacrificio y supervivencia.' },
  { nombre: 'Hades', developer: 'Supergiant Games', categoriaId: 5, precio: 249, stock: 30, appId: 1145360, badge: 'Indie', color: '#bd624c', descripcion: 'Desafía al dios de los muertos en este roguelike de acción. Cada intento descubre nuevas armas, personajes e historias.' },
  { nombre: 'Hollow Knight', developer: 'Team Cherry', categoriaId: 5, precio: 199, stock: 25, appId: 367520, badge: '', color: '#829ab6', descripcion: 'Desciende a Hallownest, un reino subterráneo olvidado lleno de criaturas, caminos secretos y desafíos.' },
  { nombre: 'Stardew Valley', developer: 'ConcernedApe', categoriaId: 5, precio: 179, stock: 40, appId: 413150, badge: 'Relájate', color: '#7d9a65', descripcion: 'Deja la ciudad y cultiva una nueva vida en el Valle. Siembra, pesca y conoce a una comunidad llena de personalidad.' },
  { nombre: 'Red Dead Redemption 2', developer: 'Rockstar Games', categoriaId: 2, precio: 899, stock: 11, appId: 1174180, badge: '', color: '#a66d49', descripcion: 'Acompaña a Arthur Morgan y la banda de Van der Linde en una historia épica sobre el fin del Viejo Oeste.' },
  { nombre: 'The Witcher 3: Wild Hunt', developer: 'CD PROJEKT RED', categoriaId: 3, precio: 499, stock: 19, appId: 292030, badge: 'Edición completa', color: '#8b765b', descripcion: 'Recorre un continente asolado por la guerra como Geralt de Rivia, cazador de monstruos y buscador de su familia.' },
  { nombre: 'God of War', developer: 'Santa Monica Studio', categoriaId: 1, precio: 799, stock: 8, appId: 1593500, badge: '', color: '#71838d', descripcion: 'Kratos y Atreus emprenden un viaje por reinos nórdicos para cumplir una promesa y aprender a confiar el uno en el otro.' },
  { nombre: 'It Takes Two', developer: 'Hazelight Studios', categoriaId: 6, precio: 699, stock: 14, appId: 1426210, badge: 'En pareja', color: '#ca715d', descripcion: 'Una aventura cooperativa creada para jugarse de a dos. Cody y May tendrán que trabajar juntos para volver a la normalidad.' },
]

export const demoProducts = games.map((game, index) => ({
  id: index + 1,
  nombre: game.nombre,
  descripcion: game.descripcion,
  precio: game.precio,
  stock: game.stock,
  imagenUrl: `https://cdn.akamai.steamstatic.com/steam/apps/${game.appId}/library_600x900_2x.jpg`,
  categoriaId: game.categoriaId,
  activo: true,
  fechaAlta: '2026-01-15T12:00:00Z',
  developer: game.developer,
  badge: game.badge,
  color: game.color,
}))
