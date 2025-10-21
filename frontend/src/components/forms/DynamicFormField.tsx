import {
  TextField,
  Checkbox,
  FormControlLabel,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  FormHelperText,
  Chip,
  Box,
} from '@mui/material';
import { UseFormRegister, UseFormWatch, FieldErrors, Controller, Control } from 'react-hook-form';
import type { FormField } from '../../types/forms';

/**
 * DynamicFormField Component
 * Renders individual form fields based on field type configuration
 * Supports conditional visibility based on field dependencies
 */

interface DynamicFormFieldProps {
  field: FormField;
  register: UseFormRegister<any>;
  watch: UseFormWatch<any>;
  control: Control<any>;
  errors: FieldErrors;
}

export function DynamicFormField({ field, register, watch, control, errors }: DynamicFormFieldProps) {
  // Check field dependencies for conditional rendering
  const isVisible = checkFieldVisibility(field, watch);
  if (!isVisible) return null;

  const errorMessage = errors[field.name]?.message as string | undefined;
  const helperText = errorMessage || field.description;

  switch (field.type) {
    case 'text':
    case 'password':
      return (
        <TextField
          {...register(field.name)}
          label={field.label}
          type={field.type}
          placeholder={field.placeholder}
          helperText={helperText}
          error={!!errors[field.name]}
          required={field.required}
          fullWidth
        />
      );

    case 'number':
      return (
        <TextField
          {...register(field.name, { valueAsNumber: true })}
          label={field.label}
          type="number"
          placeholder={field.placeholder}
          helperText={helperText}
          error={!!errors[field.name]}
          required={field.required}
          fullWidth
          inputProps={{
            min: field.min,
            max: field.max,
          }}
        />
      );

    case 'checkbox':
      return (
        <FormControlLabel
          control={<Checkbox {...register(field.name)} defaultChecked={field.default_value} />}
          label={field.label}
        />
      );

    case 'select':
      return (
        <FormControl fullWidth error={!!errors[field.name]} required={field.required}>
          <InputLabel>{field.label}</InputLabel>
          <Select {...register(field.name)} label={field.label} defaultValue={field.default_value || ''}>
            {field.options?.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>
                {opt.label}
              </MenuItem>
            ))}
          </Select>
          {helperText && <FormHelperText>{helperText}</FormHelperText>}
        </FormControl>
      );

    case 'multiselect':
      return (
        <FormControl fullWidth error={!!errors[field.name]} required={field.required}>
          <InputLabel>{field.label}</InputLabel>
          <Controller
            name={field.name}
            control={control}
            defaultValue={field.default_value || []}
            render={({ field: controllerField }) => (
              <Select
                {...controllerField}
                label={field.label}
                multiple
                renderValue={(selected) => (
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                    {(selected as string[]).map((value) => {
                      const option = field.options?.find((opt) => opt.value === value);
                      return <Chip key={value} label={option?.label || value} size="small" />;
                    })}
                  </Box>
                )}
              >
                {field.options?.map((opt) => (
                  <MenuItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </MenuItem>
                ))}
              </Select>
            )}
          />
          {helperText && <FormHelperText>{helperText}</FormHelperText>}
        </FormControl>
      );

    default:
      return <div>Unknown field type: {field.type}</div>;
  }
}

/**
 * Check if field should be visible based on dependencies
 * @param field - Field configuration
 * @param watch - React Hook Form watch function
 * @returns true if field should be visible
 */
function checkFieldVisibility(field: FormField, watch: UseFormWatch<any>): boolean {
  if (!field.depends_on) return true;

  const { field: dependencyField, value: expectedValue } = field.depends_on;
  const actualValue = watch(dependencyField);

  return actualValue === expectedValue;
}
