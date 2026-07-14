const videoElement = document.getElementById('webcam');
const canvasElement = document.getElementById('output_canvas');
const canvasCtx = canvasElement.getContext('2d');
const statusBubble = document.getElementById('status-bubble');
const textoRegistro = document.getElementById('registro');
const htmlTargetBubble = document.getElementById('kids-target-bubble');

const timerContainer = document.getElementById('timer-container');
const timerBar = document.getElementById('timer-bar');

let actividadActual = 'ninguna'; 
let ultimaLetraDetectada = "";
let tiempoUltimaDeteccion = 0;

// Marcadores de Éxito
let gimnasiaPuntos = 0; let gimnasiaRetoActual = '✋'; 
let simonPuntos = 0; let simonRetoActual = 2; 
let objetivoPuntos = 0;
let lenguajePuntos = 0; let lenguajeRetoActual = "HOLA";
let bloqueoVerificacion = false;

let tiempoMaximo = 9000; 
let tiempoRestante = tiempoMaximo;
let intervaloTimer = null;

// Coordenadas del círculo objetivo (en porcentaje)
let objetivoActual = { xPct: 50, yPct: 50, nombre: "¡El Centro!" };
const posicionesFijas = [
    { xPct: 20, yPct: 25, nombre: "Arriba a tu Izquierda" },
    { xPct: 80, yPct: 25, nombre: "Arriba a tu Derecha" },
    { xPct: 50, yPct: 50, nombre: "¡Justo en el Centro!" },
    { xPct: 25, yPct: 75, nombre: "Abajo a tu Izquierda" },
    { xPct: 75, yPct: 75, nombre: "Abajo a tu Derecha" }
];

const retosGimnasia = [
    { emoji: '✋', nombre: '¡Mano abierta como estrella!' },
    { emoji: '👊', nombre: '¡Cierra el puño como un león!' },
    { emoji: '✌️', nombre: '¡Haz las orejitas de conejo!' }
];
const retosSimon = [2, 3, 4, 5, 6, 7, 8]; 
const retosLenguaje = ["HOLA", "CASA", "PAPA", "MAMA", "SOL", "LUNA", "BEBE", "PATO"];

// FUNCIÓN AGREGADA: El juego habla de forma interactiva para guiar al niño
function decirMensaje(texto) {
    if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(texto);
        utterance.lang = 'es-ES';
        utterance.rate = 1.1;
        window.speechSynthesis.speak(utterance);
    }
}

// RECONOCIMIENTO DE VOZ NATIVO
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let reconocimientoVoz = null;

if (SpeechRecognition) {
    reconocimientoVoz = new SpeechRecognition();
    reconocimientoVoz.continuous = true;
    reconocimientoVoz.lang = 'es-ES';
    reconocimientoVoz.interimResults = false;

    reconocimientoVoz.onresult = (event) => {
        if (actividadActual !== 'lenguaje' || bloqueoVerificacion) return;
        const resultado = event.results[event.results.length - 1][0].transcript.trim().toUpperCase();
        document.getElementById('lenguaje-escuchado').innerText = `Escuché: "${resultado}"`;

        if (resultado.includes(lenguajeRetoActual)) {
            bloqueoVerificacion = true;
            clearInterval(intervaloTimer);
            lenguajePuntos++;
            
            document.getElementById('lenguaje-puntos').innerText = lenguajePuntos;
            dispararIndicadorExito('lenguaje-puntos');
            statusBubble.innerText = "🗣️ ¡EXCELENTE PRONUNCIACIÓN! 🌟";
            decirMensaje("¡Excelente!");
            
            setTimeout(() => {
                let nuevaP = retosLenguaje[Math.floor(Math.random() * retosLenguaje.length)];
                while(nuevaP === lenguajeRetoActual) nuevaP = retosLenguaje[Math.floor(Math.random() * retosLenguaje.length)];
                lenguajeRetoActual = nuevaP;
                document.getElementById('lenguaje-reto').innerText = nuevaP;
                document.getElementById('lenguaje-texto').innerText = "🎤 Escuchando... ¡Tú puedes!";
                bloqueoVerificacion = false;
                reiniciarTemporizador();
            }, 1600);
        }
    };
    reconocimientoVoz.onerror = () => { if (actividadActual === 'lenguaje' && !bloqueoVerificacion) { try { reconocimientoVoz.start(); } catch(e){} } };
}

