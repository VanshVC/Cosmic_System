# Neural Cosmic Particle System v2.0

An interactive, gesture-controlled 3D particle simulation that blends art and technology. This project uses **Three.js** for high-performance visual effects and **MediaPipe** for real-time hand tracking, allowing you to manipulate cosmic formations with simple hand movements.

![Particle System](https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/sprites/snowflake1.png)
*(Note: Replace with an actual screenshot of your project)*

## 🚀 Features

### 🌌 3D Particle Simulation
- **Dynamic Formations:** Switch between Nebula Sphere, Quantum Cube, Cosmic Torus, DNA Helix, and Andromeda Galaxy.
- **Fluid Physics:** Particles react to forces, breathing animations, and noise-based movement.
- **Customizable:** Adjust particle density (up to 30k particles), auto-rotation speed, and more.

### ✋ Advanced Gesture Control
Interact with the system using your webcam. The system recognizes the following gestures:
- **Pinch:** Creates a **Gravity Well**, sucking particles in.
- **Fist:** Generates a **Repulsion Field**, pushing particles outward.
- **Open Palm:** Triggers **Expansion**, making the formation larger.
- **Swipe:** Sends a gusto of **Wind/Spin** through the system.
- **Hand Position:** Particles can follow your hand's movement in 3D space.

### 🖱️ Mouse & Audio Support
- **Mouse Fallback:** Fully interactive via mouse if no camera is available.
- **Audio Reactivity:** Enable microphone input to make particles dance to music or voice.

## 🛠️ Technology Stack
- **Languages:** HTML5, CSS3, Modern JavaScript (ES Modules)
- **Rendering Engine:** [Three.js](https://threejs.org/)
- **Computer Vision:** [MediaPipe Hands](https://developers.google.com/mediapipe/solutions/vision/hand_landmarker)

## 📦 Installation & Setup

Since this project uses ES Modules and requires Camera access, it must be run on a local web server (opening the `index.html` file directly will not work).

### Option 1: Using npx (Recommended)
If you have Node.js installed, simply run:

```bash
npx -y serve .
```
Then open [http://localhost:3000](http://localhost:3000) in your browser.

### Option 2: VS Code Live Server
1. Install the **Live Server** extension for VS Code.
2. Right-click `index.html` and select **"Open with Live Server"**.

### Option 3: Python SimpleHTTPServer
```bash
# Python 3
python -m http.server 8000
```
Then open [http://localhost:8000](http://localhost:8000).

## 🎮 How to Use
1. **Allow Camera Access** when prompted to enable gesture control.
2. **Use Gestures**:
   - Show your hand to the camera to take control.
   - Pinch your thumb and index finger to attract particles.
   - Close your fist to repel them.
   - Swipe your hand quickly to spin the system.
3. **UI Controls**: Use the control panel on the top-left to change formations, density, and toggle modes.

## 📄 License
This project is open-source and free to use for educational and creative purposes.
