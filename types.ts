export interface Window {
  FaceMesh: any;
  Camera: any;
}

export enum DetectionStatus {
  LOADING = 'LOADING',
  READY = 'READY',
  ERROR = 'ERROR',
}

export interface PoutState {
  isPouting: boolean;
  mouthRatio: number; // For debugging/tuning
  status: DetectionStatus;
}
