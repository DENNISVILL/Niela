const canvas = document.getElementById('spaceCanvas');
const ctx = canvas.getContext('2d');
const pantallaInicio = document.getElementById('pantalla-inicio');

let width, height, cx, cy;
let camX = 0, camY = 0;
let targetCamX = 0, targetCamY = 0;
const zMax = 2000; // Profundidad máxima del túnel 3D
const speedBase = 25; // Velocidad de viaje general super rápida
let particles = [];

// COLORES PARA LAS ESTRELLAS
const starColors = ["#ffffff", "#ffffff", "#ffffff", "#00d4ff", "#ff0a54", "#b300ff", "#00ffcc"];

// FRASES ALENTADORAS PARA DANIELA
const frases = [
    "Eres maravillosa", "Eres valiente", "Eres fuerte", "Eres especial", "Eres única", 
    "Eres increíble", "Eres admirable", "Eres inteligente", "Eres brillante", "Eres capaz", 
    "Eres luchadora", "Eres inspiradora", "Eres auténtica", "Eres sincera", "Eres leal", 
    "Eres fiel", "Eres noble", "Eres buena persona", "Eres amable", "Eres gentil", 
    "Eres cariñosa", "Eres tierna", "Eres comprensiva", "Eres paciente", "Eres optimista", 
    "Eres positiva", "Eres alegre", "Eres divertida", "Eres luz", "Eres energía bonita", 
    "Eres un gran apoyo", "Eres confiable", "Eres alguien valioso", "Eres importante", 
    "Eres un ejemplo", "Eres perseverante", "Eres constante", "Eres dedicada", "Eres responsable", 
    "Eres fuerte por dentro", "Eres valiente ante todo", "Eres alguien que suma", 
    "Eres alguien que inspira", "Eres alguien especial en mi vida", "Eres alguien que brilla", 
    "Eres alguien con un gran corazón", "Eres alguien que merece lo mejor", 
    "Eres alguien que no se rinde", "Eres simplemente increíble"
];

// STICKERS / PHOTOS
const stickersImg = [];
const imgNames = [
    "1.png",
    "2.png",
    "3.png",
    "5.png",
    "WhatsApp Image 2026-03-23 at 22.52.03.jpeg",
    "WhatsApp Image 2026-03-23 at 22.52.13.jpeg",
    "WhatsApp Image 2026-03-23 at 22.52.29.jpeg",
    "WhatsApp Image 2026-03-23 at 22.52.40.jpeg",
    "WhatsApp Image 2026-03-23 at 22.53.16.jpeg"
];

for (let name of imgNames) {
    let img = new Image();
    img.src = `img/${name}`;
    stickersImg.push(img);
}

function initCanvas() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    cx = width / 2;
    cy = height / 2;
}
window.addEventListener('resize', initCanvas);
initCanvas();

// ==========================================
// INTERACCIÓN Y CÁMARA ESPACIAL (Nave espacial)
// ==========================================
let isDragging = false;
let startMouseX = 0, startMouseY = 0;

function onPointerDown(e) {
    isDragging = true;
    startMouseX = e.touches ? e.touches[0].clientX : e.clientX;
    startMouseY = e.touches ? e.touches[0].clientY : e.clientY;
}
function onPointerMove(e) {
    if (!isDragging) return;
    let currentX = e.touches ? e.touches[0].clientX : e.clientX;
    let currentY = e.touches ? e.touches[0].clientY : e.clientY;
    let dx = currentX - startMouseX;
    let dy = currentY - startMouseY;
    
    // Desplazar la nave en los ejes X,Y (mundo) en vez del punto de fuga
    targetCamX += dx * 2.5;
    targetCamY += dy * 2.5;
    
    // Limitar el movimiento de la nave para no salir del cúmulo de estrellas
    let limit = 2500;
    targetCamX = Math.max(-limit, Math.min(limit, targetCamX));
    targetCamY = Math.max(-limit, Math.min(limit, targetCamY));

    startMouseX = currentX;
    startMouseY = currentY;
}
function onPointerUp(e) {
    isDragging = false; 
}

