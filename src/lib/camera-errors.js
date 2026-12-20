// Readable messages for the camera states shared by Camera and Photo Booth.
export const CAMERA_ERRORS = {
  denied:
    "Camera access was blocked. Allow the camera for this site in your browser settings, then try again.",
  none: "No camera was found on this device.",
  busy: "The camera could not start. Another app may be using it.",
  failed: "The camera could not start.",
  lost: "The camera stopped working or was disconnected.",
  unsupported: "This browser can't open the camera here. Camera needs a secure (https) page.",
};