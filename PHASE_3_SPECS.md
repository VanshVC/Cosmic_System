# PHASE 3: Advanced Gesture Language (Intent-Aware Interaction)

## 1. Gesture Recognition Architecture
We will introduce a `GestureManager` class that sits between the raw MediaPipe data and the Physics Engine. This decouples detection logic from simulation logic.

### 1.1 Data Flow
`MediaPipe Results` -> `GestureManager (Analyze/Debounce)` -> `State.activeGesture` -> `Physics Engine`

### 1.2 Recognized Gestures
We will implement the following distinct gestures:

| Gesture | Rules / Math | Physics Effect |
| :--- | :--- | :--- |
| **IDLE** | No hands or hands are still. | Default Formation holding. |
| **PINCH** | Distance(IndexTip, ThumbTip) < 0.05 | **Gravity Well**: Strong point-attractor at the pinch location. Suck particles in. |
| **FIST** | Avg Distance(Tips, Wrist) < 0.2 | **Repulsion**: Existing "Force Field" effect. Strong outward push. |
| **OPEN PALM** | Avg Distance(Tips, Wrist) > 0.4 | **Expansion**: Increase `expansionFactor` of the formation. Make the shape larger. |
| **SWIPE** | Velocity(Palm) > Threshold | **Wind/Spin**: Apply a temporary impulse vector to all particles in swipe direction. |
| **TWO_HAND_STRETCH** | Two hands detected. | **Space Warp**: Map distance between hands to system scale or formation morphing. |

## 2. Landmark Math & Logic

### 2.1 Pinch Detection
Simple Euclidean distance between Landmark 4 (Thumb Tip) and Landmark 8 (Index Tip).
```javascript
const dist = distance(landmarks[4], landmarks[8]);
const isPinch = dist < 0.05;
```

### 2.2 Swipe Detection
Requires **Temporal Memory**. We store the last 5 frames of Hand Position.
```javascript
const velocity = currentPos.sub(lastPos).divideScalar(deltaTime);
if (velocity.length() > swipeThreshold) {
    emitSwipe(velocity);
}
```

### 2.3 Hand State Confidence (Debouncing)
To prevent flickering between "Pinch" and "Open" during transition, we use a simple counter/timer.
*   If `isPinch` is true for 5 consecutive frames -> State = PINCH.
*   Decay: If signal lost, hold state for 100ms before reverting to IDLE.

## 3. Physics Mapping Layer
The `updatePhysics` loop will now switch behaviors based on `state.gestureType`.

### 3.1 Gravity Well (Pinch)
*   **Formula**: $F = \frac{G \cdot M}{|d|^2}$
*   **Implementation**:
    ```javascript
    if (gesture === 'PINCH') {
        const d = particlePos - pinchPos;
        const force = normalize(d) * (-1.0 * strength / (d.lengthSq + 0.1));
        acc += force;
    }
    ```

### 3.2 Angular Momentum (Swipe)
Instead of a continuous force, a Swipe adds **Instant Velocity** (Impulse).
*   On Swipe Detect: `particleVelocity += swipeVector * 0.5`.
*   This creates a "gust of wind" feel.

### 3.3 Two-Hand Warp
*   **Logic**:
    ```javascript
    if (twoHands) {
        const separation = distance(hand1, hand2);
        // Map 0.2 (close) -> 1.0 (far) to Formation Scale 0.5 -> 2.0
        state.formationScale = map(separation, 0.2, 0.8, 0.5, 2.0);
    }
    ```

## 4. Stability Safeguards
*   **Velocity Clamping**: Essential when adding Gravity Wells (singularity at d=0 can launch particles to infinity).
    *   *Fix*: Add a "Softening Parameter" to gravity: $1 / (d^2 + \epsilon)$.
*   **Decay**: All gesture effects (especially Swipes) must decay over time so particles return to formation naturally.

## 5. Implementation Steps
1.  **Refactor**: Create `detectGesture(landmarks)` function.
2.  **State**: Add `gestureType`, `gestureStrength`, `swipeVelocity` to Global State.
3.  **Physics**: Add switch cases in `updatePhysics` for new modes.
4.  **Visualize**: Add UI debug text to show current detected gesture.