// FUNCIÓN CENTRAL DE RECOMPENSA VISUAL MEJORADA (Evita fallos si no hay .parentElement)
function dispararIndicadorExito(idContadorPuntos) {
    const contenedorVideo = document.querySelector('.kids-video-box');
    const elementoPuntos = document.getElementById(idContadorPuntos);

    if (contenedorVideo) {
        contenedorVideo.classList.add('efecto-acierto-video');
        setTimeout(() => contenedorVideo.classList.remove('efecto-acierto-video'), 500);
    }

    if (elementoPuntos) {
        // Si tiene caja contenedora de puntos (score-box), la animamos, sino animamos el elemento directamente
        const cajaAnimar = elementoPuntos.classList.contains('notebook-content') ? elementoPuntos : (elementoPuntos.parentElement || elementoPuntos);
        cajaAnimar.classList.add('animar-punto');
        setTimeout(() => cajaAnimar.classList.remove('animar-punto'), 400);
    }
}

// Enrutador de Actividades
window.cambiarActividad = function(nuevaActividad) {
    actividadActual = nuevaActividad;
    clearInterval(intervaloTimer);
    bloqueoVerificacion = false;
    ocultarBotonesReinicio();
    htmlTargetBubble.style.display = 'none';
    
    if (reconocimientoVoz) { try { reconocimientoVoz.stop(); } catch(e){} }
    
    document.getElementById('menu-principal').classList.remove('active');
    document.getElementById('pantalla-juego').classList.add('active');
    
    document.querySelectorAll('.kids-sub-panel').forEach(p => p.classList.remove('active'));
    document.getElementById(`seccion-${nuevaActividad}`).classList.add('active');
    
    const titulos = { 
        'señas': '🧚‍♂️ ESCRITURA MÁGICA', 
        'gimnasia': '🦁 IMITA AL ANIMAL', 
        'simon': '🐸 DANZA DE DEDOS', 
        'objetivo': '🚀 ATRAPA LA BURBUJA',
        'lenguaje': '🗣️ ECO DEL SÚPER LORO'
    };
    document.getElementById('titulo-juego-actual').innerText = titulos[nuevaActividad];
    timerContainer.style.display = (actividadActual === 'señas') ? 'none' : 'block';

    if (actividadActual === 'objetivo') {
        htmlTargetBubble.style.display = 'flex';
        generarNuevoObjetivo();
    } else if (actividadActual === 'lenguaje') {
        generarNuevoRetoLenguaje();
    } else if (actividadActual !== 'señas') {
        statusBubble.innerText = "¡A la de tres... coloca tus manitas!";
        reiniciarTemporizador();
    } else {
        statusBubble.innerText = "¡Abre tu manita frente al espejo!";
    }
};

window.volverAlMenu = function() {
    actividadActual = 'ninguna';
    clearInterval(intervaloTimer);
    htmlTargetBubble.style.display = 'none';
    if (reconocimientoVoz) { try { reconocimientoVoz.stop(); } catch(e){} }
    document.getElementById('pantalla-juego').classList.remove('active');
    document.getElementById('menu-principal').classList.add('active');
};

