import { FilesetResolver, HandLandmarker, PoseLandmarker } from '@mediapipe/tasks-vision';

let detector, interactionDetector;
self.onmessage = async ({data}) => {
  if (data.type === 'init') {
    try {
      const files = await FilesetResolver.forVisionTasks(data.assetRoot + '/wasm');
      const baseOptions = {modelAssetPath:data.assetRoot+'/models/'+(data.model==='hand'?'hand_landmarker.task':'pose_landmarker_lite.task'),delegate:'CPU'};
      detector = data.model==='hand'
        ? await HandLandmarker.createFromOptions(files,{baseOptions,runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.6,minHandPresenceConfidence:.6,minTrackingConfidence:.6})
        : await PoseLandmarker.createFromOptions(files,{baseOptions,runningMode:'VIDEO',numPoses:1,minPoseDetectionConfidence:.6,minPosePresenceConfidence:.6,minTrackingConfidence:.6,outputSegmentationMasks:false});
      if(data.trackHands)interactionDetector=await HandLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:data.assetRoot+'/models/hand_landmarker.task',delegate:'CPU'},runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.6,minHandPresenceConfidence:.6,minTrackingConfidence:.6});
      self.postMessage({type:'ready'});
    } catch (error) { self.postMessage({type:'error',message:error.message}); }
  } else if (data.type==='frame') {
    try {
      if(!detector)throw new Error('识别模型未就绪');
      const result=detector.detectForVideo(data.bitmap,data.timestamp);
      const hands=interactionDetector?.detectForVideo(data.bitmap,data.timestamp);
      self.postMessage({type:'result',timestamp:data.timestamp,result:{landmarks:result.landmarks,handedness:result.handedness},hands:hands?{landmarks:hands.landmarks,handedness:hands.handedness}:null});
      result.close?.();
      hands?.close?.();
    } catch(error) { self.postMessage({type:'error',message:error.message}); }
    finally { data.bitmap.close(); }
  }
};
