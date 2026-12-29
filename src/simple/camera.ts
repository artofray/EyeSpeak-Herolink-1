// Webcam and face tracking. Both files it loads ship with the app; frames are never saved or sent.
import { FaceLandmarker } from '@mediapipe/tasks-vision';
import wasmLoaderPath from '@mediapipe/tasks-vision/vision_wasm_internal.js?url';
import wasmBinaryPath from '@mediapipe/tasks-vision/vision_wasm_internal.wasm?url';
import model from './face_landmarker.task?url';
import { features } from './gaze';

export type Face = { f: number[]; blink: boolean } | null;

export async function startCamera(video: HTMLVideoElement, onFace: (f: Face) => void): Promise<() => void> {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 }, audio: false });
    const stop = () => stream.getTracks().forEach(t => t.stop());
    try {
        video.srcObject = stream;
        await video.play();
        const tracker = await FaceLandmarker.createFromOptions({ wasmLoaderPath, wasmBinaryPath }, {
            baseOptions: { modelAssetPath: model }, runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true,
        });
        let on = true, last = -1;
        const loop = () => {
            if (!on) return;
            if (video.currentTime !== last && video.videoWidth) {
                last = video.currentTime;
                const r = tracker.detectForVideo(video, performance.now());
                const pts = r.faceLandmarks[0];
                const shapes = r.faceBlendshapes[0]?.categories ?? [];
                const shut = (n: string) => (shapes.find(c => c.categoryName === n)?.score ?? 0) > 0.5;
                onFace(pts ? { f: features(pts, video.videoWidth / video.videoHeight), blink: shut('eyeBlinkLeft') && shut('eyeBlinkRight') } : null);
            }
            requestAnimationFrame(loop);
        };
        loop();
        return () => { on = false; stop(); tracker.close(); };
    } catch (e) { stop(); throw e; }
}
