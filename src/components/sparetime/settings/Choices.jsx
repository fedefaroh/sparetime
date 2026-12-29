/** One of a few: a row of keys cut from the same wood, where the chosen one stays down. `options` hold { value, label, picture }. */
export default function Choices({ legend, name, options, value, onChange, disabled }) {
  return (
    <fieldset disabled={disabled}>
      <legend className="st-settings-legend">{legend}</legend>
      <div className="st-choices">
        {options.map((option) => (
          <label key={String(option.value)} className="st-hand st-button">
            <input type="radio" name={name} aria-label={option.label} checked={value === option.value} onChange={() => onChange(option.value)} className="sr-only" />
            {option.picture ? <img src={option.picture} alt="" width={32} height={32} draggable={false} /> : option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