function reiniciarTemporizador() {
    clearInterval(intervaloTimer);
    if (bloqueoVerificacion) return;
    
    tiempoRestante = tiempoMaximo;
    timerBar.style.width = '100%';
    timerBar.style.background = '#10b981';

    intervaloTimer = setInterval(() => {
        tiempoRestante -= 100;
        let porcentaje = (tiempoRestante / tiempoMaximo) * 100;
        timerBar.style.width = `${porcentaje}%`;

        if (porcentaje < 35) timerBar.style.background = '#ef4444';
        else if (porcentaje < 65) timerBar.style.background = '#f59e0b';

        if (tiempoRestante <= 0) {
            clearInterval(intervaloTimer);
            manejarTiempoAgotado();
        }
    }, 100);
}

function manejarTiempoAgotado() {
    bloqueoVerificacion = true;
    statusBubble.innerText = "🌟 ¡El caracol se durmió! No pasa nada 🌟";
    htmlTargetBubble.style.display = 'none';
    if (reconocimientoVoz) { try { reconocimientoVoz.stop(); } catch(e){} }
    decirMensaje("¡Uh oh! Inténtalo otra vez");
    
    if (actividadActual === 'simon') {
        document.getElementById('simon-texto').innerText = "¡A descansar esos dedos!";
        document.getElementById('btn-reset-simon').style.display = 'inline-block';
    } else if (actividadActual === 'gimnasia') {
        document.getElementById('gimnasia-texto').innerText = "¡Buen intento!";
        document.getElementById('btn-reset-gimnasia').style.display = 'inline-block';
    } else if (actividadActual === 'objetivo') {
        document.getElementById('objetivo-texto').innerText = "¡La burbuja voló lejos!";
        document.getElementById('btn-reset-objetivo').style.display = 'inline-block';
    } else if (actividadActual === 'lenguaje') {
        document.getElementById('lenguaje-texto').innerText = "⏱️ ¡Tiempo cumplido!";
        document.getElementById('btn-reset-lenguaje').style.display = 'inline-block';
    }
}

function generarNuevoObjetivo() {
    const pos = posicionesFijas[Math.floor(Math.random() * posicionesFijas.length)];
    objetivoActual.xPct = pos.xPct;
    objetivoActual.yPct = pos.yPct;
    objetivoActual.nombre = pos.nombre;
    
    htmlTargetBubble.style.left = `${pos.xPct}%`;
    htmlTargetBubble.style.top = `${pos.yPct}%`;
    htmlTargetBubble.style.display = 'flex';
    
    document.getElementById('objetivo-texto').innerText = `¡Estira hacia: ${pos.nombre}!`;
    bloqueoVerificacion = false;
    reiniciarTemporizador();
}

function generarNuevoRetoLenguaje() {
    lenguajeRetoActual = retosLenguaje[Math.floor(Math.random() * retosLenguaje.length)];
    document.getElementById('lenguaje-reto').innerText = lenguajeRetoActual;
    document.getElementById('lenguaje-texto').innerText = "🎤 Escuchando... ¡Tú puedes!";
    document.getElementById('lenguaje-escuchado').innerText = "Escuché: ...";
    bloqueoVerificacion = false;
    if (reconocimientoVoz) { try { reconocimientoVoz.start(); } catch(e){} }
    reiniciarTemporizador();
}

window.forzarReinicioJuego = function() {
    bloqueoVerificacion = false;
    ocultarBotonesReinicio();
    statusBubble.innerText = "✨ ¡Preparados, listos, ya! ✨";

    if (actividadActual === 'simon') {
        simonPuntos = 0; document.getElementById('simon-puntos').innerText = simonPuntos;
        simonRetoActual = retosSimon[Math.floor(Math.random() * retosSimon.length)];
        document.getElementById('simon-reto').innerText = simonRetoActual;
        document.getElementById('simon-texto').innerText = `¡Pon ${simonRetoActual} dedos!`;
        reiniciarTemporizador();
    } else if (actividadActual === 'gimnasia') {
        const nuevoReto = retosGimnasia[Math.floor(Math.random() * retosGimnasia.length)];
        gimnasiaRetoActual = nuevoReto.emoji;
        document.getElementById('gimnasia-reto').innerText = nuevoReto.emoji;
        document.getElementById('gimnasia-texto').innerText = nuevoReto.nombre;
        reiniciarTemporizador();
    } else if (actividadActual === 'objetivo') {
        generarNuevoObjetivo();
    } else if (actividadActual === 'lenguaje') {
        generarNuevoRetoLenguaje();
    }
};

