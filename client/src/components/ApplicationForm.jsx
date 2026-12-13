import { useRef, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { STATUSES } from '../utils/statuses.js';
import { toDateInputValue, todayInputValue } from '../utils/formatDate.js';
import {
  FIELD_ORDER,
  NOTES_MAX_LENGTH,
  TEXT_MAX_LENGTH,
  validateApplication,
  validateField,
} from '../utils/validators.js';
import './ApplicationForm.css';

// Every field starts as a string, so inputs are always controlled (never undefined).
const EMPTY_VALUES = { company: '', role: '', status: 'Wishlist', appliedDate: '', jobUrl: '', notes: '' };

/**
 * Turns an application from the API into form values, filling gaps with empty strings.
 *
 * @param {object | null} application - null when adding a new one.
 * @returns {Record<string, string>}
 */
function toFormValues(application) {
  if (!application) {
    return EMPTY_VALUES;
  }
  return {
    company: application.company ?? '',
    role: application.role ?? '',
    status: application.status ?? 'Wishlist',
    appliedDate: toDateInputValue(application.appliedDate),
    jobUrl: application.jobUrl ?? '',
    notes: application.notes ?? '',
  };
}

/**
 * Turns form values into the request body: trimmed text, and null for "no date".
 *
 * @param {Record<string, string>} values
 * @returns {object}
 */
function toPayload(values) {
  return {
    company: values.company.trim(),
    role: values.role.trim(),
    status: values.status,
    appliedDate: values.appliedDate || null,
    jobUrl: values.jobUrl.trim(),
    notes: values.notes.trim(),
  };
}

/**
 * Label, control and error message for one field.
 *
 * @param {{ name: string, label: string, optional?: boolean, error?: string, children: import('react').ReactNode }} props
 * @returns {JSX.Element}
 */
function FormField({ name, label, optional = false, error, children }) {
  return (
    <div className="form-field">
      <label className="form-field__label" htmlFor={`field-${name}`}>
        {label}
        {optional && <span className="form-field__optional">Optional</span>}
      </label>
      {children}
      {error && (
        <p className="form-field__error" id={`field-${name}-error`}>
          <AlertCircle />
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * The add and edit form. Validates on submit, then re-checks touched fields on blur and
 * change; focuses the first invalid field; blocks double submits; and shows server-side
 * field errors next to the matching inputs.
 *
 * @param {{
 *   initialApplication: object | null,
 *   submitLabel: string,
 *   onSubmit: (payload: object) => Promise<void>,
 *   onCancel: () => void,
 * }} props - onSubmit should throw an ApiError on failure.
 * @returns {JSX.Element}
 */
export default function ApplicationForm({ initialApplication, submitLabel, onSubmit, onCancel }) {
  const [values, setValues] = useState(() => toFormValues(initialApplication));
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const formRef = useRef(null);
  // A ref updates instantly, unlike state, so a fast double click cannot submit twice.
  const isSubmittingRef = useRef(false);

  function focusField(name) {
    const field = formRef.current?.elements.namedItem(name);
    if (field) {
      field.focus();
    }
  }

  function setFieldError(name, value) {
    setErrors((previous) => ({ ...previous, [name]: validateField(name, value) }));
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
    if (touched[name]) {
      setFieldError(name, value);
    }
  }

  function handleBlur(event) {
    const { name, value } = event.target;
    setTouched((previous) => ({ ...previous, [name]: true }));
    setFieldError(name, value);
  }

  function showServerError(error) {
    const fieldErrors = error.fieldErrors ?? {};
    const invalidFields = FIELD_ORDER.filter((name) => fieldErrors[name]);
    if (invalidFields.length === 0) {
      setFormError(error.message || 'Could not save the application. Please try again.');
      return;
    }
    setErrors((previous) => ({ ...previous, ...fieldErrors }));
    setTouched((previous) => ({ ...previous, ...Object.fromEntries(invalidFields.map((name) => [name, true])) }));
    setFormError('Please fix the highlighted fields.');
    focusField(invalidFields[0]);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmittingRef.current) {
      return;
    }

    const validationErrors = validateApplication(values);
    setErrors(validationErrors);
    setTouched(Object.fromEntries(FIELD_ORDER.map((name) => [name, true])));
    const firstInvalid = FIELD_ORDER.find((name) => validationErrors[name]);
    if (firstInvalid) {
      setFormError('');
      focusField(firstInvalid);
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setFormError('');
    try {
      await onSubmit(toPayload(values));
    } catch (error) {
      showServerError(error);
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  /**
   * Shared props for an input: value, handlers and accessibility attributes.
   *
   * @param {string} name
   * @param {string[]} [extraDescriptions] - Other element ids that describe the field.
   * @returns {object}
   */
  function fieldProps(name, extraDescriptions = []) {
    const error = errors[name];
    const describedBy = [error ? `field-${name}-error` : '', ...extraDescriptions].filter(Boolean).join(' ');
    return {
      id: `field-${name}`,
      name,
      value: values[name],
      onChange: handleChange,
      onBlur: handleBlur,
      'aria-invalid': error ? true : undefined,
      'aria-describedby': describedBy || undefined,
    };
  }

  const notesLength = values.notes.length;

  return (
    <form ref={formRef} className="app-form" noValidate onSubmit={handleSubmit}>
      <div className="app-form__body">
        {formError && (
          <p className="app-form__alert" role="alert">
            {formError}
          </p>
        )}

        <FormField name="company" label="Company" error={errors.company}>
          <input
            {...fieldProps('company')}
            className="input"
            type="text"
            maxLength={TEXT_MAX_LENGTH}
            autoComplete="organization"
            aria-required="true"
            data-autofocus
          />
        </FormField>

        <FormField name="role" label="Role" error={errors.role}>
          <input
            {...fieldProps('role')}
            className="input"
            type="text"
            maxLength={TEXT_MAX_LENGTH}
            autoComplete="organization-title"
            aria-required="true"
          />
        </FormField>

        <div className="app-form__row">
          <FormField name="status" label="Status" error={errors.status}>
            <select {...fieldProps('status')} className="input app-form__select">
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </FormField>

          <FormField name="appliedDate" label="Applied date" optional error={errors.appliedDate}>
            <input {...fieldProps('appliedDate')} className="input" type="date" max={todayInputValue()} />
          </FormField>
        </div>

        <FormField name="jobUrl" label="Job posting link" optional error={errors.jobUrl}>
          <input {...fieldProps('jobUrl')} className="input" type="url" inputMode="url" placeholder="https://" />
        </FormField>

        <FormField name="notes" label="Notes" optional error={errors.notes}>
          <textarea
            {...fieldProps('notes', ['field-notes-count'])}
            className="input app-form__textarea"
            rows={4}
          />
          <p
            id="field-notes-count"
            className={`app-form__counter tabular-nums${notesLength > NOTES_MAX_LENGTH ? ' app-form__counter--over' : ''}`}
          >
            {notesLength} / {NOTES_MAX_LENGTH}
          </p>
        </FormField>
      </div>

      <div className="app-form__footer">
        <button type="button" className="button button--secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="button button--primary" disabled={isSubmitting}>
          {isSubmitting ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
