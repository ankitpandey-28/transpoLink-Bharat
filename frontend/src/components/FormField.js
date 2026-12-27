import React from 'react';

/**
 * A labelled input. `options` ([{ value, label }]) makes it a list, `rows` a text area,
 * and `type="checkbox"` a tick box. `onChange` receives the new value.
 */
const FormField = ({ id, label, type = 'text', value, onChange, options, help, className = '', ...rest }) => {
  if (type === 'checkbox') {
    return (
      <div className={`flex items-center gap-3 ${className}`}>
        <input
          id={id}
          type="checkbox"
          checked={value}
          onChange={(e) => onChange(e.target.checked)}
          className="w-4 h-4 text-primary-green focus:ring-primary-green border-gray-300 rounded"
        />
        <label htmlFor={id} className="text-sm font-medium text-gray-700">{label}</label>
      </div>
    );
  }

  const shared = { id, value, onChange: (e) => onChange(e.target.value), className: 'input-field', ...rest };
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm font-medium text-gray-700 mb-2">
        {label}{rest.required && ' *'}
      </label>
      {options ? (
        <select {...shared}>
          {options.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      ) : rest.rows ? <textarea {...shared} /> : <input type={type} {...shared} />}
      {help && <p className="text-xs text-gray-500 mt-1">{help}</p>}
    </div>
  );
};

export default FormField;