function ocultarBotonesReinicio() {
    document.getElementById('btn-reset-simon').style.display = 'none';
    document.getElementById('btn-reset-gimnasia').style.display = 'none';
    document.getElementById('btn-reset-objetivo').style.display = 'none';
    document.getElementById('btn-reset-lenguaje').style.display = 'none';
}

// Configuración del botón limpiar cuaderno
document.addEventListener('DOMContentLoaded', () => {
    const btnL = document.getElementById('btn-limpiar');
    if (btnL) { 
        btnL.addEventListener('click', () => { 
            textoRegistro.innerText = ""; 
            ultimaLetraDetectada = ""; 
        }); 
    }
});

function analizarManoUnica(landmarks) {
    const muneca = landmarks[0];
    const baseMedio = landmarks[9];
    const escalaMano = Math.sqrt(Math.pow(baseMedio.x - muneca.x, 2) + Math.pow(baseMedio.y - muneca.y, 2));

    const totalDedos = [
        Math.sqrt(Math.pow(landmarks[4].x - muneca.x, 2) + Math.pow(landmarks[4].y - muneca.y, 2)) > escalaMano * 0.9,
        Math.sqrt(Math.pow(landmarks[8].x - muneca.x, 2) + Math.pow(landmarks[8].y - muneca.y, 2)) > Math.sqrt(Math.pow(landmarks[6].x - muneca.x, 2) + Math.pow(landmarks[6].y - muneca.y, 2)),
        Math.sqrt(Math.pow(landmarks[12].x - muneca.x, 2) + Math.pow(landmarks[12].y - muneca.y, 2)) > Math.sqrt(Math.pow(landmarks[10].x - muneca.x, 2) + Math.pow(landmarks[10].y - muneca.y, 2)),
        Math.sqrt(Math.pow(landmarks[16].x - muneca.x, 2) + Math.pow(landmarks[16].y - muneca.y, 2)) > landmarks[14].y,
        Math.sqrt(Math.pow(landmarks[20].x - muneca.x, 2) + Math.pow(landmarks[20].y - muneca.y, 2)) > landmarks[18].y
    ].filter(Boolean).length;

    return {
        dedosAbiertos: totalDedos,
        xPct: baseMedio.x * 100,
        yPct: baseMedio.y * 100
    };
}