canvas.addEventListener('mousedown', onPointerDown);
window.addEventListener('mousemove', onPointerMove);
window.addEventListener('mouseup', onPointerUp);

canvas.addEventListener('touchstart', onPointerDown, {passive: true});
window.addEventListener('touchmove', onPointerMove, {passive: true});
window.addEventListener('touchend', onPointerUp);

// ==========================================
// CLASES DEL ENTORNO 3D
// ==========================================

// 1. ESTRELLAS DEL FONDO
class Star {
    constructor() {
        this.reset();
    }
    reset() {
        // Distribuir estrellas en un espacio 3D hiper-ancho (+/- ancho)
        this.x = (Math.random() - 0.5) * width * 3;
        this.y = (Math.random() - 0.5) * height * 3;
        this.z = Math.random() * zMax;
        this.pz = this.z; // Tracking de Z previo para dibujar el "Trail"
        // Estrellas más pequeñas
        this.size = Math.random() * 1.5 + 0.5;
        // Algunas estrellas dejan estela (trail) si están lejos del centro en X/Y
        let distCenter = Math.sqrt(this.x * this.x + this.y * this.y);
        this.isTrail = (Math.random() > 0.5 && distCenter > 200);
        // Color aleatorio
        this.colorStr = starColors[Math.floor(Math.random() * starColors.length)];
    }
    update() {
        this.pz = this.z;
        this.z -= speedBase;
        if (this.z <= 0) this.reset();
    }
    draw(ctx) {
        // Proyección de perspectiva normal cruzando Z
        let x = ((this.x + camX) / this.z) * 500 + cx;
        let y = ((this.y + camY) / this.z) * 500 + cy;
        
        let px = ((this.x + camX) / this.pz) * 500 + cx;
        let py = ((this.y + camY) / this.pz) * 500 + cy;

        // Escala basada en la distancia Z
        let s = (1 - this.z / zMax) * this.size;
        
        // No dibujar centro muerto donde causaría fallo por división
        if (x < 0 || x > width || y < 0 || y > height) return;

        let curAlpha = Math.max(0, 1 - (this.z / zMax)); // desvanece al nacer en el horizonte remoto

        // Transformamos el string hexadecimal a rgba para manejar el canal Alpha visualmente
        ctx.fillStyle = this.colorStr; // Para arc fill si cambiamos a hex+alpha
        ctx.globalAlpha = curAlpha;
        
        ctx.strokeStyle = this.colorStr;
        ctx.lineWidth = s;

        if (this.isTrail) {
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(x, y);
            ctx.stroke();
        } else {
            ctx.beginPath();
            ctx.arc(x, y, s, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1.0; // reset
    }
}

// 2. TEXTOS FLOTANTES
class FloatingText {
    constructor() {
        this.reset(true); // Spawn initial scattered
    }
    reset(initScattered = false) {
        this.x = (Math.random() - 0.5) * width * 1.2;
        this.y = (Math.random() - 0.5) * height * 1.2;
        this.z = initScattered ? Math.random() * zMax : zMax + Math.random() * 1000;
        let baseText = frases[Math.floor(Math.random() * frases.length)];
        let estrella = ['✨', '⭐', '🌟'][Math.floor(Math.random() * 3)];
        this.text = baseText + " " + estrella;
        this.rot = (Math.random() - 0.5) * 0.4; // Ligero cabeceo
    }
    update() {
        this.z -= speedBase * 0.7; // Un poco más lentos que las estrellas
        if (this.z <= 0) this.reset();
    }
    draw(ctx) {
        if (this.z > zMax) return; // Nace más lejos, esperar a que entre al túnel visible
        
        let x = ((this.x + camX) / this.z) * 500 + cx;
        let y = ((this.y + camY) / this.z) * 500 + cy;
        // Escalado REDUCIDO para que las palabras no ocupen pantalla completa
        // Antes era * 4, ahora limitamos a * 2.2 máximo
        let scale = Math.max(0.1, (zMax - this.z) / zMax) * 2.2;

        if (x < -300 || x > width + 300 || y < -300 || y > height + 300) return;

        // Lógica de desvanecimiento (aparece leios, se funde cuando atraviesa la pantalla frente)
        let alpha = 1;
        if (this.z > zMax - 300) alpha = (zMax - this.z) / 300; // fade in en el fondo
        else if (this.z < 150) alpha = this.z / 150; // fade out al atravesarnos

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(this.rot);
        ctx.scale(scale, scale);
        
        // Estética moderna y neón rosa
        ctx.font = "bold 22px 'Montserrat'";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        
        ctx.shadowBlur = 0; // Optimizado para no causar LAG
        ctx.fillStyle = `rgba(255, 180, 220, ${alpha})`;
        
        ctx.fillText(this.text, 0, 0);
        ctx.restore();
    }
}

// 3. STICKERS FLOTANTES
class FloatingSticker {
    constructor() {
        this.reset(true);
    }
    reset(initScattered = false) {
        this.x = (Math.random() - 0.5) * width * 1.5;
        this.y = (Math.random() - 0.5) * height * 1.5;
        this.z = initScattered ? Math.random() * zMax : zMax + Math.random() * 1500;
        this.imgIndex = Math.floor(Math.random() * stickersImg.length);
        this.rot = (Math.random() - 0.5) * 0.6; // Ligera rotación flotante
    }
    update() {
        this.z -= speedBase * 0.55; // Ligeramente más lento
        if (this.z <= 0) this.reset();
    }
    draw(ctx) {
        if (this.z > zMax) return;
        let img = stickersImg[this.imgIndex];
        
        // Verificar que la imagen exista y se haya cargado (evitar quiebres si falta alguna foto)
        if (!img.complete || img.naturalWidth === 0) return;
        
        let x = ((this.x + camX) / this.z) * 500 + cx;
        let y = ((this.y + camY) / this.z) * 500 + cy;
        // Limitar tamaño máximo estricto para las fotos
        let s_factor = (1 - this.z / zMax);
        let maxDisplayWidth = 260; // Máximo ancho en pixeles de una foto
        
        // Si la foto es vertical, su ancho será menor manteniéndola estética
        let dWidth = maxDisplayWidth * s_factor;
        let dHeight = (img.naturalHeight / img.naturalWidth) * dWidth;

        if (x < -dWidth || x > width + dWidth || y < -dHeight || y > height + dHeight) return;

        let alpha = 1;
        if (this.z > zMax - 400) alpha = (zMax - this.z) / 400; 
        else if (this.z < 250) alpha = this.z / 250;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(this.rot);
        
        // Borde fotográfico tipo Polaroid a las imágenes
        ctx.globalAlpha = alpha;
        ctx.fillStyle = "white";
        ctx.shadowBlur = 0; // Optimización de LAG
        
        let border = 6 * s_factor; // borde dinámico
        ctx.fillRect(-dWidth / 2 - border, -dHeight / 2 - border, dWidth + border*2, dHeight + border*2);
        
        // Dibujamos la foto encima del rectángulo blanco
        ctx.drawImage(img, -dWidth / 2, -dHeight / 2, dWidth, dHeight);
        
        ctx.restore();
    }
}

// POBLANDO EL UNIVERSO (Versión Optimizada Ligera)
for (let i = 0; i < 350; i++) particles.push(new Star());
for (let i = 0; i < 15; i++)  particles.push(new FloatingText());
for (let i = 0; i < 10; i++)  particles.push(new FloatingSticker()); 

// MOTOR PRINCIPAL
function animate() {
    // Lerp Nave Espacial (suavizar la navegación del mundo X/Y)
    camX += (targetCamX - camX) * 0.1;
    camY += (targetCamY - camY) * 0.1;

    // Dibujar fondo dejando un ligero rastro para suavizar movimiento (motion blur)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)'; 
    ctx.fillRect(0, 0, width, height);

    // Ordenar elementos para que los de Z más lejana (mayor Z) se dibujen PRIMERO y queden detrás
    particles.sort((a, b) => b.z - a.z);

    for (let p of particles) {
        p.update();
        p.draw(ctx);
    }
    
    requestAnimationFrame(animate);
}

// Interacción inicial
pantallaInicio.addEventListener('click', () => {
    pantallaInicio.classList.add('oculta');
    canvas.classList.add('visible');
    animate();
});
