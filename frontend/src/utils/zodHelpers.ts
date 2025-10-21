import { z } from 'zod';
import type { FormSchema, FormField } from '../types/forms';

/**
 * Zod Schema Builder Utilities
 * Helper functions for building Zod validation schemas from form configurations
 */

/**
 * Build Zod validation schema from form configuration
 * @param schema - Form schema with field definitions
 * @returns Zod object schema with validation rules
 */
export function buildZodSchemaFromConfig(schema: FormSchema): z.ZodObject<any> {
  const shape: Record<string, z.ZodTypeAny> = {};

  schema.fields.forEach((field) => {
    const validator = buildFieldValidator(field);
    shape[field.name] = validator;
  });

  return z.object(shape);
}

/**
 * Build Zod validator for a single form field
 * @param field - Field configuration
 * @returns Zod validator for the field
 */
export function buildFieldValidator(field: FormField): z.ZodTypeAny {
  let validator: z.ZodTypeAny;

  switch (field.type) {
    case 'text':
    case 'password':
      validator = buildStringValidator(field);
      break;

    case 'number':
      validator = buildNumberValidator(field);
      break;

    case 'checkbox':
      validator = z.boolean();
      break;

    case 'select':
      validator = buildSelectValidator(field);
      break;

    case 'multiselect':
      validator = z.array(z.string()).default([]);
      break;

    default:
      validator = z.any();
  }

  // Make field optional if not required
  if (!field.required) {
    validator = validator.optional();
  }

  return validator;
}

/**
 * Build string validator with length and pattern constraints
 */
function buildStringValidator(field: FormField): z.ZodString {
  let validator = z.string();

  if (field.min_length) {
    validator = validator.min(
      field.min_length,
      `${field.label} must be at least ${field.min_length} characters`
    );
  }

  if (field.max_length) {
    validator = validator.max(
      field.max_length,
      `${field.label} must be at most ${field.max_length} characters`
    );
  }

  if (field.pattern) {
    validator = validator.regex(new RegExp(field.pattern), `${field.label} format is invalid`);
  }

  return validator;
}

/**
 * Build number validator with min/max constraints
 */
function buildNumberValidator(field: FormField): z.ZodNumber {
  let validator = z.number({ invalid_type_error: `${field.label} must be a number` });

  if (field.min !== undefined) {
    validator = validator.min(field.min, `${field.label} must be at least ${field.min}`);
  }

  if (field.max !== undefined) {
    validator = validator.max(field.max, `${field.label} must be at most ${field.max}`);
  }

  return validator;
}

/**
 * Build select validator with enum validation
 */
function buildSelectValidator(field: FormField): z.ZodString | z.ZodEnum<any> {
  if (field.options && field.options.length > 0) {
    const validValues = field.options.map((opt) => opt.value);
    return z.enum(validValues as [string, ...string[]], {
      errorMap: () => ({ message: `${field.label} must be one of the available options` }),
    });
  }
  return z.string();
}
