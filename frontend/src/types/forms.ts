/**
 * Form Schema Types
 * TypeScript definitions for dynamic form schemas
 */

export interface FormFieldOption {
  value: string;
  label: string;
}

export interface FormFieldDependency {
  field: string;
  value: any;
}

export interface FormField {
  id: string;
  name: string;
  label: string;
  type: 'text' | 'password' | 'number' | 'checkbox' | 'multiselect' | 'select';
  placeholder?: string;
  description?: string;
  required: boolean;
  default_value?: any;
  grid_column_span?: number;

  // Validation rules
  min_length?: number;
  max_length?: number;
  pattern?: string;
  min?: number;
  max?: number;

  // Dependencies
  depends_on?: FormFieldDependency;

  // Options for select/multiselect
  options?: FormFieldOption[];
}

export interface FormSchema {
  entity_type: string;
  title: string;
  description?: string;
  fields: FormField[];
}

export interface FormSubmitData {
  [key: string]: any;
}
