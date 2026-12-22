// Readable messages for the camera states shared by Camera and Photo Booth.
export const CAMERA_ERRORS = {
  denied:
    "Camera access was blocked. Allow the camera for this site in your browser settings, then try again.",
  none: "No camera was found on this device.",
  busy: "The camera could not start. Another app may be using it.",
  failed: "The camera could not start.",
  lost: "The camera stopped working or was disconnected.",
  unavailable: "That camera is no longer available. Try again to use another one.",
  unsupported: "This browser can't open the camera here. Camera needs a secure (https) page.",
};

// What the viewfinder says while there is no picture to show.
export const CAMERA_STATUS_TEXT = {
  idle: "Camera off",
  requesting: "Waiting for permission. Allow the camera if your browser asks.",
  starting: "Starting camera…",
  switching: "Switching camera…",
  waiting: "Getting a picture…",
  stopped: "Camera off",
  hidden: "The camera turned off while Sparetime was hidden.",
};

export const PRIVACY_NOTE =
  "Photos are made on this device. Nothing is uploaded, and nothing is kept unless you download it.";