import { useState, useEffect, useRef } from 'react';
import * as tmImage from '@teachablemachine/image';
import './App.css'; 
function App() {
  // URL del modelo de Teachable Machine
  const URL = "https://teachablemachine.withgoogle.com/models/bneFAKwHY/"; 

  const [model, setModel] = useState(null);
  const [webcam, setWebcam] = useState(null);
  const [currentGesture, setCurrentGesture] = useState("Cargando...");
  const [gameStatus, setGameStatus] = useState("ready"); 
  const [count, setCount] = useState(3);
  const [resultMessage, setResultMessage] = useState("");
  const webcamRef = useRef(null);

  // Inicialización del modelo y la cámara
  useEffect(() => {
    const init = async () => {
      const modelURL = URL + "model.json";
      const metadataURL = URL + "metadata.json";

      // 1. Cargar el modelo
      const loadedModel = await tmImage.load(modelURL, metadataURL);
      setModel(loadedModel);

      // 2. Configurar la webcam
      const flip = true; 
      const webcamInstance = new tmImage.Webcam(400, 400, flip); 
      await webcamInstance.setup(); 
      await webcamInstance.play();
      setWebcam(webcamInstance);

      // 3. Añadir la webcam al DOM (al div con ref)
      if (webcamRef.current) {
        webcamRef.current.appendChild(webcamInstance.canvas);
      }

      // 4. Iniciar el bucle de predicción
      window.requestAnimationFrame(() => loop(webcamInstance, loadedModel));
    };

    init();
  }, []);

  // Bucle infinito para actualizar la cámara y predecir
  const loop = async (webcamInstance, loadedModel) => {
    webcamInstance.update(); // Actualizar frame de video
    await predict(webcamInstance, loadedModel);
    window.requestAnimationFrame(() => loop(webcamInstance, loadedModel));
  };

  // Función de predicción
  const predict = async (webcamInstance, loadedModel) => {
    const prediction = await loadedModel.predict(webcamInstance.canvas);
    
    // Buscamos la clase con mayor probabilidad
    let highestProb = 0;
    let gesture = "";
    
    prediction.forEach(p => {
      if (p.probability > highestProb) {
        highestProb = p.probability;
        gesture = p.className;
      }
    });

    // Actualizamos el estado solo si la certeza es alta
    if (highestProb > 0.8) {
      setCurrentGesture(gesture);
    }
  };

  // --- LÓGICA DEL JUEGO ---
  const playGame = () => {
    setGameStatus("counting");
    setCount(3);
    setResultMessage("");

    // Cuenta atrás simple
    let counter = 3;
    const interval = setInterval(() => {
      counter--;
      setCount(counter);
      
      if (counter === 0) {
        clearInterval(interval);
        finishGame();
      }
    }, 1000);
  };

  const finishGame = () => {
    // 1. Obtener jugada del usuario (la que tenga detectada en ese momento)
    // Usamos una variable temporal porque el estado puede tener un ligero delay en el closure
    const userMove = currentGesture; 

    // 2. Jugada de la máquina
    const moves = ["Piedra", "Papel", "Tijera"];
    const cpuMove = moves[Math.floor(Math.random() * moves.length)];

    // 3. Determinar ganador
    let result = "";
    
    if (userMove === "Nada" || !moves.includes(userMove)) {
      result = "⚠️ No detecté tu mano. ¡Inténtalo de nuevo!";
    } else if (userMove === cpuMove) {
      result = `🤝 Empate. Ambos sacaron ${userMove}`;
    } else if (
      (userMove === "Piedra" && cpuMove === "Tijera") ||
      (userMove === "Papel" && cpuMove === "Piedra") ||
      (userMove === "Tijera" && cpuMove === "Papel")
    ) {
      result = `🏆 ¡Ganas tú! ${userMove} gana a ${cpuMove}`;
    } else {
      result = `🤖 Gana la CPU. ${cpuMove} gana a ${userMove}`;
    }

    setResultMessage(result);
    setGameStatus("result");
  };

  return (
    <div style={{ textAlign: 'center', fontFamily: 'Arial, sans-serif', padding: '20px' }}>
      <h1>🎮 Piedra, Papel, Tijera (IA)</h1>
      <p>Haz tu gesto frente a la cámara</p>

      {/* Contenedor de la Webcam */}
      <div 
        ref={webcamRef} 
        style={{ 
          marginTop: '20px', 
          marginBottom: '20px',
          border: '5px solid #646cff', 
          borderRadius: '10px',
          display: 'inline-block',
          overflow: 'hidden'
        }}
      ></div>

      {/* Panel de Información */}
      <div>
        <h2>Gesto detectado: <span style={{ color: '#646cff' }}>{currentGesture}</span></h2>
        
        {gameStatus === "ready" || gameStatus === "result" ? (
          <button 
            onClick={playGame}
            style={{ 
              padding: '15px 30px', 
              fontSize: '20px', 
              cursor: 'pointer',
              backgroundColor: '#646cff',
              color: 'white',
              border: 'none',
              borderRadius: '5px'
            }}
          >
            ¡JUGAR AHORA!
          </button>
        ) : (
          <h1 style={{ fontSize: '80px', margin: '10px' }}>{count}</h1>
        )}

        {/* Resultado Final */}
        {gameStatus === "result" && (
          <div style={{ 
            marginTop: '20px', 
            padding: '20px', 
            backgroundColor: '#f0f0f0', 
            borderRadius: '10px',
            color: '#333'
          }}>
            <h2>{resultMessage}</h2>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;