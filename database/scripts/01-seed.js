const PASSWORD_HASH = "$2b$10$ji280zdAqkxuv5tjkCmq0uKZ3Xp.eAUOGKoB7kCJ3IGtvsh434HZK";

const now = new Date();
const daysAgo = (days) => new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

// ─── Usuarios ────────────────────────────────────────────────────────────────

const borisale = { _id: new ObjectId(), username: "profe", email: "borisale@cgearbs.dev", role: "admin" };
const ander = { _id: new ObjectId(), username: "ander", email: "ander@cgearbs.com", role: "entrenador" };
const urko = { _id: new ObjectId(), username: "urko", email: "urko@cgearbs.com", role: "entrenador" };
const ana = { _id: new ObjectId(), username: "ana", email: "ana@ejem.com", role: "user" };
const carlos = { _id: new ObjectId(), username: "carlos", email: "carlos@ejem.com", role: "user" };

db.users.insertMany(
    [borisale, ander, urko, ana, carlos].map((user) => ({
        ...user,
        password: PASSWORD_HASH,
        createdAt: daysAgo(30),
        updatedAt: daysAgo(30),
        __v: 0,
    })),
);

// ─── routines ────────────────────────────────────────────────────────────────────

const routine = (author, data, days = 7) => ({
    ...data,
    author: author._id,
    createdAt: daysAgo(days),
    updatedAt: daysAgo(days),
    __v: 0,
});

db.routines.insertMany([
    // --- Rutinas de Ander ---
    routine(
        ander,
        {
            name: "Fuerza máxima de dedos en regletas",
            errorMessage: "Detener el ejercicio si se siente dolor agudo en las poleas de los dedos.",
            description:
                "Sesión enfocada en suspensiones máximas en regleta de 20mm. Realizar 5 series de 10 segundos de suspensión con 3 minutos de descanso completo entre series. Calentar progresivamente antes de añadir lastre.",
            code: "HANG_20MM_5X10S_REST180",
            climbingTypes: ["boulder", "lead"],
        },
        8,
    ),
    routine(
        ander,
        {
            name: "Resistencia anaeróbica láctica (4x4 en plafón)",
            errorMessage: "Si no se logra completar el tercer bloque, reducir un grado la dificultad.",
            description:
                "Seleccionar 4 bloques de boulder de dificultad media-alta (6B - 7A). Escalar los 4 bloques seguidos sin descanso entre ellos. Descansar 4 minutos al terminar la ronda y repetir 4 veces.",
            code: "4X4_BOULDER_ENDURANCE",
            climbingTypes: ["boulder", "psicobloc"],
        },
        6,
    ),
    routine(
        ander,
        {
            name: "Potencia de contacto en Campus Board",
            errorMessage: "No recomendado para escaladores con menos de 2 años de experiencia continua.",
            description:
                "Ejercicios de lanzamientos dinámicos en listones medianos (1-3-5 y 1-4-7). Mantener los hombros activos y evitar bloquear en exceso al recepcionar. 4 series por brazo con 3 minutos de pausa.",
            code: "CAMPUS_POWER_147",
            climbingTypes: ["boulder", "speed"],
        },
        4,
    ),
    routine(
        ander,
        {
            name: "Técnica de pies y precisión en placa",
            description:
                "Escalada en muro vertical o ligeramente tumbado utilizando únicamente presas de pie diminutas. Realizar travesías de 15 movimientos buscando silencio total al apoyar los gatos.",
            climbingTypes: ["boulder", "lead", "trad"],
        },
        2,
    ),

    // --- Rutinas de Urko ---
    routine(
        urko,
        {
            name: "Continuidad aeróbica ARC (30 minutos)",
            errorMessage: "Si el bombeo impide chapar o agarrar con control, bajar a reposar sin soltarse.",
            description:
                "Escalada continua durante 30 minutos a baja intensidad (2 o 3 grados por debajo del máximo a vista) sin tocar el suelo. Mantener el antebrazo ligeramente bombeado pero siempre recuperable.",
            code: "ARC_CONTINUITY_30M",
            climbingTypes: ["lead", "trad", "big wall"],
        },
        7,
    ),
    routine(
        urko,
        {
            name: "Gestión de empotramientos y fisuras",
            errorMessage: "Usar esparadrapo de protección en el dorso de las manos para evitar rozaduras.",
            description:
                "Práctica de técnicas de cerrojo de dedos, manos y puños en fisura artificial o roca. Realizar 6 largos de 15 metros alternando tamaños de fisura y practicando la colocación rápida de seguros flotantes.",
            code: "CRACK_JAMMING_TECH",
            climbingTypes: ["trad", "big wall", "alpinism"],
        },
        5,
    ),
    routine(
        urko,
        {
            name: "Resistencia mental y control de respiración",
            errorMessage: "Asegurar correctamente la línea de caída antes de realizar ejercicios sin cuerda.",
            description:
                "Escalada en top-rope o de primero en vías exigentes realizando paradas obligatorias de 15 segundos en posiciones incómodas para practicar respiración diafragmática y relajación muscular.",
            code: "MENTAL_BREATH_CONTROL",
            climbingTypes: ["lead", "free soloing", "psicobloc"],
        },
        3,
    ),
    routine(
        urko,
        {
            name: "Acondicionamiento físico para alpinismo",
            description:
                "Circuito mixto de resistencia cardiovascular con mochila cargada (10-12 kg) combinado con travesías de resistencia en muro con botas rígidas o calzado técnico.",
            climbingTypes: ["alpinism", "big wall"],
        },
        1,
    ),
]);

print("✅ CGearBS: datos iniciales cargados (5 usuarios y 8 rutinas)");