function evaluarReglasDeJuegos(listaManos) {
    if (bloqueoVerificacion || listaManos.length === 0) return;

    if (actividadActual === 'objetivo') {
        const manoUnica = listaManos[0];
        let manoInvertivaX = 100 - manoUnica.xPct; 
        let distanciaX = Math.abs(manoInvertivaX - objetivoActual.xPct);
        let distanciaY = Math.abs(manoUnica.yPct - objetivoActual.yPct);

        if (distanciaX < 18 && distanciaY < 18) {
            bloqueoVerificacion = true;
            clearInterval(intervaloTimer);
            htmlTargetBubble.style.display = 'none';
            objetivoPuntos++;
            
            document.getElementById('objetivo-puntos').innerText = objetivoPuntos;
            dispararIndicadorExito('objetivo-puntos');
            statusBubble.innerText = "🎉 ¡BURBUJA EXPLOTADA! 🎉";
            decirMensaje("¡Muy bien!");
            setTimeout(generarNuevoObjetivo, 1200);
        }
        return;
    }

    if (actividadActual === 'simon') {
        let totalDedosAmbasManos = listaManos.reduce((sum, m) => sum + m.dedosAbiertos, 0);

        if (totalDedosAmbasManos === simonRetoActual) {
            bloqueoVerificacion = true;
            clearInterval(intervaloTimer);
            simonPuntos++;
            
            document.getElementById('simon-puntos').innerText = simonPuntos;
            dispararIndicadorExito('simon-puntos');
            statusBubble.innerText = "🌈 ¡Excelente conteo con tus manos! 🌈";
            decirMensaje("¡Súper!");
            setTimeout(() => {
                let n = retosSimon[Math.floor(Math.random() * retosSimon.length)];
                while(n === simonRetoActual) n = retosSimon[Math.floor(Math.random() * retosSimon.length)];
                simonRetoActual = n;
                document.getElementById('simon-reto').innerText = n;
                document.getElementById('simon-texto').innerText = `¡Pon ${n} dedos en total!`;
                bloqueoVerificacion = false;
                reiniciarTemporizador();
            }, 1500);
        }
    }

    if (actividadActual === 'gimnasia') {
        let acierto = false;
        if (gimnasiaRetoActual === '✋' && listaManos.every(m => m.dedosAbiertos === 5)) acierto = true;
        if (gimnasiaRetoActual === '👊' && listaManos.every(m => m.dedosAbiertos === 0)) acierto = true;
        if (gimnasiaRetoActual === '✌️' && listaManos.every(m => m.dedosAbiertos === 2)) acierto = true;

        if (acierto) {
            bloqueoVerificacion = true;
            clearInterval(intervaloTimer);
            gimnasiaPuntos += 10;
            
            document.getElementById('gimnasia-puntos').innerText = gimnasiaPuntos;
            dispararIndicadorExito('gimnasia-puntos');
            statusBubble.innerText = "🎈 ¡Qué gran flexibilidad! 🎈";
            decirMensaje("¡Eres un campeón!");
            setTimeout(() => {
                const r = retosGimnasia[Math.floor(Math.random() * retosGimnasia.length)];
                gimnasiaRetoActual = r.emoji;
                document.getElementById('gimnasia-reto').innerText = r.emoji;
                document.getElementById('gimnasia-texto').innerText = r.nombre;
                bloqueoVerificacion = false;
                reiniciarTemporizador();
            }, 1500);
        }
    }
}

async function onResults(results) {
    canvasCtx.save();
    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
    if (actividadActual === 'ninguna') { canvasCtx.restore(); return; }

    let listaManosProcesadas = [];

    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        let limiteManos = (actividadActual === 'simon' || actividadActual === 'gimnasia') ? results.multiHandLandmarks.length : 1;
        if(limiteManos > 2) limiteManos = 2; 

        for (let i = 0; i < limiteManos; i++) {
            const landmarks = results.multiHandLandmarks[i];
            drawConnectors(canvasCtx, landmarks, HAND_CONNECTIONS, {color: '#38bdf8', lineWidth: 5});
            drawLandmarks(canvasCtx, landmarks, {color: '#ec4899', lineWidth: 3});
            listaManosProcesadas.push(analizarManoUnica(landmarks));
        }
    }

    if (listaManosProcesadas.length > 0) {
        evaluarReglasDeJuegos(listaManosProcesadas);

        if (actividadActual === 'señas' && listaManosProcesadas[0].dedosAbiertos === 5) {
            let ahora = Date.now();
            if ("B" !== ultimaLetraDetectada && (ahora - tiempoUltimaDeteccion > 1200)) {
                textoRegistro.innerText += "B "; 
                ultimaLetraDetectada = "B"; 
                tiempoUltimaDeteccion = ahora;
                
                dispararIndicadorExito('registro');
                statusBubble.innerText = "¡Guardaste una letra B!";
                decirMensaje("Letra B anotada");
            }
        }
    }
    canvasCtx.restore();
}

const hands = new Hands({ locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}` });
hands.setOptions({ maxNumHands: 2, modelComplexity: 1, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
hands.onResults(onResults);

const camera = new Camera(videoElement, {
    onFrame: async () => { await hands.send({image: videoElement}); },
    width: 640, height: 480
});
camera.start();