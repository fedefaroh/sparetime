/**
 * Choose a camera when the device has more than one. Labels are the browser's
 * own (or "Camera 1", "Camera 2" when it gives none); nothing is stored.
 */
export default function DeviceSelect({ devices, deviceId, onSelect, disabled = false }) {
  if (devices.length < 2) return null;
  const known = devices.some((device) => device.id === deviceId);
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-[var(--st-ink-soft)]">Camera</span>
      <select
        value={known ? deviceId : ""}
        onChange={(event) => onSelect(event.target.value)}
        disabled={disabled}
        className="st-hand min-h-[2.5rem] max-w-[14rem] rounded-[var(--st-radius)] border border-[var(--st-border-strong)] bg-[var(--st-field)] px-2 text-sm text-[var(--st-ink)] disabled:opacity-50"
      >
        {known ? null : <option value="">Current camera</option>}
        {devices.map((device) => (
          <option key={device.id} value={device.id}>
            {device.label}
          </option>
        ))}
      </select>
    </label>
  );
}