# StudyFocus — Client-side ML + Metrics Starter (Screen and Book)

A **standalone TypeScript module and browser test harness**, designed for a teammate to integrate with a separate website. Webcam frames are analyzed locally; no server endpoint is required for inference. This is a research prototype, not a validated concentration detector.

## What actually works
- Live MediaPipe face landmark inference in a browser; local WASM assets
- Calibrated **head-orientation proxy** for screen study and book-reading *posture* study
- ON_TARGET / AWAY / UNKNOWN classification
- Interruption event count, completed-event average duration, longest interruption, on-target percentage, unknown time, breaks, and JSON export
- Optional local MediaPipe Object Detector integration (a compatible `.tflite` model is **not bundled**)
- Small independent demo; TypeScript exports for your teammate

## Important limitations
- **Not yet accurate gaze estimation**: head orientation cannot establish what the eyes are looking at.
- Book mode currently detects *similarity to calibrated reading posture*, not verified gaze at the book. Camera may not see the book.
- If an optional object model is added, it reports visible book/phone detections only. It **does not** assert that the student looked at the phone. Object detection does not perform gaze/object intersection.
- No custom trained classifier is included. Confidence is `null`, not invented.
- Metrics are behavioral proxies; not proof of attention, learning, or distraction.
- Average interruption length includes **completed** interruptions; ongoing/incomplete observations are recorded but not included in that average.

## Setup on Windows (PowerShell)
1. Install Node.js LTS and VS Code.
2. Extract this archive. Open the `studyfocus-complete` folder containing `package.json` in VS Code.
3. Run:
   ```powershell
   npm install
   powershell -ExecutionPolicy Bypass -File scripts/download-models.ps1
   npm run dev
   ```
4. Open the local address Vite prints (usually `http://127.0.0.1:5173`). Allow webcam access.
5. Choose **Screen** or **Book** *before* starting the camera. In book mode, position the reading area and look toward the book during calibration.
6. Start camera > Calibrate for 3 seconds > test looking away > Take break > End session > Export JSON.
7. Run `npm run build` and `npm test` for checks. If using an older Node release, Node 22+ is required for the tests (because of type stripping).

### Optional object model
Download or train a **MediaPipe Object Detector-compatible TFLite** object detector, inspect its labels, and save it as `public/models/object_detector.tflite`. Enable the checkbox **before** starting the camera. The model must include the categories you want; not all models recognize books or phones reliably. A missing or invalid optional model leaves the rest of the app usable. Check redistribution/license terms before committing pretrained model weights.

## Hand-off interface
```ts
import {VisionEngine, CalibratedClassifier, SessionTracker} from './src/index';
const vision=await VisionEngine.create();
const classifier=new CalibratedClassifier('screen');
const tracker=new SessionTracker();
// Teammate supplies a playing HTMLVideoElement and performance.now() timestamps.
// During calibration: classifier.addSample(vision.detectFace(video,t));
// Then: classifier.finish(); tracker.startSession(performance.now());
const features=vision.detectFace(video,performance.now());
const prediction=classifier.classify(features,[],performance.now());
tracker.update(prediction.state,prediction.timestampMs);
const metrics=tracker.metrics(prediction.timestampMs);
// To stop: tracker.stop(performance.now()); vision.close();
```
The teammate owns camera permissions, video capture, UI, persistence, and calibration prompts. The ML module owns vision features, classification, and metrics. Preserve monotonic timestamps; process at a regular interval, ideally >= 5 fps; significant frame gaps are treated as UNKNOWN.

## Next research tasks to complete **true** book + phone gaze detection
1. Collect consented, labeled calibration and evaluation data: screen regions, book regions, visible phone use, and away movements.
2. Add eye-gaze feature calibration using multiple targets and fit a classifier or gaze-regression model.
3. Evaluate face/eye output and object detections against ground truth across camera placements and different students; allow UNKNOWN if ambiguous.
4. For book mode, require an observable book region **or** a manually selected/calibrated reading target. Implement geometric gaze-to-object matching and validate it before labeling `PHONE`.
5. Export any trained classifier to an appropriate browser format (ONNX or simple coefficients) and measure precision/recall/F1, event count error, and interruption-duration error.
6. Add explicit privacy audit (DevTools Network requests, no telemetry/recording/upload, model self-hosting, optional local data retention).

## Git
Commit `src/`, `scripts/`, `tests/`, `README.md`, `package.json`, and `.gitignore`. Do not commit `node_modules`, recordings, participant data, or secrets. `public/mediapipe/wasm` is generated during npm install. Model files may be bundled after licensing checks, or downloaded by each developer.

## Research ethics
Only use camera with explicit consent. Classify observable visual target, not mental focus; exclude intentional breaks. Webcam usage is local but a deployed site's network policies and dependencies must be audited before promising zero leakage.
