// The shared camera service used by Camera and Photo Booth (Phase 2A, A07.01).
// No React and no globals: the browser pieces (mediaDevices, the <video>
// element, the clock and page visibility) are passed in, so the rules can be
// tested without hardware.
//
// Every start gets a request number. A result that arrives after a newer
// start, a stop, a switch or disposal is released at once instead of shown.
// A live stream is not the same as a usable picture: `frameReady` turns on
// only when the viewfinder has drawn a frame from the current session, and it
// resets whenever the stream starts, switches, stops, fails or the viewfinder
// goes away. Capture is allowed only with a recent frame from this session.

export const FRAME_FRESH_MS = 1500;

export const INITIAL_CAMERA = {
  status: "idle", // idle | requesting | starting | live | switching | stopped | error
  error: null, // denied | none | busy | failed | lost | unsupported | unavailable
  reason: null, // why the camera stopped: user | hidden | review | complete
  frameReady: false,
  frameSize: null, // { width, height } of the processed frame, kept for layout
  mirrored: true,
  devices: [], // [{ id, label }] in memory only, never stored
  deviceId: null,
  session: 0,
};

export function classifyCameraError(error) {
  const name = error?.name;
  if (name === "NotAllowedError" || name === "SecurityError" || name === "PermissionDeniedError") return "denied";
  if (name === "NotFoundError" || name === "DevicesNotFoundError") return "none";
  if (name === "OverconstrainedError" || name === "ConstraintNotSatisfiedError") return "unavailable";
  if (name === "NotReadableError" || name === "TrackStartError" || name === "AbortError") return "busy";
  return "failed";
}

// Real browser labels when there are any; otherwise a neutral number. An
// unlabeled camera is never called front or rear.
export function describeDevices(list) {
  return (list ?? [])
    .filter((device) => device.kind === "videoinput" && device.deviceId)
    .map((device, index) => ({ id: device.deviceId, label: device.label || `Camera ${index + 1}` }));
}

const stopStream = (stream) => stream?.getTracks?.().forEach((track) => track.stop());

export function createCameraSession({
  media,
  video = () => null,
  facing = "environment",
  now = () => Date.now(),
  isHidden = () => false,
  onChange = () => {},
}) {
  let state = { ...INITIAL_CAMERA };
  let request = 0;
  let stream = null;
  let lastFrameAt = 0;
  let disposed = false;

  const set = (patch) => {
    state = { ...state, ...patch };
    if (!disposed) onChange(state);
  };

  const releaseTracks = () => {
    stopStream(stream);
    stream = null;
    lastFrameAt = 0;
    const element = video();
    if (element) element.srcObject = null;
  };

  const fail = (id, kind) => {
    if (id !== request) return;
    releaseTracks();
    set({ status: "error", error: kind, reason: null, frameReady: false });
  };

  const refreshDevices = async (id) => {
    if (!media?.enumerateDevices) return;
    try {
      const all = await media.enumerateDevices();
      if (id === request) set({ devices: describeDevices(all) });
    } catch {
      if (id === request) set({ devices: [] });
    }
  };

  const start = async (deviceId = null, { switching = false } = {}) => {
    if (disposed) return;
    const id = ++request;
    releaseTracks();
    if (!media?.getUserMedia) {
      set({ status: "error", error: "unsupported", reason: null, frameReady: false, session: id });
      return;
    }
    set({ status: switching ? "switching" : "requesting", error: null, reason: null, frameReady: false, session: id });

    const constraint = deviceId ? { deviceId: { exact: deviceId } } : { facingMode: { ideal: facing } };
    let next;
    try {
      next = await media.getUserMedia({ video: constraint, audio: false });
    } catch (caught) {
      fail(id, classifyCameraError(caught));
      return;
    }
    if (id !== request) {
      stopStream(next); // closed, stopped or replaced while waiting
      return;
    }

    const track = next.getVideoTracks?.()[0];
    if (!track || track.readyState === "ended") {
      stopStream(next);
      fail(id, "failed");
      return;
    }
    stream = next;
    track.addEventListener?.("ended", () => {
      if (stream === next) fail(id, "lost");
    });
    const settings = track.getSettings?.() ?? {};
    set({ status: "starting", mirrored: settings.facingMode !== "environment", deviceId: settings.deviceId ?? deviceId ?? null });

    const element = video();
    if (!element) {
      fail(id, "failed");
      return;
    }
    element.srcObject = next;
    try {
      await element.play();
    } catch {
      fail(id, "failed");
      return;
    }
    if (id !== request) return;
    await refreshDevices(id);
    if (id !== request) return;
    set({ status: "live" });
  };

  // The viewfinder reports each drawn frame with the session it belongs to.
  const markFrame = (session, size) => {
    if (session !== request || state.status !== "live" || !stream) return false;
    lastFrameAt = now();
    const sizeChanged = !state.frameSize || state.frameSize.width !== size.width || state.frameSize.height !== size.height;
    if (!state.frameReady || sizeChanged) set({ frameReady: true, frameSize: { width: size.width, height: size.height } });
    return true;
  };

  const clearFrame = () => {
    lastFrameAt = 0;
    if (state.frameReady) set({ frameReady: false });
  };

  const canCapture = () =>
    !disposed &&
    !isHidden() &&
    state.status === "live" &&
    state.frameReady &&
    Boolean(stream) &&
    stream.getVideoTracks?.()[0]?.readyState !== "ended" &&
    now() - lastFrameAt <= FRAME_FRESH_MS;

  const stop = (reason = "user") => {
    request += 1; // anything still pending is released on arrival
    releaseTracks();
    set({ status: "stopped", error: null, reason, frameReady: false });
  };

  const selectDevice = (deviceId) => {
    if (!deviceId || deviceId === state.deviceId) return undefined;
    return start(deviceId, { switching: true });
  };

  const switchCamera = () => {
    if (state.devices.length < 2) return;
    const index = state.devices.findIndex((device) => device.id === state.deviceId);
    selectDevice(state.devices[(index + 1) % state.devices.length].id);
  };

  const onDeviceChange = () => {
    if (state.status === "live") refreshDevices(request);
  };
  media?.addEventListener?.("devicechange", onDeviceChange);

  const dispose = () => {
    request += 1;
    releaseTracks();
    disposed = true;
    media?.removeEventListener?.("devicechange", onDeviceChange);
  };

  return {
    start,
    stop,
    dispose,
    selectDevice,
    switchCamera,
    markFrame,
    clearFrame,
    canCapture,
    getState: () => state,
  };
}